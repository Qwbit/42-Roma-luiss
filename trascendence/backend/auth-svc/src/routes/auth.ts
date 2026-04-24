/**
 * Authentication Routes - Registration, Login, OAuth
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { AuthService } from '../services/auth.js';
import { OAuthService } from '../services/oauth.js';
import { DatabaseService } from '../services/database.js';
import { Logger } from '../utils/logger.js';
import { elkLogger } from '../utils/elk-logger.js';
import { config } from '../config/index.js';

const logger = new Logger('AuthRoutes');

function createFrontendBaseUrl(): URL {
  try {
    return new URL(config.FRONTEND_BASE_URL);
  } catch (error) {
    logger.error('Invalid FRONTEND_BASE_URL configuration, falling back to https://localhost:4444', error);
    return new URL('https://localhost:4444');
  }
}

function resolveFrontendRedirect(target?: string): URL {
  const fallbackUrl = createFrontendBaseUrl();
  const fallbackHost = fallbackUrl.host;

  if (!target) {
    return fallbackUrl;
  }

  try {
    const candidate = target.startsWith('http://') || target.startsWith('https://')
      ? new URL(target)
      : new URL(target, fallbackUrl);

    if (candidate.host !== fallbackHost) {
      logger.warn(`Blocking OAuth redirect outside allowed host: ${candidate.host}`);
      return createFrontendBaseUrl();
    }

    return candidate;
  } catch (error) {
    logger.error('Failed to parse OAuth redirect destination, using fallback:', error);
    return createFrontendBaseUrl();
  }
}

declare module 'fastify' {
  interface FastifyInstance {
    authService: AuthService;
    oauthService: OAuthService;
    db: DatabaseService;
  }
}

export async function authRoutes(fastify: FastifyInstance) {
  // Registration endpoint
  fastify.post('/register', {
    schema: {
      body: {
        type: 'object',
        required: ['email', 'password', 'display_name'],
        properties: {
          email: { type: 'string', format: 'email', maxLength: 255 },
          password: { type: 'string', minLength: 8, maxLength: 128 },
          display_name: { type: 'string', minLength: 2, maxLength: 50 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                email: { type: 'string' },
                display_name: { type: 'string' },
                avatar_url: { type: 'string' },
                created_at: { type: 'string' }
              }
            },
            token: { type: 'string' }
          }
        },
        400: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { email: string; password: string; display_name: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const result = await fastify.authService.register(request.body);

      if (!result.success) {
        logger.authEvent('registration_failed', undefined, request.body.email, false, { error: result.error });
        await elkLogger.logError(
          `Registration failed: ${result.error}`,
          new Error(result.error || 'Registration failed'),
          'authentication',
          undefined,
          { email: request.body.email, displayName: request.body.display_name }
        );
        return reply.status(400).send({
          success: false,
          error: result.error
        });
      }

      // Generate JWT token
      const token = fastify.jwt.sign({
        userId: result.user!.id,
        email: result.user!.email
      });

      logger.authEvent('registration_success', result.user!.id, result.user!.email);
      logger.httpEvent('POST', '/auth/register', 200, Date.now() - startTime, result.user!.id);

      await elkLogger.logInfo(
        `User registered successfully: ${result.user!.email}`,
        'authentication',
        result.user!.id,
        { email: result.user!.email, displayName: result.user!.display_name }
      );

      return reply.send({
        success: true,
        user: result.user,
        token
      });
    } catch (error) {
      logger.error('Registration endpoint error:', error);
      logger.httpEvent('POST', '/auth/register', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Registration failed. Please try again.'
      });
    }
  });

  // Login endpoint
  fastify.post('/login', {
    schema: {
      body: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', maxLength: 255 },
          password: { type: 'string', minLength: 1, maxLength: 128 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                email: { type: 'string' },
                display_name: { type: 'string' },
                avatar_url: { type: 'string' },
                role: { type: 'string' }
              }
            },
            token: { type: 'string' }
          }
        },
        401: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { email: string; password: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const result = await fastify.authService.login(request.body);

      if (!result.success) {
        logger.authEvent('login_failed', undefined, request.body.email, false, { error: result.error });
        logger.httpEvent('POST', '/auth/login', 401, Date.now() - startTime);

        await elkLogger.logError(
          `Login failed: ${result.error}`,
          new Error(result.error || 'Login failed'),
          'authentication',
          undefined,
          { email: request.body.email }
        );

        return reply.status(401).send({
          success: false,
          error: result.error
        });
      }

      // Generate JWT token
      const token = fastify.jwt.sign({
        userId: result.user!.id,
        email: result.user!.email
      });

      logger.authEvent('login_success', result.user!.id, result.user!.email);
      logger.httpEvent('POST', '/auth/login', 200, Date.now() - startTime, result.user!.id);

      await elkLogger.logInfo(
        `User logged in successfully: ${result.user!.email}`,
        'authentication',
        result.user!.id,
        { email: result.user!.email }
      );

      return reply.send({
        success: true,
        user: result.user,
        token
      });
    } catch (error) {
      logger.error('Login endpoint error:', error);
      logger.httpEvent('POST', '/auth/login', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Login failed. Please try again.'
      });
    }
  });

  // OAuth URL generation
  fastify.get('/oauth/url/:provider', {
    schema: {
      params: {
        type: 'object',
        required: ['provider'],
        properties: {
          provider: { type: 'string', enum: ['github', 'google'] }
        }
      },
      querystring: {
        type: 'object',
        properties: {
          redirect: { type: 'string', maxLength: 512 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            url: { type: 'string' }
          }
        },
        400: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Params: { provider: string };
    Querystring: { redirect?: string };
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { provider } = request.params;
      const { redirect } = request.query;

      const authUrl = await fastify.oauthService.generateAuthUrl(provider, redirect);

      if (!authUrl) {
        logger.error(`Failed to generate OAuth URL for provider: ${provider}`);
        logger.httpEvent('GET', `/auth/oauth/url/${provider}`, 400, Date.now() - startTime);
        return reply.status(400).send({
          success: false,
          error: 'Failed to generate OAuth URL'
        });
      }

      logger.info(`OAuth URL generated for ${provider}`);
      logger.httpEvent('GET', `/auth/oauth/url/${provider}`, 200, Date.now() - startTime);

      return reply.send({
        success: true,
        url: authUrl
      });
    } catch (error) {
      logger.error('OAuth URL generation error:', error);
      logger.httpEvent('GET', `/auth/oauth/url/${request.params.provider}`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to generate OAuth URL'
      });
    }
  });

  // OAuth callback - PROPER IMPLEMENTATION
  fastify.get('/oauth/callback', async (request: any, reply: any) => {
    const startTime = Date.now();

    try {
      const { code, state, error, error_description } = request.query;

      logger.info(`OAuth callback: code=${!!code}, state=${!!state}, error=${error}`);

      // Handle OAuth errors from provider
      if (error) {
        logger.error(`OAuth provider error: ${error} - ${error_description}`);
        return reply.redirect(`https://localhost/?error=oauth_${error}`);
      }

      if (!code || !state) {
        logger.error('Missing authorization code or state');
        return reply.redirect('https://localhost/?error=missing_oauth_params');
      }

      // Use the OAuth service to handle the callback
      const result = await fastify.oauthService.handleCallback(code, state);

      if (!result.success) {
        logger.error(`OAuth callback failed: ${result.error}`);
        return reply.redirect('https://localhost/?error=oauth_failed');
      }

      if (!result.user) {
        logger.error('OAuth callback succeeded but no user returned');
        return reply.redirect('https://localhost/?error=oauth_no_user');
      }

      // Generate JWT token
      logger.info(`Generating JWT token for user ID: ${result.user.id}, email: ${result.user.email}`);

      let token;
      try {
        token = fastify.jwt.sign({
          userId: result.user.id,
          email: result.user.email
        });
        logger.info(`JWT token generated successfully`);
      } catch (jwtError) {
        logger.error(`JWT token generation failed:`, jwtError);
        return reply.redirect('https://localhost/?error=jwt_failed');
      }

      logger.info(`OAuth success for user: ${result.user.email}`);

      // Redirect to frontend with token and user data
      let redirectUrl;
      try {
        redirectUrl = resolveFrontendRedirect(result.redirectUrl);
        redirectUrl.searchParams.set('token', token);
        redirectUrl.searchParams.set('user', JSON.stringify({
          id: result.user.id,
          email: result.user.email,
          display_name: result.user.display_name,
          avatar_url: result.user.avatar_url,
          role: result.user.role || 'user'
        }));

        logger.info(`Redirecting to frontend URL: ${redirectUrl.toString().substring(0, 150)}...`);
        return reply.redirect(redirectUrl.toString());
      } catch (urlError) {
        logger.error(`URL construction failed:`, urlError);
        return reply.redirect(`${config.FRONTEND_BASE_URL}?error=url_failed`);
      }

    } catch (error) {
      logger.error('OAuth callback exception:', error);
      return reply.redirect('https://localhost/?error=oauth_exception');
    }
  });

  // Verify token endpoint
  fastify.get('/verify', {
    preHandler: async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    },
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                email: { type: 'string' },
                display_name: { type: 'string' },
                avatar_url: { type: 'string' }
              }
            }
          }
        }
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number; email: string };
      const user = await fastify.authService.getUserById(payload.userId);

      if (!user) {
        logger.httpEvent('GET', '/auth/verify', 404, Date.now() - startTime);
        return reply.status(404).send({
          success: false,
          error: 'User not found'
        });
      }

      logger.httpEvent('GET', '/auth/verify', 200, Date.now() - startTime, user.id);

      return reply.send({
        success: true,
        user
      });
    } catch (error) {
      logger.error('Token verification error:', error);
      logger.httpEvent('GET', '/auth/verify', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Token verification failed'
      });
    }
  });

  // Logout endpoint
  fastify.post('/logout', {
    preHandler: async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number; email: string };

      logger.authEvent('logout', payload.userId, payload.email);
      logger.httpEvent('POST', '/auth/logout', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        message: 'Logged out successfully'
      });
    } catch (error) {
      logger.error('Logout error:', error);
      logger.httpEvent('POST', '/auth/logout', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Logout failed'
      });
    }
  });

  // Reactivate user account (admin only)
  fastify.put('/admin/users/:identifier/reactivate', {
    schema: {
      params: {
        type: 'object',
        required: ['identifier'],
        properties: {
          identifier: { type: 'string', minLength: 1 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Params: { identifier: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();
    const { identifier } = request.params;

    try {
      const result = await fastify.authService.reactivateUserByIdentifier(identifier);

      if (!result.success) {
        logger.httpEvent('PUT', `/auth/admin/users/${identifier}/reactivate`, 404, Date.now() - startTime);
        return reply.status(404).send({
          success: false,
          error: result.error
        });
      }

      logger.httpEvent('PUT', `/auth/admin/users/${identifier}/reactivate`, 200, Date.now() - startTime);

      return reply.send({
        success: true,
        message: `User ${identifier} reactivated successfully`
      });
    } catch (error) {
      logger.error('Reactivate user error:', error);
      logger.httpEvent('PUT', `/auth/admin/users/${identifier}/reactivate`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to reactivate user'
      });
    }
  });

  // Delete account endpoint
  fastify.delete('/account', {
    preHandler: async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    },
    schema: {
      body: {
        type: 'object',
        required: ['password'],
        properties: {
          password: { type: 'string', minLength: 1, maxLength: 128 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' }
          }
        },
        400: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { password: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number; email: string };
      const { password } = request.body;

      const result = await fastify.authService.deleteAccount(payload.userId, password);

      if (!result.success) {
        logger.httpEvent('DELETE', '/auth/account', 400, Date.now() - startTime, payload.userId);
        return reply.status(400).send({
          success: false,
          error: result.error
        });
      }

      logger.authEvent('account_deleted', payload.userId, payload.email);
      logger.httpEvent('DELETE', '/auth/account', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        message: 'Account deleted successfully'
      });
    } catch (error) {
      logger.error('Delete account endpoint error:', error);
      logger.httpEvent('DELETE', '/auth/account', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to delete account. Please try again.'
      });
    }
  });

  // Admin endpoints
  fastify.get('/admin/users', {
    schema: {
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 20 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            users: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'number' },
                  email: { type: 'string' },
                  display_name: { type: 'string' },
                  avatar_url: { type: 'string' },
                  oauth_provider: { type: 'string' },
                  is_active: { type: 'boolean' },
                  created_at: { type: 'string' },
                  updated_at: { type: 'string' }
                }
              }
            },
            total: { type: 'number' },
            page: { type: 'number' },
            totalPages: { type: 'number' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Querystring: { page?: number; limit?: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { page = 1, limit = 20 } = request.query;
      const result = await fastify.authService.getAllUsers(page, limit);

      logger.httpEvent('GET', '/auth/admin/users', 200, Date.now() - startTime);

      return reply.send(result);
    } catch (error) {
      logger.error('Get all users error:', error);
      logger.httpEvent('GET', '/auth/admin/users', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch users'
      });
    }
  });

  fastify.delete('/admin/users/:identifier', {
    schema: {
      params: {
        type: 'object',
        required: ['identifier'],
        properties: {
          identifier: { type: 'string', minLength: 1 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Params: { identifier: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { identifier } = request.params;
      const result = await fastify.authService.deleteUserByIdentifier(identifier);

      if (!result.success) {
        logger.httpEvent('DELETE', `/auth/admin/users/${identifier}`, 404, Date.now() - startTime);
        return reply.status(404).send({
          success: false,
          error: result.error
        });
      }

      logger.httpEvent('DELETE', `/auth/admin/users/${identifier}`, 200, Date.now() - startTime);

      return reply.send({
        success: true,
        message: `User ${identifier} soft deleted successfully`
      });
    } catch (error) {
      logger.error('Delete user error:', error);
      logger.httpEvent('DELETE', `/auth/admin/users/${request.params.identifier}`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to delete user'
      });
    }
  });

  fastify.delete('/admin/users/:identifier/permanent', {
    schema: {
      params: {
        type: 'object',
        required: ['identifier'],
        properties: {
          identifier: { type: 'string', minLength: 1 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Params: { identifier: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { identifier } = request.params;
      const result = await fastify.authService.hardDeleteUserByIdentifier(identifier);

      if (!result.success) {
        logger.httpEvent('DELETE', `/auth/admin/users/${identifier}/permanent`, 404, Date.now() - startTime);
        return reply.status(404).send({
          success: false,
          error: result.error
        });
      }

      logger.httpEvent('DELETE', `/auth/admin/users/${identifier}/permanent`, 200, Date.now() - startTime);

      return reply.send({
        success: true,
        message: `User ${identifier} permanently deleted from database`
      });
    } catch (error) {
      logger.error('Hard delete user error:', error);
      logger.httpEvent('DELETE', `/auth/admin/users/${request.params.identifier}/permanent`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to permanently delete user'
      });
    }
  });

  // Friendship management endpoints
  fastify.get('/admin/friendships', {
    schema: {
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 50 }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Querystring: { page?: number; limit?: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { page = 1, limit = 50 } = request.query;
      const result = await fastify.authService.getAllFriendships(page, limit);

      logger.httpEvent('GET', '/auth/admin/friendships', 200, Date.now() - startTime);

      return reply.send(result);
    } catch (error) {
      logger.error('Get all friendships error:', error);
      logger.httpEvent('GET', '/auth/admin/friendships', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch friendships'
      });
    }
  });

  fastify.post('/admin/friendships', {
    schema: {
      body: {
        type: 'object',
        required: ['requester', 'addressee'],
        properties: {
          requester: { type: 'string', minLength: 1 },
          addressee: { type: 'string', minLength: 1 }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { requester: string; addressee: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { requester, addressee } = request.body;
      const result = await fastify.authService.createFriendRequest(requester, addressee);

      if (!result.success) {
        logger.httpEvent('POST', '/auth/admin/friendships', 400, Date.now() - startTime);
        return reply.status(400).send({
          success: false,
          error: result.error
        });
      }

      logger.httpEvent('POST', '/auth/admin/friendships', 200, Date.now() - startTime);

      return reply.send({
        success: true,
        message: 'Friendship created successfully'
      });
    } catch (error) {
      logger.error('Create friendship error:', error);
      logger.httpEvent('POST', '/auth/admin/friendships', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to create friendship'
      });
    }
  });

  fastify.patch('/admin/friendships', {
    schema: {
      body: {
        type: 'object',
        required: ['requester', 'addressee', 'status'],
        properties: {
          requester: { type: 'string', minLength: 1 },
          addressee: { type: 'string', minLength: 1 },
          status: { type: 'string', enum: ['pending', 'accepted', 'declined', 'blocked'] }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { requester: string; addressee: string; status: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { requester, addressee, status } = request.body;
      const result = await fastify.authService.updateFriendshipStatus(requester, addressee, status);

      if (!result.success) {
        logger.httpEvent('PATCH', '/auth/admin/friendships', 400, Date.now() - startTime);
        return reply.status(400).send({
          success: false,
          error: result.error
        });
      }

      logger.httpEvent('PATCH', '/auth/admin/friendships', 200, Date.now() - startTime);

      return reply.send({
        success: true,
        message: 'Friendship status updated successfully'
      });
    } catch (error) {
      logger.error('Update friendship error:', error);
      logger.httpEvent('PATCH', '/auth/admin/friendships', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to update friendship'
      });
    }
  });

  fastify.delete('/admin/friendships', {
    schema: {
      body: {
        type: 'object',
        required: ['requester', 'addressee'],
        properties: {
          requester: { type: 'string', minLength: 1 },
          addressee: { type: 'string', minLength: 1 }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { requester: string; addressee: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { requester, addressee } = request.body;
      const result = await fastify.authService.deleteFriendship(requester, addressee);

      if (!result.success) {
        logger.httpEvent('DELETE', '/auth/admin/friendships', 404, Date.now() - startTime);
        return reply.status(404).send({
          success: false,
          error: result.error
        });
      }

      logger.httpEvent('DELETE', '/auth/admin/friendships', 200, Date.now() - startTime);

      return reply.send({
        success: true,
        message: 'Friendship deleted successfully'
      });
    } catch (error) {
      logger.error('Delete friendship error:', error);
      logger.httpEvent('DELETE', '/auth/admin/friendships', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to delete friendship'
      });
    }
  });

  // Profile endpoints
  fastify.get('/profile', {
    preHandler: async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number; email: string };
      const user = await fastify.authService.getUserById(payload.userId);

      if (!user) {
        logger.httpEvent('GET', '/auth/profile', 404, Date.now() - startTime);
        return reply.status(404).send({
          success: false,
          error: 'User not found'
        });
      }

      logger.httpEvent('GET', '/auth/profile', 200, Date.now() - startTime, user.id);

      return reply.send({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          displayName: user.display_name,
          avatarUrl: user.avatar_url || '/default-avatar.svg',
          role: user.role || 'user',
          isOnline: true,
          createdAt: user.created_at
        }
      });
    } catch (error) {
      logger.error('Get profile error:', error);
      logger.httpEvent('GET', '/auth/profile', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get profile'
      });
    }
  });

  fastify.put('/profile', {
    preHandler: async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    },
    schema: {
      body: {
        type: 'object',
        properties: {
          displayName: { type: 'string', minLength: 3, maxLength: 30 }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { displayName?: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number; email: string };
      const { displayName } = request.body;

      if (!displayName) {
        return reply.status(400).send({
          success: false,
          error: 'Display name is required'
        });
      }

      // Validate display name
      if (!/^[A-Za-z0-9_//-]{3,30}$/.test(displayName)) {
        return reply.status(400).send({
          success: false,
          error: 'Invalid display name format'
        });
      }

      const updatedUser = await fastify.db.updateUser(payload.userId, {
        display_name: displayName
      });

      if (!updatedUser) {
        return reply.status(500).send({
          success: false,
          error: 'Failed to update profile'
        });
      }

      logger.httpEvent('PUT', '/auth/profile', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          displayName: updatedUser.display_name,
          avatarUrl: updatedUser.avatar_url
        }
      });
    } catch (error) {
      logger.error('Update profile error:', error);
      logger.httpEvent('PUT', '/auth/profile', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to update profile'
      });
    }
  });

  fastify.get('/stats', {
    preHandler: async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number; email: string };

      // Get user stats from database
      const statsQuery = `
        SELECT
          COALESCE(total_matches, 0) as total_matches,
          COALESCE(wins, 0) as wins,
          COALESCE(losses, 0) as losses,
          COALESCE(tournaments_played, 0) as tournaments_played,
          COALESCE(tournaments_won, 0) as tournaments_won,
          COALESCE(current_win_streak, 0) as current_win_streak
        FROM user_stats
        WHERE user_id = $1
      `;

      const result = await fastify.db.query(statsQuery, [payload.userId]);
      const stats = result.rows[0] || {
        total_matches: 0,
        wins: 0,
        losses: 0,
        tournaments_played: 0,
        tournaments_won: 0,
        current_win_streak: 0
      };

      const winRate = stats.total_matches > 0
        ? Math.round((stats.wins / stats.total_matches) * 100)
        : 0;

      logger.httpEvent('GET', '/auth/stats', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        stats: {
          totalMatches: parseInt(stats.total_matches),
          wins: parseInt(stats.wins),
          losses: parseInt(stats.losses),
          winRate: winRate,
          tournamentsPlayed: parseInt(stats.tournaments_played),
          tournamentsWon: parseInt(stats.tournaments_won),
          currentWinStreak: parseInt(stats.current_win_streak)
        }
      });
    } catch (error) {
      logger.error('Get stats error:', error);
      logger.httpEvent('GET', '/auth/stats', 500, Date.now() - startTime);

      return reply.send({
        success: true,
        stats: {
          totalMatches: 0,
          wins: 0,
          losses: 0,
          winRate: 0,
          tournamentsPlayed: 0,
          tournamentsWon: 0,
          currentWinStreak: 0
        }
      });
    }
  });

  fastify.get('/friends', {
    preHandler: async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number; email: string };

      // Get friends from database
      const friendsQuery = `
        SELECT
          u.id,
          u.display_name,
          u.avatar_url,
          u.is_online
        FROM friendships f
        JOIN users u ON (
          CASE
            WHEN f.requester_id = $1 THEN f.addressee_id = u.id
            WHEN f.addressee_id = $1 THEN f.requester_id = u.id
          END
        )
        WHERE (f.requester_id = $1 OR f.addressee_id = $1)
          AND f.status = 'accepted'
          AND u.is_active = true
        ORDER BY u.display_name
      `;

      const result = await fastify.db.query(friendsQuery, [payload.userId]);

      const friends = result.rows.map(row => ({
        id: row.id,
        displayName: row.display_name,
        avatarUrl: row.avatar_url || '/default-avatar.svg',
        isOnline: row.is_online || false
      }));

      logger.httpEvent('GET', '/auth/friends', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        friends
      });
    } catch (error) {
      logger.error('Get friends error:', error);
      logger.httpEvent('GET', '/auth/friends', 500, Date.now() - startTime);

      return reply.send({
        success: true,
        friends: []
      });
    }
  });

  fastify.get('/match-history', {
    preHandler: async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    }
  }, async (request: FastifyRequest<{
    Querystring: { limit?: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number; email: string };
      const limit = request.query.limit || 5;

      // Get match history from database
      const matchesQuery = `
        SELECT
          m.id,
          m.player1_id,
          m.player2_id,
          m.player1_alias,
          m.player2_alias,
          m.player1_score,
          m.player2_score,
          m.winner_id,
          m.completed_at
        FROM matches m
        WHERE (m.player1_id = $1 OR m.player2_id = $1)
          AND m.status = 'completed'
        ORDER BY m.completed_at DESC
        LIMIT $2
      `;

      const result = await fastify.db.query(matchesQuery, [payload.userId, limit]);

      const matches = result.rows.map(row => {
        const isPlayer1 = row.player1_id === payload.userId;
        const playerScore = isPlayer1 ? row.player1_score : row.player2_score;
        const opponentScore = isPlayer1 ? row.player2_score : row.player1_score;
        const opponentAlias = isPlayer1 ? row.player2_alias : row.player1_alias;

        let result = 'loss';
        if (row.winner_id === payload.userId) {
          result = 'win';
        } else if (row.winner_id === null) {
          result = 'draw';
        }

        return {
          id: row.id,
          result,
          opponent: {
            id: isPlayer1 ? row.player2_id : row.player1_id,
            alias: opponentAlias
          },
          score: {
            player: playerScore,
            opponent: opponentScore
          },
          playedAt: row.completed_at
        };
      });

      logger.httpEvent('GET', '/auth/match-history', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        matches
      });
    } catch (error) {
      logger.error('Get match history error:', error);
      logger.httpEvent('GET', '/auth/match-history', 500, Date.now() - startTime);

      return reply.send({
        success: true,
        matches: []
      });
    }
  });

  // Change password endpoint
  fastify.post('/change-password', {
    preHandler: async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    },
    schema: {
      body: {
        type: 'object',
        required: ['current_password', 'new_password'],
        properties: {
          current_password: { type: 'string', minLength: 1, maxLength: 128 },
          new_password: { type: 'string', minLength: 8, maxLength: 128 }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { current_password: string; new_password: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number; email: string };
      const { current_password, new_password } = request.body;

      const result = await fastify.authService.updatePassword(
        payload.userId,
        current_password,
        new_password
      );

      if (!result.success) {
        logger.httpEvent('POST', '/auth/change-password', 400, Date.now() - startTime, payload.userId);
        return reply.status(400).send({
          success: false,
          error: result.error
        });
      }

      logger.authEvent('password_changed', payload.userId, payload.email);
      logger.httpEvent('POST', '/auth/change-password', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        message: 'Password updated successfully'
      });
    } catch (error) {
      logger.error('Change password error:', error);
      logger.httpEvent('POST', '/auth/change-password', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to change password'
      });
    }
  });

  // Search users endpoint
  fastify.get('/search-users', {
    preHandler: async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    },
    schema: {
      querystring: {
        type: 'object',
        required: ['q'],
        properties: {
          q: { type: 'string', minLength: 2, maxLength: 30 }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Querystring: { q: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number; email: string };
      const { q } = request.query;

      const result = await fastify.authService.searchUsers(q, payload.userId);

      logger.httpEvent('GET', '/auth/search-users', 200, Date.now() - startTime, payload.userId);

      return reply.send(result);
    } catch (error) {
      logger.error('Search users error:', error);
      logger.httpEvent('GET', '/auth/search-users', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to search users'
      });
    }
  });

  // Send friend request endpoint
  fastify.post('/friend-request', {
    preHandler: async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    },
    schema: {
      body: {
        type: 'object',
        required: ['displayName'],
        properties: {
          displayName: { type: 'string', minLength: 3, maxLength: 30 }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { displayName: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number; email: string };
      const { displayName } = request.body;

      const result = await fastify.authService.sendFriendRequest(payload.userId, displayName);

      if (!result.success) {
        logger.httpEvent('POST', '/auth/friend-request', 400, Date.now() - startTime, payload.userId);
        return reply.status(400).send(result);
      }

      logger.httpEvent('POST', '/auth/friend-request', 200, Date.now() - startTime, payload.userId);

      return reply.send(result);
    } catch (error) {
      logger.error('Send friend request error:', error);
      logger.httpEvent('POST', '/auth/friend-request', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to send friend request'
      });
    }
  });

  // Get pending friend requests endpoint
  fastify.get('/pending-requests', {
    preHandler: async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number; email: string };

      const result = await fastify.authService.getPendingRequests(payload.userId);

      logger.httpEvent('GET', '/auth/pending-requests', 200, Date.now() - startTime, payload.userId);

      return reply.send(result);
    } catch (error) {
      logger.error('Get pending requests error:', error);
      logger.httpEvent('GET', '/auth/pending-requests', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get pending requests'
      });
    }
  });

  // Respond to friend request endpoint
  fastify.post('/respond-friend-request', {
    preHandler: async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    },
    schema: {
      body: {
        type: 'object',
        required: ['requesterId', 'accept'],
        properties: {
          requesterId: { type: 'number' },
          accept: { type: 'boolean' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { requesterId: number; accept: boolean }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number; email: string };
      const { requesterId, accept } = request.body;

      const result = await fastify.authService.respondToFriendRequest(
        payload.userId,
        requesterId,
        accept
      );

      if (!result.success) {
        logger.httpEvent('POST', '/auth/respond-friend-request', 400, Date.now() - startTime, payload.userId);
        return reply.status(400).send(result);
      }

      logger.httpEvent('POST', '/auth/respond-friend-request', 200, Date.now() - startTime, payload.userId);

      return reply.send(result);
    } catch (error) {
      logger.error('Respond to friend request error:', error);
      logger.httpEvent('POST', '/auth/respond-friend-request', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to respond to friend request'
      });
    }
  });

  // Tournament endpoints
  fastify.post('/tournament/create', {
    schema: {
      body: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', minLength: 3, maxLength: 100 },
          maxParticipants: { type: 'number', minimum: 2, maximum: 64, default: 16 }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { name: string; maxParticipants?: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { name, maxParticipants = 16 } = request.body;

      // Require authentication to create tournament
      await request.jwtVerify();
      const payload = request.user as { userId: number };
      const userId = payload.userId;

      if (!userId) {
        logger.httpEvent('POST', '/auth/tournament/create', 401, Date.now() - startTime);
        return reply.status(401).send({
          success: false,
          error: 'Authentication required to create tournament'
        });
      }

      const result = await fastify.authService.createTournament(name, maxParticipants, userId);

      logger.httpEvent('POST', '/auth/tournament/create', 200, Date.now() - startTime, userId);

      return reply.send(result);
    } catch (error) {
      if ((error as any).statusCode === 401) {
        logger.httpEvent('POST', '/auth/tournament/create', 401, Date.now() - startTime);
        return reply.status(401).send({
          success: false,
          error: 'Authentication required to create tournament'
        });
      }

      logger.error('Create tournament error:', error);
      logger.httpEvent('POST', '/auth/tournament/create', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to create tournament'
      });
    }
  });

  fastify.get('/tournament/current', async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const result = await fastify.authService.getCurrentTournament();

      logger.httpEvent('GET', '/auth/tournament/current', 200, Date.now() - startTime);

      return reply.send(result);
    } catch (error) {
      logger.error('Get current tournament error:', error);
      logger.httpEvent('GET', '/auth/tournament/current', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get tournament'
      });
    }
  });

  fastify.get('/tournament/all', async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { limit = 20, offset = 0 } = request.query as { limit?: number; offset?: number };
      const result = await fastify.authService.getAllTournaments(Number(limit), Number(offset));

      logger.httpEvent('GET', '/auth/tournament/all', 200, Date.now() - startTime);

      return reply.send(result);
    } catch (error) {
      logger.error('Get all tournaments error:', error);
      logger.httpEvent('GET', '/auth/tournament/all', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get tournaments'
      });
    }
  });

  fastify.post('/tournament/join', async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      // Require authentication - use display_name as alias
      await request.jwtVerify();
      const payload = request.user as { userId: number };
      const userId = payload.userId;

      if (!userId) {
        logger.httpEvent('POST', '/auth/tournament/join', 401, Date.now() - startTime);
        return reply.status(401).send({
          success: false,
          error: 'Authentication required to join tournament'
        });
      }

      const result = await fastify.authService.joinTournament(userId);

      if (!result.success) {
        logger.httpEvent('POST', '/auth/tournament/join', 400, Date.now() - startTime, userId);
        return reply.status(400).send(result);
      }

      logger.httpEvent('POST', '/auth/tournament/join', 200, Date.now() - startTime, userId);

      return reply.send(result);
    } catch (error) {
      if ((error as any).statusCode === 401) {
        logger.httpEvent('POST', '/auth/tournament/join', 401, Date.now() - startTime);
        return reply.status(401).send({
          success: false,
          error: 'Authentication required to join tournament'
        });
      }

      logger.error('Join tournament error:', error);
      logger.httpEvent('POST', '/auth/tournament/join', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to join tournament'
      });
    }
  });

  fastify.post('/tournament/:id/start', {
    schema: {
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Params: { id: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { id } = request.params;

      const result = await fastify.authService.startTournament(id);

      if (!result.success) {
        logger.httpEvent('POST', `/auth/tournament/${id}/start`, 400, Date.now() - startTime);
        return reply.status(400).send(result);
      }

      logger.httpEvent('POST', `/auth/tournament/${id}/start`, 200, Date.now() - startTime);

      return reply.send(result);
    } catch (error) {
      logger.error('Start tournament error:', error);
      logger.httpEvent('POST', `/auth/tournament/${request.params.id}/start`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to start tournament'
      });
    }
  });

  fastify.get('/tournament/:id/next-match', {
    schema: {
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Params: { id: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { id } = request.params;

      const result = await fastify.authService.getNextMatch(id);

      logger.httpEvent('GET', `/auth/tournament/${id}/next-match`, 200, Date.now() - startTime);

      return reply.send(result);
    } catch (error) {
      logger.error('Get next match error:', error);
      logger.httpEvent('GET', `/auth/tournament/${request.params.id}/next-match`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get next match'
      });
    }
  });

  fastify.post('/match/:id/result', {
    schema: {
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'number' }
        }
      },
      body: {
        type: 'object',
        required: ['winnerAlias', 'player1Score', 'player2Score'],
        properties: {
          winnerId: { type: 'number' },
          winnerAlias: { type: 'string' },
          player1Score: { type: 'number', minimum: 0 },
          player2Score: { type: 'number', minimum: 0 }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Params: { id: number };
    Body: { winnerId?: number; winnerAlias: string; player1Score: number; player2Score: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { id } = request.params;
      const { winnerId, winnerAlias, player1Score, player2Score } = request.body;

      const result = await fastify.authService.recordMatchResult(
        id,
        winnerId || null,
        winnerAlias,
        player1Score,
        player2Score
      );

      if (!result.success) {
        logger.httpEvent('POST', `/auth/match/${id}/result`, 400, Date.now() - startTime);
        return reply.status(400).send(result);
      }

      logger.httpEvent('POST', `/auth/match/${id}/result`, 200, Date.now() - startTime);

      return reply.send(result);
    } catch (error) {
      logger.error('Record match result error:', error);
      logger.httpEvent('POST', `/auth/match/${request.params.id}/result`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to record match result'
      });
    }
  });

  fastify.post('/tournament/:id/leave', {
    schema: {
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Params: { id: number };
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { id } = request.params;

      // Require authentication
      await request.jwtVerify();
      const payload = request.user as { userId: number };
      const userId = payload.userId;

      if (!userId) {
        logger.httpEvent('POST', `/auth/tournament/${id}/leave`, 401, Date.now() - startTime);
        return reply.status(401).send({
          success: false,
          error: 'Authentication required'
        });
      }

      const result = await fastify.authService.leaveTournament(id, userId);

      if (!result.success) {
        logger.httpEvent('POST', `/auth/tournament/${id}/leave`, 400, Date.now() - startTime, userId);
        return reply.status(400).send(result);
      }

      logger.httpEvent('POST', `/auth/tournament/${id}/leave`, 200, Date.now() - startTime, userId);

      return reply.send(result);
    } catch (error) {
      if ((error as any).statusCode === 401) {
        logger.httpEvent('POST', `/auth/tournament/${request.params.id}/leave`, 401, Date.now() - startTime);
        return reply.status(401).send({
          success: false,
          error: 'Authentication required'
        });
      }

      logger.error('Leave tournament error:', error);
      logger.httpEvent('POST', `/auth/tournament/${request.params.id}/leave`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to leave tournament'
      });
    }
  });

  // Delete tournament (user can delete own if open, admin can delete any)
  fastify.delete('/tournament/:id', {
    schema: {
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Params: { id: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { id } = request.params;

      // Require authentication for delete
      await request.jwtVerify();
      const payload = request.user as { userId: number };
      const userId = payload.userId;

      if (!userId) {
        logger.httpEvent('DELETE', `/auth/tournament/${id}`, 401, Date.now() - startTime);
        return reply.status(401).send({
          success: false,
          error: 'Authentication required'
        });
      }

      const result = await fastify.authService.deleteTournament(id, userId, false);

      if (!result.success) {
        logger.httpEvent('DELETE', `/auth/tournament/${id}`, 400, Date.now() - startTime, userId);
        return reply.status(400).send(result);
      }

      logger.httpEvent('DELETE', `/auth/tournament/${id}`, 200, Date.now() - startTime, userId);

      return reply.send(result);
    } catch (error) {
      if ((error as any).statusCode === 401) {
        logger.httpEvent('DELETE', `/auth/tournament/${request.params.id}`, 401, Date.now() - startTime);
        return reply.status(401).send({
          success: false,
          error: 'Authentication required'
        });
      }

      logger.error('Delete tournament error:', error);
      logger.httpEvent('DELETE', `/auth/tournament/${request.params.id}`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to delete tournament'
      });
    }
  });

  // Admin delete tournament (can delete any status)
  fastify.delete('/admin/tournament/:id', {
    schema: {
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Params: { id: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { id } = request.params;

      const result = await fastify.authService.deleteTournament(id, undefined, true);

      if (!result.success) {
        logger.httpEvent('DELETE', `/auth/admin/tournament/${id}`, 400, Date.now() - startTime);
        return reply.status(400).send(result);
      }

      logger.httpEvent('DELETE', `/auth/admin/tournament/${id}`, 200, Date.now() - startTime);

      return reply.send(result);
    } catch (error) {
      logger.error('Admin delete tournament error:', error);
      logger.httpEvent('DELETE', `/auth/admin/tournament/${request.params.id}`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to delete tournament'
      });
    }
  });
}
