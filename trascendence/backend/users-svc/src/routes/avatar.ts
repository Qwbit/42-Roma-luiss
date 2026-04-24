/**
 * Avatar Routes - File upload and avatar management
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { AvatarService } from '../services/avatar.js';
import { UserService } from '../services/user.js';
import { Logger } from '../utils/logger.js';
import { createReadStream, existsSync } from 'fs';
import { join } from 'path';

const logger = new Logger('AvatarRoutes');

declare module 'fastify' {
  interface FastifyInstance {
    avatarService: AvatarService;
    userService: UserService;
  }
}

export async function avatarRoutes(fastify: FastifyInstance) {
  // Upload avatar
  fastify.post('/upload', async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };

      // Get uploaded file
      const data = await request.file();

      if (!data) {
        logger.httpEvent('POST', '/avatar/upload', 400, Date.now() - startTime, payload.userId);
        return reply.status(400).send({
          success: false,
          error: 'No file uploaded'
        });
      }

      // Validate file
      const validation = fastify.avatarService.validateFile(data);
      if (!validation.isValid) {
        logger.httpEvent('POST', '/avatar/upload', 400, Date.now() - startTime, payload.userId);
        return reply.status(400).send({
          success: false,
          error: validation.error
        });
      }

      // Upload avatar
      const result = await fastify.avatarService.uploadAvatar(payload.userId, data);

      if (!result.success) {
        logger.httpEvent('POST', '/avatar/upload', 400, Date.now() - startTime, payload.userId);
        return reply.status(400).send(result);
      }

      // Update user profile with new avatar URL
      await fastify.userService.updateProfile(payload.userId, {
        avatar_url: result.url
      });

      logger.httpEvent('POST', '/avatar/upload', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        avatar_url: result.url,
        message: 'Avatar uploaded successfully'
      });
    } catch (error) {
      logger.error('Avatar upload error:', error);
      logger.httpEvent('POST', '/avatar/upload', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to upload avatar'
      });
    }
  });

  // Remove avatar
  fastify.delete('/', async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };

      // Get current user profile
      const profile = await fastify.userService.getProfile(payload.userId);
      if (!profile || !profile.avatar_url) {
        logger.httpEvent('DELETE', '/avatar', 404, Date.now() - startTime, payload.userId);
        return reply.status(404).send({
          success: false,
          error: 'No avatar to remove'
        });
      }

      // Remove avatar file
      const removed = await fastify.avatarService.removeAvatar(payload.userId, profile.avatar_url);

      if (removed) {
        // Update user profile to remove avatar URL
        await fastify.userService.updateProfile(payload.userId, {
          avatar_url: undefined
        });
      }

      logger.httpEvent('DELETE', '/avatar', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        message: 'Avatar removed successfully'
      });
    } catch (error) {
      logger.error('Avatar removal error:', error);
      logger.httpEvent('DELETE', '/avatar', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to remove avatar'
      });
    }
  });

  // Serve avatar files
  fastify.get('/:filename', {
    schema: {
      params: {
        type: 'object',
        required: ['filename'],
        properties: {
          filename: { type: 'string' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Params: { filename: string }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const { filename } = request.params;

      // Validate filename to prevent directory traversal
      if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
        logger.httpEvent('GET', `/avatar/${filename}`, 400, Date.now() - startTime);
        return reply.status(400).send({
          success: false,
          error: 'Invalid filename'
        });
      }

      const filepath = join(fastify.avatarService.getUploadPath(), filename);
      const fileInfo = await fastify.avatarService.getFileInfo(filepath);

      if (!fileInfo.exists) {
        logger.httpEvent('GET', `/avatar/${filename}`, 404, Date.now() - startTime);
        return reply.status(404).send({
          success: false,
          error: 'Avatar not found'
        });
      }

      // Set appropriate headers
      reply.header('Content-Type', fileInfo.mimeType || 'application/octet-stream');
      reply.header('Cache-Control', 'public, max-age=86400'); // Cache for 1 day

      if (fileInfo.size) {
        reply.header('Content-Length', fileInfo.size);
      }

      // Stream the file
      const stream = createReadStream(filepath);

      logger.httpEvent('GET', `/avatar/${filename}`, 200, Date.now() - startTime);

      return reply.send(stream);
    } catch (error) {
      logger.error('Serve avatar error:', error);
      logger.httpEvent('GET', `/avatar/${request.params.filename}`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to serve avatar'
      });
    }
  });

  // Get avatar info
  fastify.get('/info/:userId', {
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
      const { userId } = request.params;
      const profile = await fastify.userService.getProfile(userId);

      if (!profile) {
        logger.httpEvent('GET', `/avatar/info/${userId}`, 404, Date.now() - startTime);
        return reply.status(404).send({
          success: false,
          error: 'User not found'
        });
      }

      logger.httpEvent('GET', `/avatar/info/${userId}`, 200, Date.now() - startTime);

      return reply.send({
        success: true,
        avatar_url: profile.avatar_url,
        has_avatar: !!profile.avatar_url
      });
    } catch (error) {
      logger.error('Get avatar info error:', error);
      logger.httpEvent('GET', `/avatar/info/${request.params.userId}`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get avatar info'
      });
    }
  });

  // Get upload constraints
  fastify.get('/constraints', async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const constraints = {
        max_size: fastify.avatarService.getMaxSize(),
        allowed_types: fastify.avatarService.getAllowedTypes(),
        max_size_mb: Math.round(fastify.avatarService.getMaxSize() / (1024 * 1024))
      };

      logger.httpEvent('GET', '/avatar/constraints', 200, Date.now() - startTime);

      return reply.send({
        success: true,
        constraints
      });
    } catch (error) {
      logger.error('Get avatar constraints error:', error);
      logger.httpEvent('GET', '/avatar/constraints', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get constraints'
      });
    }
  });
}
