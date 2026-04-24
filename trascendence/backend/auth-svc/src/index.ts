/**
 * Authentication Service - ft_transcendence
 * Handles user registration, login, and OAuth2/PKCE flows
 */

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import jwt from '@fastify/jwt';
import { readFileSync } from 'fs';
import { DatabaseService } from './services/database.js';
import { VaultService } from './services/vault.js';
import { AuthService } from './services/auth.js';
import { OAuthService } from './services/oauth.js';
import { authRoutes } from './routes/auth.js';
import { healthRoutes } from './routes/health.js';
import { Logger } from './utils/logger.js';
import { elkLogger } from './utils/elk-logger.js';
import { config } from './config/index.js';

const logger = new Logger('AuthService');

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
      origin: true,  // Allow all origins for internal service-to-service communication
      credentials: true
    });

    await fastify.register(rateLimit, {
      max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
      timeWindow: parseInt(process.env.RATE_LIMIT_WINDOW || '60000')
    });

    await fastify.register(jwt, {
      secret: jwtSecret,
      sign: {
        expiresIn: process.env.JWT_EXPIRES_IN || '24h'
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

    const vaultService = new VaultService({
      endpoint: config.VAULT_ADDR,
      token: config.VAULT_TOKEN
    });

    const authService = new AuthService(databaseService);
    const oauthService = new OAuthService(databaseService);

    // Initialize OAuth service
    await oauthService.initialize();

    // Decorate fastify with services
    fastify.decorate('db', databaseService);
    fastify.decorate('vault', vaultService);
    fastify.decorate('authService', authService);
    fastify.decorate('oauthService', oauthService);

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

    // Register routes
    await fastify.register(healthRoutes);
    logger.info('Health routes registered');

    try {
      await fastify.register(authRoutes, { prefix: '/auth' });
      logger.info('Auth routes registered successfully');
    } catch (error) {
      logger.error('Failed to register auth routes:', error);
      throw error;
    }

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
    const port = parseInt(process.env.PORT || '3001');
    const host = process.env.HOST || '0.0.0.0';

    await server.listen({ port, host });
    logger.info(`Auth service listening on ${host}:${port}`);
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
