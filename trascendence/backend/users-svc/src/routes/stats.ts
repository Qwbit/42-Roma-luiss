/**
 * Stats Routes - User statistics and match history
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { StatsService } from '../services/stats.js';
import { Logger } from '../utils/logger.js';

const logger = new Logger('StatsRoutes');

declare module 'fastify' {
  interface FastifyInstance {
    statsService: StatsService;
  }
}

export async function statsRoutes(fastify: FastifyInstance) {
  // Authentication preHandler
  const authenticate = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.send(err);
    }
  };

  // Get user stats
  fastify.get('/', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const stats = await fastify.statsService.getUserStats(payload.userId);

      if (!stats) {
        // Return empty stats instead of 404 for new users
        logger.httpEvent('GET', '/stats', 200, Date.now() - startTime, payload.userId);
        return reply.send({
          success: true,
          stats: {
            games_played: 0,
            games_won: 0,
            games_lost: 0,
            win_rate: 0,
            total_score: 0,
            average_score: 0,
            best_streak: 0,
            current_streak: 0
          }
        });
      }

      logger.httpEvent('GET', '/stats', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        stats
      });
    } catch (error) {
      logger.error('Get stats error:', error);
      logger.httpEvent('GET', '/stats', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get stats'
      });
    }
  });

  // Get user stats by ID
  fastify.get('/:userId', {
    preHandler: [authenticate],
    schema: {
      params: {
        type: 'object',
        required: ['userId'],
        properties: {
          userId: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Params: { userId: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const { userId } = request.params;

      const stats = await fastify.statsService.getUserStats(userId);

      if (!stats) {
        logger.httpEvent('GET', `/stats/${userId}`, 404, Date.now() - startTime, payload.userId);
        return reply.status(404).send({
          success: false,
          error: 'Stats not found'
        });
      }

      logger.httpEvent('GET', `/stats/${userId}`, 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        stats
      });
    } catch (error) {
      logger.error('Get user stats error:', error);
      logger.httpEvent('GET', `/stats/${request.params.userId}`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get user stats'
      });
    }
  });

  // Get match history
  fastify.get('/matches', {
    preHandler: [authenticate],
    schema: {
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'number', minimum: 1, maximum: 100, default: 20 },
          offset: { type: 'number', minimum: 0, default: 0 }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Querystring: { limit?: number; offset?: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const { limit = 20, offset = 0 } = request.query;

      const matches = await fastify.statsService.getMatchHistory(payload.userId, limit, offset);

      logger.httpEvent('GET', '/stats/matches', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        matches,
        count: matches.length,
        limit,
        offset
      });
    } catch (error) {
      logger.error('Get match history error:', error);
      logger.httpEvent('GET', '/stats/matches', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get match history'
      });
    }
  });

  // Get recent matches
  fastify.get('/matches/recent', {
    preHandler: [authenticate],
    schema: {
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'number', minimum: 1, maximum: 20, default: 5 }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Querystring: { limit?: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const { limit = 5 } = request.query;

      const matches = await fastify.statsService.getRecentMatches(payload.userId, limit);

      logger.httpEvent('GET', '/stats/matches/recent', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        matches,
        count: matches.length
      });
    } catch (error) {
      logger.error('Get recent matches error:', error);
      logger.httpEvent('GET', '/stats/matches/recent', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get recent matches'
      });
    }
  });

  // Record game result (internal endpoint - called by game service)
  fastify.post('/record', {
    schema: {
      body: {
        type: 'object',
        required: ['user_id', 'opponent_type', 'user_score', 'opponent_score', 'duration'],
        properties: {
          user_id: { type: 'number' },
          opponent_id: { type: 'number' },
          opponent_type: { type: 'string', enum: ['human', 'ai'] },
          user_score: { type: 'number', minimum: 0 },
          opponent_score: { type: 'number', minimum: 0 },
          duration: { type: 'number', minimum: 0 },
          tournament_id: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: {
      user_id: number;
      opponent_id?: number;
      opponent_type: 'human' | 'ai';
      user_score: number;
      opponent_score: number;
      duration: number;
      tournament_id?: number;
    }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const gameResult = request.body;
      const success = await fastify.statsService.recordGameResult(gameResult);

      const statusCode = success ? 200 : 400;
      logger.httpEvent('POST', '/stats/record', statusCode, Date.now() - startTime);

      return reply.status(statusCode).send({
        success,
        message: success ? 'Game result recorded' : 'Failed to record game result'
      });
    } catch (error) {
      logger.error('Record game result error:', error);
      logger.httpEvent('POST', '/stats/record', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to record game result'
      });
    }
  });

  // Get leaderboard
  fastify.get('/leaderboard', {
    preHandler: [authenticate],
    schema: {
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
          offset: { type: 'number', minimum: 0, default: 0 }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Querystring: { limit?: number; offset?: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const { limit = 10, offset = 0 } = request.query;

      const leaderboard = await fastify.statsService.getLeaderboard(limit, offset);

      logger.httpEvent('GET', '/stats/leaderboard', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        leaderboard,
        count: leaderboard.length,
        limit,
        offset
      });
    } catch (error) {
      logger.error('Get leaderboard error:', error);
      logger.httpEvent('GET', '/stats/leaderboard', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get leaderboard'
      });
    }
  });

  // Get win rate
  fastify.get('/win-rate', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const winRate = await fastify.statsService.getWinRate(payload.userId);

      logger.httpEvent('GET', '/stats/win-rate', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        win_rate: winRate
      });
    } catch (error) {
      logger.error('Get win rate error:', error);
      logger.httpEvent('GET', '/stats/win-rate', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get win rate'
      });
    }
  });

  // Get streak info
  fastify.get('/streak', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const streakInfo = await fastify.statsService.getStreakInfo(payload.userId);

      logger.httpEvent('GET', '/stats/streak', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        ...streakInfo
      });
    } catch (error) {
      logger.error('Get streak info error:', error);
      logger.httpEvent('GET', '/stats/streak', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get streak info'
      });
    }
  });

  // Get game stats summary
  fastify.get('/summary', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };

      const [gameStats, opponentStats, streakInfo] = await Promise.all([
        fastify.statsService.getGameStats(payload.userId),
        fastify.statsService.getOpponentStats(payload.userId),
        fastify.statsService.getStreakInfo(payload.userId)
      ]);

      logger.httpEvent('GET', '/stats/summary', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        summary: {
          games: gameStats,
          opponents: opponentStats,
          streaks: streakInfo
        }
      });
    } catch (error) {
      logger.error('Get stats summary error:', error);
      logger.httpEvent('GET', '/stats/summary', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get stats summary'
      });
    }
  });
}
