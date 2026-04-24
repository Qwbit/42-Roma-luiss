/**
 * API Gateway - Simple proxy implementation
 */

import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { elkLogger } from './utils/elk-logger.js';
import { ProxyService } from './services/proxy.js';
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/users.js';
import { matchmakingRoutes } from './routes/matchmaking.js';
import { gameRoutes } from './routes/game.js';
import { tournamentRoutes } from './routes/tournament.js';

// Declare Node.js globals for TypeScript
declare const process: any;
declare const require: any;
declare const Buffer: any;

const server = Fastify({
	logger: {
		level: process.env.LOG_LEVEL || 'info',
		transport: process.env.NODE_ENV === 'development' ? {
			target: 'pino-pretty',
			options: {
				colorize: true,
				translateTime: 'HH:MM:ss Z',
				ignore: 'pid,hostname'
			}
		} : undefined
	}
});

const PORT = parseInt(process.env.PORT || '3000', 10);

async function start() {
	try {
		await server.register(cors, {
			origin: true,
			credentials: true
		});

		await server.register(websocket);

		// Add ELK logging hooks
		server.addHook('onRequest', async (request, reply) => {
			(request as any).startTime = Date.now();
			(request as any).requestId = Math.random().toString(36).substring(7);
		});

		server.addHook('onResponse', async (request, reply) => {
			const duration = Date.now() - ((request as any).startTime || Date.now());
			const requestId = (request as any).requestId;

			await elkLogger.logHttpRequest(
				request.method,
				request.url,
				reply.statusCode,
				duration,
				undefined,
				requestId
			);
		});

		// Add content type parser for JSON - handle various JSON content types and empty bodies
		server.addContentTypeParser('application/json', { parseAs: 'string' }, function (req, body, done) {
			try {
				// Handle empty body
				if (!body || (body as string).trim() === '') {
					done(null, {});
					return;
				}

				const json = JSON.parse(body as string);
				done(null, json);
			} catch (err) {
				done(err as Error, undefined);
			}
		});

		// Also handle text/plain that might be sent as JSON
		server.addContentTypeParser('text/plain', { parseAs: 'string' }, function (req, body, done) {
			try {
				// Handle empty body
				if (!body || (body as string).trim() === '') {
					done(null, {});
					return;
				}

				// Try to parse as JSON, otherwise return as string
				try {
					const json = JSON.parse(body as string);
					done(null, json);
				} catch {
					done(null, { text: body });
				}
			} catch (err) {
				done(err as Error, undefined);
			}
		});

		// Initialize proxy service
		const proxyService = new ProxyService({
			authService: process.env.AUTH_SERVICE_URL || 'http://auth-svc:3001',
			usersService: process.env.USERS_SERVICE_URL || 'http://users-svc:3002',
			matchmakingService: process.env.MATCHMAKING_SERVICE_URL || 'http://matchmaking-svc:3003',
			gameService: process.env.GAME_SERVICE_URL || 'http://game-svc:3004',
			aiService: process.env.AI_SERVICE_URL || 'http://ai-svc:3005'
		});

		// Register proxy service
		server.decorate('proxy', proxyService);

		// Health check
		server.get('/health', async () => ({
			status: 'healthy',
			service: 'gateway',
			timestamp: new Date().toISOString()
		}));

		// API health check with service status
		server.get('/api/health', async () => {
			const serviceHealth = await proxyService.healthCheck();
			return {
				status: 'healthy',
				service: 'api-gateway',
				timestamp: new Date().toISOString(),
				services: serviceHealth
			};
		});

		// Register API routes
		await server.register(authRoutes, { prefix: '/api/auth' });
		await server.register(userRoutes, { prefix: '/api/users' });
		await server.register(matchmakingRoutes, { prefix: '/api' });
		await server.register(gameRoutes, { prefix: '/api' });
		await server.register(tournamentRoutes, { prefix: '/api' });

		// WebSocket endpoint for game rooms
		server.register(async function (fastify) {
			fastify.get('/ws/game/:roomId', { websocket: true }, async (connection, request) => {
				const { roomId } = request.params as { roomId: string };
				const query = request.query as any;
				const playerId = query.playerId || 'anonymous';
				const playerName = query.playerName || 'Anonymous';

				// Extract user ID from JWT token if available
				let userId: string | null = null;
				try {
					// Try to verify JWT token
					await (request as any).jwtVerify();
					const user = (request as any).user;
					userId = user?.userId?.toString() || null;
					server.log.info(`Authenticated user ${userId} connecting to room ${roomId}`);
				} catch (error) {
					// User is not authenticated, that's okay for anonymous play
					server.log.info(`Anonymous user connecting to room ${roomId}`);
				}

				server.log.info(`WebSocket connection for room ${roomId}, player ${playerId} (${playerName}), userId: ${userId}`);

				// Forward WebSocket connection to game service
				const gameServiceUrl = process.env.GAME_SERVICE_URL || 'http://game-svc:3004';
				const wsUrl = gameServiceUrl.replace('http://', 'ws://').replace('https://', 'wss://');

				const WebSocket = require('ws');
				const fullWsUrl = `${wsUrl}/game/${roomId}?playerId=${playerId}&playerName=${encodeURIComponent(playerName)}`;
				server.log.info(`Connecting to game service: ${fullWsUrl}`);

				// Create headers to pass user ID to game service
				const headers: any = {};
				if (userId) {
					headers['x-user-id'] = userId;
				}

				const serverWs = new WebSocket(fullWsUrl, { headers });

				// Log when connection opens
				serverWs.on('open', () => {
					server.log.info(`Connected to game service for room ${roomId}`);
				});

				// Forward messages from client to server
				connection.socket.on('message', (message: any) => {
					const msgStr = message.toString('utf8');
					server.log.info(`Client -> Server: ${msgStr.substring(0, 200)}`);
					if (serverWs.readyState === WebSocket.OPEN) {
						serverWs.send(message);
					} else {
						server.log.warn(`Cannot send to server, readyState: ${serverWs.readyState}`);
					}
				});

				// Forward messages from server to client
				serverWs.on('message', (message: any) => {
					const messageStr = Buffer.isBuffer(message) ? message.toString('utf8') : message;
					server.log.info(`Server -> Client: ${messageStr.substring(0, 200)}`);

					if (connection.socket.readyState === 1) {
						connection.socket.send(messageStr);
					} else {
						server.log.warn(`Cannot send to client, readyState: ${connection.socket.readyState}`);
					}
				});

				// Handle disconnections
				connection.socket.on('close', (code, reason) => {
					server.log.info(`Client disconnected from room ${roomId}: ${code} - ${reason}`);
					if (serverWs.readyState === WebSocket.OPEN) {
						serverWs.close();
					}
				});

				serverWs.on('close', (code, reason) => {
					server.log.info(`Server disconnected for room ${roomId}: ${code} - ${reason}`);
					if (connection.socket.readyState === 1) {
						connection.socket.close();
					}
				});

				// Handle errors
				connection.socket.on('error', (error: Error) => {
					server.log.error(`Client WebSocket error for room ${roomId}:`, error);
					if (serverWs.readyState === WebSocket.OPEN) {
						serverWs.close();
					}
				});

				serverWs.on('error', (error: Error) => {
					server.log.error(`Server WebSocket error for room ${roomId}:`, error);
					if (connection.socket.readyState === 1) {
						connection.socket.close();
					}
				});
			});
		});

		await server.listen({ port: PORT, host: '0.0.0.0' });
		server.log.info(`Gateway started on port ${PORT}`);

	} catch (error) {
		server.log.error('Failed to start gateway:', error);
		process.exit(1);
	}
}

start();
