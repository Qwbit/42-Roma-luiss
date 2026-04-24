/**
 * AI Service Entry Point
 * Provides AI opponent with 1-second refresh rate (no A* algorithm)
 */

import Fastify from 'fastify';
import WebSocket from 'ws';
import { elkLogger } from './utils/elk-logger.js';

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

const PORT = parseInt(process.env.PORT || '3005', 10);
const AI_REFRESH_INTERVAL = parseInt(process.env.AI_REFRESH_INTERVAL || '1000', 10); // 1 second

// AI opponent implementation (no A* algorithm)
class PongAI {
	private gameServiceUrl: string;
	private gameState: any;
	private paddleIndex: number | null;
	private connection: WebSocket | null;
	private refreshTimer: NodeJS.Timeout | null;
	private paddleSpeed: number;
	private difficulty: number;
	private lastAction: string | null;
	private reactionDelay: number;

	constructor(gameServiceUrl: string) {
		this.gameServiceUrl = gameServiceUrl;
		this.gameState = null;
		this.paddleIndex = null;
		this.connection = null;
		this.refreshTimer = null;
		this.paddleSpeed = 5; // Same as human players
		this.difficulty = 0.7; // 0.0 = easy, 1.0 = perfect (slightly reduced for more human-like play)
		this.lastAction = null;
		this.reactionDelay = 100 + Math.random() * 200; // 100-300ms reaction delay
	}

	async joinGame(roomId: string): Promise<void> {
		const wsUrl = `ws://${this.gameServiceUrl.replace('http://', '')}/game/${roomId}?playerId=ai_player`;

		try {
			this.connection = new WebSocket(wsUrl);

			this.connection.on('open', () => {
				server.log.info(`AI joined game room: ${roomId}`);
				this.startAI();
			});

			this.connection.on('message', (data: WebSocket.Data) => {
				try {
					const message = JSON.parse(data.toString());
					this.handleMessage(message);
				} catch (error) {
					server.log.error('Error parsing message:', error);
				}
			});

			this.connection.on('close', () => {
				server.log.info('AI disconnected from game');
				this.stopAI();
			});

			this.connection.on('error', (error: Error) => {
				server.log.error('AI WebSocket error:', error);
			});

		} catch (error) {
			server.log.error('Failed to connect AI to game:', error);
			throw error;
		}
	}

	private handleMessage(message: any): void {
		switch (message.type) {
			case 'joined':
				this.paddleIndex = message.paddleIndex;
				this.gameState = message.gameState;
				server.log.info(`AI assigned to paddle ${this.paddleIndex}`);
				break;

			case 'gameState':
				this.gameState = message.state;
				break;

			case 'matchResult':
				server.log.info('Match ended:', message);
				this.stopAI();
				break;
		}
	}

	private startAI(): void {
		// AI refreshes its view every 1 second (as per requirements)
		this.refreshTimer = setInterval(() => {
			this.makeDecision();
		}, AI_REFRESH_INTERVAL);
	}

	private stopAI(): void {
		if (this.refreshTimer) {
			clearInterval(this.refreshTimer);
			this.refreshTimer = null;
		}
	}

	private makeDecision(): void {
		if (!this.gameState || this.paddleIndex === null || this.gameState.gameStatus !== 'playing') {
			return;
		}

		const paddle = this.paddleIndex === 1 ? this.gameState.paddle1 : this.gameState.paddle2;
		const ball = this.gameState.ball;

		// Simple AI logic (no A* algorithm as per requirements)
		// AI makes decisions like a human would - looking at ball position and predicting movement
		const ballDirection = this.paddleIndex === 1 ? ball.vx < 0 : ball.vx > 0;
		const paddleCenter = paddle.y + paddle.height / 2;

		if (ballDirection) {
			// Ball is coming towards AI paddle - try to intercept
			const predictedY = this.predictBallY(ball, paddle.x);

			// Occasionally make mistakes (more human-like)
			if (this.shouldMakeMistake()) {
				// AI makes a wrong decision or doesn't react
				server.log.debug('AI making intentional mistake');
				return;
			}

			// Human-like decision making with some tolerance
			const difference = predictedY - paddleCenter;
			const tolerance = 15; // Don't move for small differences (human-like)

			if (Math.abs(difference) > tolerance) {
				if (difference > 0) {
					this.sendInputWithDelay('down');
				} else {
					this.sendInputWithDelay('up');
				}
			} else {
				// Stop moving when close enough to target
				this.sendInputWithDelay('stop');
			}
		} else {
			// Ball is moving away - return to center position (defensive positioning)
			const gameCenter = this.gameState.height / 2;
			const difference = gameCenter - paddleCenter;
			const tolerance = 25; // Larger tolerance when not actively defending

			if (Math.abs(difference) > tolerance) {
				if (difference > 0) {
					this.sendInputWithDelay('down');
				} else {
					this.sendInputWithDelay('up');
				}
			} else {
				this.sendInputWithDelay('stop');
			}
		}
	}

