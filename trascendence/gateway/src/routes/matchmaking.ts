/**
 * Matchmaking Routes - Tournament and bracket management
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

declare module 'fastify' {
  interface FastifyInstance {
    proxy: any;
  }
}

export async function matchmakingRoutes(fastify: FastifyInstance) {
  // Get all tournaments
  fastify.get('/tournaments', async (request, reply) => {
    try {
      const result = await fastify.proxy.proxyGet(
        'matchmakingService',
        '/tournaments',
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  // Get tournament by ID
  fastify.get('/tournaments/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyGet(
        'matchmakingService',
        `/tournaments/${id}`,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  // Create tournament
  fastify.post('/tournaments', async (request, reply) => {
    try {
      const result = await fastify.proxy.proxyPost(
        'matchmakingService',
        '/tournaments',
        request.body,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  // Delete tournament
  fastify.delete('/tournaments/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyDelete(
        'matchmakingService',
        `/tournaments/${id}`,
        request.body,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  // Join tournament
  fastify.post('/tournaments/:id/join', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyPost(
        'matchmakingService',
        `/tournaments/${id}/join`,
        request.body,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  // Leave tournament
  fastify.post('/tournaments/:id/leave', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyPost(
        'matchmakingService',
        `/tournaments/${id}/leave`,
        request.body,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  // Start tournament
  fastify.post('/tournaments/:id/start', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyPost(
        'matchmakingService',
        `/tournaments/${id}/start`,
        request.body || {},
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  // Get tournament matches
  fastify.get('/tournaments/:id/matches', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyGet(
        'matchmakingService',
        `/tournaments/${id}/matches`,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  // Get match by ID
  fastify.get('/matches/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyGet(
        'matchmakingService',
        `/matches/${id}`,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  // Record match result
  fastify.post('/matches/:id/result', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyPost(
        'matchmakingService',
        `/matches/${id}/result`,
        request.body,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  // Alternative routes with /tournament prefix for backward compatibility
  fastify.get('/tournament/tournaments', async (request, reply) => {
    try {
      const result = await fastify.proxy.proxyGet(
        'matchmakingService',
        '/tournaments',
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  fastify.get('/tournament/tournaments/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyGet(
        'matchmakingService',
        `/tournaments/${id}`,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  fastify.post('/tournament/tournaments', async (request, reply) => {
    try {
      const result = await fastify.proxy.proxyPost(
        'matchmakingService',
        '/tournaments',
        request.body,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  fastify.delete('/tournament/tournaments/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyDelete(
        'matchmakingService',
        `/tournaments/${id}`,
        request.body,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  fastify.post('/tournament/tournaments/:id/join', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyPost(
        'matchmakingService',
        `/tournaments/${id}/join`,
        request.body,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  fastify.post('/tournament/tournaments/:id/leave', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyPost(
        'matchmakingService',
        `/tournaments/${id}/leave`,
        request.body,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  fastify.post('/tournament/tournaments/:id/start', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyPost(
        'matchmakingService',
        `/tournaments/${id}/start`,
        request.body || {},
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  fastify.get('/tournament/tournaments/:id/matches', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyGet(
        'matchmakingService',
        `/tournaments/${id}/matches`,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  fastify.get('/tournament/matches/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyGet(
        'matchmakingService',
        `/matches/${id}`,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });

  fastify.post('/tournament/matches/:id/result', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await fastify.proxy.proxyPost(
        'matchmakingService',
        `/matches/${id}/result`,
        request.body,
        request.headers
      );
      return reply.status(result.status).send(result.data);
    } catch (error) {
      return reply.status(500).send({ success: false, error: 'Service unavailable' });
    }
  });
}