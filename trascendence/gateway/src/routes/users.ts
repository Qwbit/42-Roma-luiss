/**
 * Users routes for Gateway - Proxy to users-svc
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { ProxyService } from '../services/proxy.js';

export async function userRoutes(fastify: FastifyInstance) {
  const proxy = fastify.proxy as ProxyService;

  // Get user profile
  fastify.get('/profile', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      // Build path with query parameters
      const queryString = new URLSearchParams(request.query as Record<string, string>).toString();
      const path = queryString ? `/users/profile?${queryString}` : '/users/profile';

      const result = await proxy.proxyRequest(
        'usersService',
        path,
        'GET',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for /profile:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Update user profile
  fastify.put('/profile', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await proxy.proxyRequest(
        'usersService',
        '/users/profile',
        'PUT',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for PUT /profile:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Avatar upload
  fastify.post('/avatar', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await proxy.proxyRequest(
        'usersService',
        '/users/avatar',
        'POST',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for POST /avatar:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Get friends list
  fastify.get('/friends', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      // Build path with query parameters
      const queryString = new URLSearchParams(request.query as Record<string, string>).toString();
      const path = queryString ? `/users/friends?${queryString}` : '/users/friends';

      const result = await proxy.proxyRequest(
        'usersService',
        path,
        'GET',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for GET /friends:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Send friend request
  fastify.post('/friends', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await proxy.proxyRequest(
        'usersService',
        '/users/friends',
        'POST',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for POST /friends:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Respond to friend request
  fastify.put('/friends/:requestId', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { requestId } = request.params as { requestId: string };
      const result = await proxy.proxyRequest(
        'usersService',
        `/users/friends/${requestId}`,
        'PUT',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for PUT /friends/:requestId:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Remove friend
  fastify.delete('/friends/:friendId', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { friendId } = request.params as { friendId: string };
      const result = await proxy.proxyRequest(
        'usersService',
        `/users/friends/${friendId}`,
        'DELETE',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for DELETE /friends/:friendId:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Get user statistics
  fastify.get('/stats', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      // Build path with query parameters
      const queryString = new URLSearchParams(request.query as Record<string, string>).toString();
      const path = queryString ? `/users/stats?${queryString}` : '/users/stats';

      const result = await proxy.proxyRequest(
        'usersService',
        path,
        'GET',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for GET /stats:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Get match history
  fastify.get('/match-history', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      // Build path with query parameters
      const queryString = new URLSearchParams(request.query as Record<string, string>).toString();
      const path = queryString ? `/users/match-history?${queryString}` : '/users/match-history';

      const result = await proxy.proxyRequest(
        'usersService',
        path,
        'GET',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for GET /match-history:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Get matches
  fastify.get('/matches', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      // Build path with query parameters
      const queryString = new URLSearchParams(request.query as Record<string, string>).toString();
      const path = queryString ? `/users/matches?${queryString}` : '/users/matches';

      const result = await proxy.proxyRequest(
        'usersService',
        path,
        'GET',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for GET /matches:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Save match result
  fastify.post('/matches', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await proxy.proxyRequest(
        'usersService',
        '/users/matches',
        'POST',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for POST /matches:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Set user online/offline status
  fastify.post('/status', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await proxy.proxyRequest(
        'usersService',
        '/users/status',
        'POST',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for POST /status:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Search users
  fastify.get('/search', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      // Build path with query parameters
      const queryString = new URLSearchParams(request.query as Record<string, string>).toString();
      const path = queryString ? `/users/search?${queryString}` : '/users/search';

      const result = await proxy.proxyRequest(
        'usersService',
        path,
        'GET',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for GET /search:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Chat routes
  // Send chat message
  fastify.post('/chat/send', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await proxy.proxyRequest(
        'usersService',
        '/chat/send',
        'POST',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for POST /chat/send:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Get chat messages
  fastify.get('/chat/:userId', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { userId } = request.params as { userId: string };
      const result = await proxy.proxyRequest(
        'usersService',
        `/chat/${userId}`,
        'GET',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for GET /chat/:userId:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });

  // Get unread chat count
  fastify.get('/chat/unread/count', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await proxy.proxyRequest(
        'usersService',
        '/chat/unread/count',
        'GET',
        request.headers,
        request.body
      );

      reply.code(result.status);
      Object.entries(result.headers).forEach(([key, value]) => {
        reply.header(key, value);
      });

      return result.data;
    } catch (error) {
      fastify.log.error('Proxy error for GET /chat/unread/count:', error);
      return reply.code(503).send({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  });
}