	// Simple ball trajectory prediction (no A* algorithm)
	private predictBallY(ball: any, targetX: number): number {
		const timeToReach = Math.abs(ball.x - targetX) / Math.abs(ball.vx);
		let predictedY = ball.y + ball.vy * timeToReach;

		// Account for wall bounces
		const gameHeight = this.gameState.height;
		while (predictedY < 0 || predictedY > gameHeight) {
			if (predictedY < 0) {
				predictedY = -predictedY;
			} else if (predictedY > gameHeight) {
				predictedY = 2 * gameHeight - predictedY;
			}
		}

		// Add prediction error based on difficulty (makes AI more human-like)
		const predictionError = (1 - this.difficulty) * 30; // Up to 30px error for low difficulty
		const error = (Math.random() - 0.5) * predictionError;

		return predictedY + error;
	}

	// Occasionally make the AI "miss" or react late (human-like imperfection)
	private shouldMakeMistake(): boolean {
		const mistakeChance = (1 - this.difficulty) * 0.1; // Up to 10% mistake chance for low difficulty
		return Math.random() < mistakeChance;
	}

	private sendInput(action: string): void {
		// Don't send duplicate actions (human-like behavior)
		if (this.lastAction === action) {
			return;
		}

		if (this.connection && this.connection.readyState === WebSocket.OPEN) {
			this.connection.send(JSON.stringify({
				type: 'input',
				data: {
					action
				},
				timestamp: Date.now()
			}));

			this.lastAction = action;
			server.log.debug(`AI sent input: ${action}`);
		}
	}

	// Simulate human-like input with slight delays and imperfections
	private sendInputWithDelay(action: string): void {
		// Add small random delay to simulate human reaction time
		const delay = Math.random() * this.reactionDelay;

		setTimeout(() => {
			this.sendInput(action);
		}, delay);
	}

	public disconnect(): void {
		this.stopAI();
		if (this.connection) {
			this.connection.close();
		}
	}
}

// Active AI instances
const aiInstances = new Map();

async function start() {
	try {
		// Health check
		server.get('/health', async () => ({
			status: 'healthy',
			service: 'ai-svc',
			timestamp: new Date().toISOString(),
			activeAIs: aiInstances.size,
			refreshInterval: AI_REFRESH_INTERVAL
		}));

		// Create AI opponent for a game room
		server.post('/ai/join/:roomId', async (request: any, reply: any) => {
			const { roomId } = request.params as { roomId: string };
			const gameServiceUrl = process.env.GAME_SERVICE_URL || 'http://game-svc:3004';

			if (aiInstances.has(roomId)) {
				return reply.code(409).send({
					success: false,
					error: 'AI already active in this room'
				});
			}

			try {
				const ai = new PongAI(gameServiceUrl);
				await ai.joinGame(roomId);

				aiInstances.set(roomId, ai);

				server.log.info(`AI opponent created for room: ${roomId}`);

				return reply.send({
					success: true,
					message: 'AI opponent joined the game',
					roomId,
					refreshInterval: AI_REFRESH_INTERVAL
				});

			} catch (error) {
				server.log.error('Failed to create AI opponent:', error);
				return reply.code(500).send({
					success: false,
					error: 'Failed to create AI opponent'
				});
			}
		});

		// Remove AI opponent from a game room
		server.delete('/ai/leave/:roomId', async (request: any, reply: any) => {
			const { roomId } = request.params as { roomId: string };

			const ai = aiInstances.get(roomId);
			if (!ai) {
				return reply.code(404).send({
					success: false,
					error: 'AI not found in this room'
				});
			}

			ai.disconnect();
			aiInstances.delete(roomId);

			server.log.info(`AI opponent removed from room: ${roomId}`);

			return reply.send({
				success: true,
				message: 'AI opponent left the game'
			});
		});

		// Get AI status
		server.get('/ai/status', async () => ({
			success: true,
			activeAIs: Array.from(aiInstances.keys()),
			refreshInterval: AI_REFRESH_INTERVAL,
			algorithm: 'Simple trajectory prediction (no A*)'
		}));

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

		await server.listen({ port: PORT, host: '0.0.0.0' });
		server.log.info(`AI service started on port ${PORT}`);
		server.log.info(`AI refresh interval: ${AI_REFRESH_INTERVAL}ms`);

		// Graceful shutdown
		const gracefulShutdown = async (signal) => {
			server.log.info(`Received ${signal}, shutting down gracefully...`);

			// Disconnect all AI instances
			aiInstances.forEach((ai, roomId) => {
				server.log.info(`Disconnecting AI from room: ${roomId}`);
				ai.disconnect();
			});
			aiInstances.clear();

			try {
				await server.close();
				process.exit(0);
			} catch (error) {
				server.log.error('Error during shutdown:', error);
				process.exit(1);
			}
		};

		process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
		process.on('SIGINT', () => gracefulShutdown('SIGINT'));

	} catch (error) {
		server.log.error('Failed to start AI service:', error);
		process.exit(1);
	}
}

start();
