/**
 * Matchmaking Service - Tournament and bracket management
 */

import Fastify from 'fastify';
import { elkLogger } from './utils/elk-logger.js';
import { DatabaseService } from './services/database.js';
import { TournamentService } from './services/tournament.js';
import { tournamentRoutes } from './routes/tournament.js';
import { config } from './config/index.js';

const server = Fastify({
  logger: {
    level: config.LOG_LEVEL,
    transport: config.NODE_ENV === 'development' ? {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname'
      }
    } : undefined
  }
});

const PORT = config.PORT;

// Database configuration - USE CONFIG THAT READS FROM FILES!
const dbConfig = {
  host: config.DB_HOST,
  port: config.DB_PORT,
  database: config.DB_NAME,
  user: config.DB_USER,
  password: config.DB_PASSWORD
};

async function start() {
  try {
    server.log.info('Starting matchmaking service...');
    server.log.info('Database config:', {
      host: dbConfig.host,
      port: dbConfig.port,
      database: dbConfig.database,
      user: dbConfig.user
    });

    // Initialize database
    const db = new DatabaseService(dbConfig);
    await db.connect();
    server.log.info('Database connected successfully');

    // Initialize services
    const tournamentService = new TournamentService(db);
    server.log.info('Tournament service initialized');

    // Decorate fastify instance
    server.decorate('db', db);
    server.decorate('tournamentService', tournamentService);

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

    // Health check
    server.get('/health', async () => ({
      status: 'healthy',
      service: 'matchmaking-svc',
      timestamp: new Date().toISOString()
    }));

    // Register routes
    await server.register(tournamentRoutes);

    await server.listen({ port: PORT, host: '0.0.0.0' });
    server.log.info(`Matchmaking service started on port ${PORT}`);

  } catch (error) {
    console.error('=== MATCHMAKING SERVICE STARTUP ERROR ===');
    console.error('Error:', error);
    console.error('Error type:', typeof error);
    console.error('Error constructor:', error?.constructor?.name);

    if (error instanceof Error) {
      console.error('Message:', error.message);
      console.error('Stack:', error.stack);
    } else {
      console.error('Non-Error object:', JSON.stringify(error, null, 2));
    }

    console.error('=== END ERROR ===');
    process.exit(1);
  }
}

start();
