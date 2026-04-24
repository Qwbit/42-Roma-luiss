/**
 * Users Service - ft_transcendence
 * Handles user profiles, friends, avatars, and statistics
 */

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import { readFileSync } from 'fs';
import { DatabaseService } from './services/database.js';
import { UserService } from './services/user.js';
import { FriendService } from './services/friend.js';
import { StatsService } from './services/stats.js';
import { AvatarService } from './services/avatar.js';
import { usersRoutes } from './routes/users.js';
import { friendRoutes } from './routes/friend.js';
import { statsRoutes } from './routes/stats.js';
import { avatarRoutes } from './routes/avatar.js';
import { chatRoutes } from './routes/chat.js';
import { healthRoutes } from './routes/health.js';
import { Logger } from './utils/logger.js';
import { elkLogger } from './utils/elk-logger.js';

const logger = new Logger('UsersService');

async function buildServer() {
  const fastify = Fastify({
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

  try {
    // Load secrets
    const jwtSecret = readFileSync(process.env.JWT_SECRET_FILE || '/run/secrets/jwt_secret', 'utf8').trim();
    const dbUser = readFileSync(process.env.DB_USER_FILE || '/run/secrets/db_user', 'utf8').trim();
    const dbPassword = readFileSync(process.env.DB_PASSWORD_FILE || '/run/secrets/db_password', 'utf8').trim();

    // Register plugins
    await fastify.register(helmet, {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"],
          connectSrc: ["'self'", "wss:", "https:"],
          fontSrc: ["'self'"],
          objectSrc: ["'none'"],
          mediaSrc: ["'self'"],
          frameSrc: ["'none'"]
        }
      }
    });

    await fastify.register(cors, {
      origin: (origin, callback) => {
        // Internal microservice - allow all origins since traffic should come through gateway
        // Gateway handles CORS properly for external clients
        callback(null, true);
      },
      credentials: true
    });

    await fastify.register(rateLimit, {
      max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
      timeWindow: parseInt(process.env.RATE_LIMIT_WINDOW || '60000')
    });

    await fastify.register(jwt, {
      secret: jwtSecret
    });

    await fastify.register(multipart, {
      limits: {
        fileSize: parseInt(process.env.UPLOAD_MAX_SIZE || '5242880'), // 5MB
        files: 1
      }
    });

    // Initialize services
    const databaseService = new DatabaseService({
      host: process.env.DB_HOST || 'postgres',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'ft_transcendence',
      user: dbUser,
      password: dbPassword
    });

    await databaseService.connect();

    const userService = new UserService(databaseService);
    const friendService = new FriendService(databaseService);
    const statsService = new StatsService(databaseService);
    const avatarService = new AvatarService(process.env.UPLOAD_PATH || '/app/uploads');

    // Decorate fastify with services
    fastify.decorate('db', databaseService);
    fastify.decorate('userService', userService);
    fastify.decorate('friendService', friendService);
    fastify.decorate('statsService', statsService);
    fastify.decorate('avatarService', avatarService);
    fastify.decorate('avatar', avatarService); // Alias for backward compatibility

    // Add authenticate method
    fastify.decorate('authenticate', async function (request: any, reply: any) {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    });

    // Add ELK logging hooks
    fastify.addHook('onRequest', async (request, reply) => {
      (request as any).startTime = Date.now();
      (request as any).requestId = Math.random().toString(36).substring(7);
    });

    fastify.addHook('onResponse', async (request, reply) => {
      const duration = Date.now() - ((request as any).startTime || Date.now());
      const userId = (request as any).user?.userId;
      const requestId = (request as any).requestId;

      await elkLogger.logHttpRequest(
        request.method,
        request.url,
        reply.statusCode,
        duration,
        userId,
        requestId
      );
    });

    // JWT verification hook - only for protected routes
    fastify.addHook('preHandler', async (request, reply) => {
      // Skip JWT verification for health endpoints
      if (request.url.startsWith('/health') || request.url.startsWith('/live') || request.url.startsWith('/ready')) {
        return;
      }

      // Skip JWT verification for routes that handle their own authentication
      // The individual routes will handle JWT verification as needed
      return;
    });

    // Register routes
    await fastify.register(healthRoutes);
    await fastify.register(usersRoutes, { prefix: '/users' });
    await fastify.register(friendRoutes, { prefix: '/friends' });
    await fastify.register(statsRoutes, { prefix: '/stats' });
    await fastify.register(avatarRoutes, { prefix: '/avatar' });
    await fastify.register(chatRoutes, { prefix: '/chat' });

    // Global error handler
    fastify.setErrorHandler(async (error, request, reply) => {
      logger.error('Request error:', error);

      const userId = (request as any).user?.userId;
      const requestId = (request as any).requestId;

      await elkLogger.logError(
        `HTTP Error: ${error.message}`,
        error,
        'http',
        userId,
        {
          method: request.method,
          url: request.url,
          requestId
        }
      );

      if (error.validation) {
        reply.status(400).send({
          error: 'Validation Error',
          message: 'Invalid input data',
          details: error.validation
        });
        return;
      }

      if (error.statusCode) {
        reply.status(error.statusCode).send({
          error: error.name || 'Error',
          message: error.message
        });
        return;
      }

      reply.status(500).send({
        error: 'Internal Server Error',
        message: 'An unexpected error occurred'
      });
    });

    return fastify;
  } catch (error) {
    logger.error('Failed to build server:', error);
    throw error;
  }
}

async function start() {
  try {
    const server = await buildServer();
    const port = parseInt(process.env.PORT || '3002');
    const host = process.env.HOST || '0.0.0.0';

    await server.listen({ port, host });
    logger.info(`Users service listening on ${host}:${port}`);

    // Test ELK logging
    await elkLogger.logInfo('Users service started successfully', 'startup', undefined, {
      port,
      host,
      elkEnabled: elkLogger.isEnabled()
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('Received SIGTERM, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('Received SIGINT, shutting down gracefully');
  process.exit(0);
});

start();
