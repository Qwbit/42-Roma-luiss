/**
 * Tournament Routes - Proxy to auth service tournament endpoints
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { ProxyService } from '../services/proxy';
import { Logger } from '../utils/logger';

const logger = new Logger('TournamentRoutes');

declare module 'fastify' {
  interface FastifyInstance {
    proxy: ProxyService;
  }
}

export async function tournamentRoutes(fastify: FastifyInstance) {
  // Tournament routes - proxy to auth service
  fastify.post('/tournament/create', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyPost(
        'authService',
        '/auth/tournament/create',
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Create tournament proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.get('/tournament/current', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyGet(
        'authService',
        '/auth/tournament/current',
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Get current tournament proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.get('/tournament/all', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const queryString = request.url.split('?')[1] || '';
      const result = await fastify.proxy.proxyGet(
        'authService',
        `/auth/tournament/all?${queryString}`,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Get all tournaments proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.post('/tournament/join', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyPost(
        'authService',
        '/auth/tournament/join',
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Join tournament proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.post('/tournament/:id/start', async (request: FastifyRequest<{
    Params: { id: string };
  }>, reply: FastifyReply) => {
    try {
      const { id } = request.params;
      const result = await fastify.proxy.proxyPost(
        'authService',
        `/auth/tournament/${id}/start`,
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Start tournament proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.get('/tournament/:id/next-match', async (request: FastifyRequest<{
    Params: { id: string };
  }>, reply: FastifyReply) => {
    try {
      const { id } = request.params;
      const result = await fastify.proxy.proxyGet(
        'authService',
        `/auth/tournament/${id}/next-match`,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Get next match proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.post('/tournament/:id/leave', async (request: FastifyRequest<{
    Params: { id: string };
  }>, reply: FastifyReply) => {
    try {
      const { id } = request.params;
      const result = await fastify.proxy.proxyPost(
        'authService',
        `/auth/tournament/${id}/leave`,
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Leave tournament proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.delete('/tournament/:id', async (request: FastifyRequest<{
    Params: { id: string };
  }>, reply: FastifyReply) => {
    try {
      const { id } = request.params;
      const result = await fastify.proxy.proxyDelete(
        'authService',
        `/auth/tournament/${id}`,
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Delete tournament proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.delete('/admin/tournament/:id', async (request: FastifyRequest<{
    Params: { id: string };
  }>, reply: FastifyReply) => {
    try {
      const { id } = request.params;
      const result = await fastify.proxy.proxyDelete(
        'authService',
        `/auth/admin/tournament/${id}`,
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Admin delete tournament proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // Match result recording
  fastify.post('/match/:id/result', async (request: FastifyRequest<{
    Params: { id: string };
  }>, reply: FastifyReply) => {
    try {
      const { id } = request.params;
      const result = await fastify.proxy.proxyPost(
        'authService',
        `/auth/match/${id}/result`,
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Record match result proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });
}
