/**
 * Tournament Routes - HTTP endpoints for tournament management
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { TournamentService } from '../services/tournament.js';

declare module 'fastify' {
  interface FastifyInstance {
    tournamentService: TournamentService;
  }
}

export async function tournamentRoutes(fastify: FastifyInstance) {
  // Get all tournaments
  fastify.get('/tournaments', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const tournaments = await fastify.tournamentService.getAllTournaments();
      return reply.send({ success: true, tournaments });
    } catch (error) {
      fastify.log.error('Get tournaments error:', error);
      return reply.status(500).send({ success: false, error: 'Failed to fetch tournaments' });
    }
  });

  // Get tournament by ID
  fastify.get('/tournaments/:id', async (request: FastifyRequest<{
    Params: { id: string }
  }>, reply: FastifyReply) => {
    try {
      const id = parseInt(request.params.id);
      const tournament = await fastify.tournamentService.getTournamentById(id);

      if (!tournament) {
        return reply.status(404).send({ success: false, error: 'Tournament not found' });
      }

      const participants = await fastify.tournamentService.getTournamentParticipants(id);
      return reply.send({ success: true, tournament, participants });
    } catch (error) {
      fastify.log.error('Get tournament error:', error);
      return reply.status(500).send({ success: false, error: 'Failed to fetch tournament' });
    }
  });

  // Create tournament
  fastify.post('/tournaments', async (request: FastifyRequest<{
    Body: { name: string; maxParticipants: number; userId?: number; gameMode?: 'local' | 'ai' | 'remote' }
  }>, reply: FastifyReply) => {
    try {
      const { name, maxParticipants, userId, gameMode } = request.body;

      if (!name || !maxParticipants) {
        return reply.status(400).send({ success: false, error: 'Name and maxParticipants are required' });
      }

      const tournament = await fastify.tournamentService.createTournament(
        name,
        maxParticipants,
        userId || null,
        gameMode || 'local'
      );

      return reply.send({ success: true, tournament });
    } catch (error: any) {
      fastify.log.error('Create tournament error:', error);
      return reply.status(400).send({ success: false, error: error.message || 'Failed to create tournament' });
    }
  });

  // Delete tournament
  fastify.delete('/tournaments/:id', async (request: FastifyRequest<{
    Params: { id: string };
    Body: { userId: number; userRole?: string }
  }>, reply: FastifyReply) => {
    try {
      const id = parseInt(request.params.id);
      const { userId, userRole } = request.body;

      if (!userId) {
        return reply.status(400).send({ success: false, error: 'User ID is required' });
      }

      const result = await fastify.tournamentService.deleteTournament(id, userId, userRole);

      if (!result.success) {
        return reply.status(403).send({ success: false, error: result.error });
      }

      return reply.send({ success: true, message: 'Tournament deleted' });
    } catch (error) {
      fastify.log.error('Delete tournament error:', error);
      return reply.status(500).send({ success: false, error: 'Failed to delete tournament' });
    }
  });

  // Join tournament
  fastify.post('/tournaments/:id/join', async (request: FastifyRequest<{
    Params: { id: string };
    Body: { userId?: number; alias: string }
  }>, reply: FastifyReply) => {
    try {
      const id = parseInt(request.params.id);
      const { userId, alias } = request.body;

      if (!alias) {
        return reply.status(400).send({ success: false, error: 'Alias is required' });
      }

      // For anonymous users, use null as userId
      const actualUserId = userId || null;
      const result = await fastify.tournamentService.joinTournament(id, actualUserId, alias);

      if (!result.success) {
        return reply.status(400).send({ success: false, error: result.error });
      }

      return reply.send({ success: true, participant: result.participant });
    } catch (error) {
      fastify.log.error('Join tournament error:', error);
      return reply.status(500).send({ success: false, error: 'Failed to join tournament' });
    }
  });

  // Leave tournament
  fastify.post('/tournaments/:id/leave', async (request: FastifyRequest<{
    Params: { id: string };
    Body: { userId: number }
  }>, reply: FastifyReply) => {
    try {
      const id = parseInt(request.params.id);
      const { userId } = request.body;

      if (!userId) {
        return reply.status(400).send({ success: false, error: 'User ID is required' });
      }

      const result = await fastify.tournamentService.leaveTournament(id, userId);

      if (!result.success) {
        return reply.status(400).send({ success: false, error: result.error });
      }

      return reply.send({ success: true, message: 'Left tournament' });
    } catch (error) {
      fastify.log.error('Leave tournament error:', error);
      return reply.status(500).send({ success: false, error: 'Failed to leave tournament' });
    }
  });

  // Start tournament
  fastify.post('/tournaments/:id/start', async (request: FastifyRequest<{
    Params: { id: string }
  }>, reply: FastifyReply) => {
    try {
      const id = parseInt(request.params.id);
      fastify.log.info(`Starting tournament ${id}`);

      const result = await fastify.tournamentService.startTournament(id);
      fastify.log.info(`Start tournament result:`, result);

      if (!result.success) {
        fastify.log.error(`Failed to start tournament: ${result.error}`);
        return reply.status(400).send({ success: false, error: result.error });
      }

      return reply.send({ success: true, message: 'Tournament started' });
    } catch (error: any) {
      fastify.log.error('Start tournament error:', error);
      fastify.log.error('Error stack:', error.stack);
      return reply.status(500).send({ success: false, error: error.message || 'Failed to start tournament' });
    }
  });

  // Get tournament matches
  fastify.get('/tournaments/:id/matches', async (request: FastifyRequest<{
    Params: { id: string }
  }>, reply: FastifyReply) => {
    try {
      const id = parseInt(request.params.id);
      const matches = await fastify.tournamentService.getTournamentMatches(id);
      return reply.send({ success: true, matches });
    } catch (error) {
      fastify.log.error('Get matches error:', error);
      return reply.status(500).send({ success: false, error: 'Failed to fetch matches' });
    }
  });

  // Get match by ID
  fastify.get('/matches/:id', async (request: FastifyRequest<{
    Params: { id: string }
  }>, reply: FastifyReply) => {
    try {
      const id = parseInt(request.params.id);
      const match = await fastify.tournamentService.getMatchById(id);

      if (!match) {
        return reply.status(404).send({ success: false, error: 'Match not found' });
      }

      return reply.send({ success: true, match });
    } catch (error) {
      fastify.log.error('Get match error:', error);
      return reply.status(500).send({ success: false, error: 'Failed to fetch match' });
    }
  });

  // Update match result
  fastify.post('/matches/:id/result', async (request: FastifyRequest<{
    Params: { id: string };
    Body: {
      winnerId?: number;
      winnerAlias: string;
      player1Score: number;
      player2Score: number;
    }
  }>, reply: FastifyReply) => {
    try {
      const id = parseInt(request.params.id);
      const { winnerId, winnerAlias, player1Score, player2Score } = request.body;

      fastify.log.info(`Updating match ${id} result:`, { winnerId, winnerAlias, player1Score, player2Score });

      if (!winnerAlias || player1Score === undefined || player2Score === undefined) {
        fastify.log.warn('Missing required fields:', { winnerAlias, player1Score, player2Score });
        return reply.status(400).send({
          success: false,
          error: 'Winner alias and scores are required'
        });
      }

      const result = await fastify.tournamentService.updateMatchResult(id, {
        winnerId,
        winnerAlias,
        player1Score,
        player2Score
      });

      if (!result.success) {
        fastify.log.warn('Update match result failed:', result.error);
        return reply.status(400).send({ success: false, error: result.error });
      }

      fastify.log.info('Match result updated successfully');
      return reply.send({ success: true, message: 'Match result recorded' });
    } catch (error) {
      fastify.log.error('Update match result error:', error);
      return reply.status(500).send({ success: false, error: 'Failed to update match result' });
    }
  });
}
