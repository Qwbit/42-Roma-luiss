/**
 * Auth Routes - Proxy to authentication service
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { ProxyService } from '../services/proxy';
import { Logger } from '../utils/logger';

const logger = new Logger('AuthRoutes');

declare module 'fastify' {
  interface FastifyInstance {
    proxy: ProxyService;
  }
}

export async function authRoutes(fastify: FastifyInstance) {
  // Register
  fastify.post('/register', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyPost(
        'authService',
        '/auth/register',
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Register proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // Login
  fastify.post('/login', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyPost(
        'authService',
        '/auth/login',
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Login proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // OAuth URL generation
  fastify.get('/oauth/url/:provider', async (request: FastifyRequest<{
    Params: { provider: string };
    Querystring: { redirect?: string };
  }>, reply: FastifyReply) => {
    try {
      const { provider } = request.params;
      const queryString = request.url.split('?')[1] || '';

      const result = await fastify.proxy.proxyGet(
        'authService',
        `/auth/oauth/url/${provider}?${queryString}`,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('OAuth URL proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // OAuth callback - PROPER IMPLEMENTATION
  fastify.get('/oauth/callback', async (request: any, reply: any) => {
    try {
      logger.info('=== GATEWAY OAUTH CALLBACK ===');
      const queryString = request.url.split('?')[1] || '';

      const result = await fastify.proxy.proxyGet(
        'authService',
        `/auth/oauth/callback?${queryString}`,
        request.headers
      );

      logger.info(`Auth service response: ${result.status}`);

      // If it's a redirect, pass it through
      if (result.status >= 300 && result.status < 400) {
        const location = result.headers.location;
        logger.info(`Redirecting to: ${location}`);
        if (location) {
          return reply.redirect(location);
        }
      }

      return reply.status(result.status).send(result.data);

    } catch (error) {
      logger.error('OAuth callback proxy error:', error);
      return reply.redirect('https://localhost/?error=oauth_failed');
    }
  });

  // OLD BROKEN CODE
  fastify.get('/oauth/callback-old', async (request: any, reply: any) => {
    try {
      logger.info('Gateway OAuth callback received');
      const queryString = request.url.split('?')[1] || '';

      // Make direct HTTP request to auth service
      const authUrl = `http://auth-svc:3001/auth/oauth/callback?${queryString}`;
      logger.info(`Calling auth service: ${authUrl}`);

      const response = await fetch(authUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Gateway/1.0'
        },
        redirect: 'manual' // Don't follow redirects automatically
      });

      logger.info(`Auth service response: ${response.status}`);

      // If it's a redirect, pass it through
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        logger.info(`Redirecting to: ${location}`);
        if (location) {
          return reply.redirect(location);
        }
      }

      // For other responses, return the data
      const data = await response.text();
      return reply.status(response.status).send(data);

    } catch (error) {
      logger.error('OAuth callback error:', error);
      // Fallback redirect to homepage with error
      return reply.redirect('https://localhost/?error=oauth_gateway_error');
    }
  });

  // Verify token
  fastify.get('/verify', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyGet(
        'authService',
        '/auth/verify',
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Verify token proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // Logout
  fastify.post('/logout', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyPost(
        'authService',
        '/auth/logout',
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Logout proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // Friendship management routes
  fastify.get('/admin/friendships', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const queryString = request.url.split('?')[1] || '';
      const result = await fastify.proxy.proxyGet(
        'authService',
        `/auth/admin/friendships?${queryString}`,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Admin get friendships proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.post('/admin/friendships', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyPost(
        'authService',
        '/auth/admin/friendships',
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Admin create friendship proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.patch('/admin/friendships', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyRequest(
        'authService',
        '/auth/admin/friendships',
        'PATCH',
        request.headers,
        request.body
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Admin update friendship proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.delete('/admin/friendships', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyRequest(
        'authService',
        '/auth/admin/friendships',
        'DELETE',
        request.headers,
        request.body
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Admin delete friendship proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // Profile endpoints
  fastify.get('/profile', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyGet(
        'authService',
        '/auth/profile',
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Get profile proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.put('/profile', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyPut(
        'authService',
        '/auth/profile',
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Update profile proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.get('/stats', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyGet(
        'authService',
        '/auth/stats',
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Get stats proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.get('/friends', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyGet(
        'authService',
        '/auth/friends',
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Get friends proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.get('/match-history', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const queryString = request.url.split('?')[1] || '';
      const result = await fastify.proxy.proxyGet(
        'authService',
        `/auth/match-history?${queryString}`,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Get match history proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // Change password
  fastify.post('/change-password', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyPost(
        'authService',
        '/auth/change-password',
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Change password proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // Admin routes
  fastify.get('/admin/users', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const queryString = request.url.split('?')[1] || '';
      const result = await fastify.proxy.proxyGet(
        'authService',
        `/auth/admin/users?${queryString}`,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Admin get users proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.delete('/admin/users/:identifier', async (request: FastifyRequest<{
    Params: { identifier: string };
  }>, reply: FastifyReply) => {
    try {
      const { identifier } = request.params;
      const result = await fastify.proxy.proxyDelete(
        'authService',
        `/auth/admin/users/${identifier}`,
        undefined,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Admin delete user proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  fastify.delete('/admin/users/:identifier/permanent', async (request: FastifyRequest<{
    Params: { identifier: string };
  }>, reply: FastifyReply) => {
    try {
      const { identifier } = request.params;
      const result = await fastify.proxy.proxyDelete(
        'authService',
        `/auth/admin/users/${identifier}/permanent`,
        undefined,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Admin hard delete user proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // Reactivate user account (admin)
  fastify.put('/admin/users/:identifier/reactivate', async (request: FastifyRequest<{
    Params: { identifier: string }
  }>, reply: FastifyReply) => {
    try {
      const { identifier } = request.params;

      logger.info(`Reactivate user request for: ${identifier}`);

      const result = await fastify.proxy.proxyPut(
        'authService',
        `/auth/admin/users/${identifier}/reactivate`,
        {},
        request.headers
      );

      logger.info(`Reactivate user response: ${result.status}`);

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Reactivate user proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // Delete/Deactivate own account
  fastify.delete('/account', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyRequest(
        'authService',
        '/auth/account',
        'DELETE',
        request.headers,
        request.body
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Delete account proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // Search users
  fastify.get('/search-users', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const queryString = request.url.split('?')[1] || '';
      const result = await fastify.proxy.proxyGet(
        'authService',
        `/auth/search-users?${queryString}`,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Search users proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // Send friend request
  fastify.post('/friend-request', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyPost(
        'authService',
        '/auth/friend-request',
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Send friend request proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // Get pending friend requests
  fastify.get('/pending-requests', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyGet(
        'authService',
        '/auth/pending-requests',
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Get pending requests proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

  // Respond to friend request
  fastify.post('/respond-friend-request', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await fastify.proxy.proxyPost(
        'authService',
        '/auth/respond-friend-request',
        request.body,
        request.headers
      );

      return reply.status(result.status).send(result.data);
    } catch (error) {
      logger.error('Respond to friend request proxy error:', error);
      return reply.status(503).send({
        success: false,
        error: 'Authentication service unavailable'
      });
    }
  });

}
