/**
 * Friend Routes - Social features and friend management
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { FriendService } from '../services/friend.js';
import { Logger } from '../utils/logger.js';

const logger = new Logger('FriendRoutes');

declare module 'fastify' {
  interface FastifyInstance {
    friendService: FriendService;
  }
}

export async function friendRoutes(fastify: FastifyInstance) {
  // Authentication preHandler
  const authenticate = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.send(err);
    }
  };

  // Get friends list
  fastify.get('/', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const friends = await fastify.friendService.getFriends(payload.userId);

      logger.httpEvent('GET', '/friends', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        friends,
        count: friends.length
      });
    } catch (error) {
      logger.error('Get friends error:', error);
      logger.httpEvent('GET', '/friends', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get friends'
      });
    }
  });

  // Get friend requests
  fastify.get('/requests', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const requests = await fastify.friendService.getFriendRequests(payload.userId);

      logger.httpEvent('GET', '/friends/requests', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        requests,
        count: requests.length
      });
    } catch (error) {
      logger.error('Get friend requests error:', error);
      logger.httpEvent('GET', '/friends/requests', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get friend requests'
      });
    }
  });

  // Send friend request
  fastify.post('/request', {
    preHandler: [authenticate],
    schema: {
      body: {
        type: 'object',
        required: ['friend_id'],
        properties: {
          friend_id: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { friend_id: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const { friend_id } = request.body;

      const result = await fastify.friendService.sendFriendRequest(payload.userId, friend_id);

      const statusCode = result.success ? 200 : 400;
      logger.httpEvent('POST', '/friends/request', statusCode, Date.now() - startTime, payload.userId);

      return reply.status(statusCode).send(result);
    } catch (error) {
      logger.error('Send friend request error:', error);
      logger.httpEvent('POST', '/friends/request', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to send friend request'
      });
    }
  });

  // Accept friend request
  fastify.post('/accept', {
    preHandler: [authenticate],
    schema: {
      body: {
        type: 'object',
        required: ['requester_id'],
        properties: {
          requester_id: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { requester_id: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const { requester_id } = request.body;

      const result = await fastify.friendService.acceptFriendRequest(payload.userId, requester_id);

      const statusCode = result.success ? 200 : 400;
      logger.httpEvent('POST', '/friends/accept', statusCode, Date.now() - startTime, payload.userId);

      return reply.status(statusCode).send(result);
    } catch (error) {
      logger.error('Accept friend request error:', error);
      logger.httpEvent('POST', '/friends/accept', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to accept friend request'
      });
    }
  });

  // Reject friend request
  fastify.post('/reject', {
    preHandler: [authenticate],
    schema: {
      body: {
        type: 'object',
        required: ['requester_id'],
        properties: {
          requester_id: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { requester_id: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const { requester_id } = request.body;

      const result = await fastify.friendService.rejectFriendRequest(payload.userId, requester_id);

      const statusCode = result.success ? 200 : 400;
      logger.httpEvent('POST', '/friends/reject', statusCode, Date.now() - startTime, payload.userId);

      return reply.status(statusCode).send(result);
    } catch (error) {
      logger.error('Reject friend request error:', error);
      logger.httpEvent('POST', '/friends/reject', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to reject friend request'
      });
    }
  });

  // Remove friend
  fastify.delete('/:friendId', {
    preHandler: [authenticate],
    schema: {
      params: {
        type: 'object',
        required: ['friendId'],
        properties: {
          friendId: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Params: { friendId: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const { friendId } = request.params;

      const result = await fastify.friendService.removeFriend(payload.userId, friendId);

      const statusCode = result.success ? 200 : 400;
      logger.httpEvent('DELETE', `/friends/${friendId}`, statusCode, Date.now() - startTime, payload.userId);

      return reply.status(statusCode).send(result);
    } catch (error) {
      logger.error('Remove friend error:', error);
      logger.httpEvent('DELETE', `/friends/${request.params.friendId}`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to remove friend'
      });
    }
  });

  // Block user
  fastify.post('/block', {
    preHandler: [authenticate],
    schema: {
      body: {
        type: 'object',
        required: ['user_id'],
        properties: {
          user_id: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { user_id: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const { user_id } = request.body;

      const result = await fastify.friendService.blockUser(payload.userId, user_id);

      const statusCode = result.success ? 200 : 400;
      logger.httpEvent('POST', '/friends/block', statusCode, Date.now() - startTime, payload.userId);

      return reply.status(statusCode).send(result);
    } catch (error) {
      logger.error('Block user error:', error);
      logger.httpEvent('POST', '/friends/block', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to block user'
      });
    }
  });

  // Unblock user
  fastify.post('/unblock', {
    preHandler: [authenticate],
    schema: {
      body: {
        type: 'object',
        required: ['user_id'],
        properties: {
          user_id: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Body: { user_id: number }
  }>, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const { user_id } = request.body;

      const result = await fastify.friendService.unblockUser(payload.userId, user_id);

      const statusCode = result.success ? 200 : 400;
      logger.httpEvent('POST', '/friends/unblock', statusCode, Date.now() - startTime, payload.userId);

      return reply.status(statusCode).send(result);
    } catch (error) {
      logger.error('Unblock user error:', error);
      logger.httpEvent('POST', '/friends/unblock', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to unblock user'
      });
    }
  });

  // Get blocked users
  fastify.get('/blocked', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const blockedUsers = await fastify.friendService.getBlockedUsers(payload.userId);

      logger.httpEvent('GET', '/friends/blocked', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        blocked_users: blockedUsers,
        count: blockedUsers.length
      });
    } catch (error) {
      logger.error('Get blocked users error:', error);
      logger.httpEvent('GET', '/friends/blocked', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get blocked users'
      });
    }
  });

  // Get friendship status with specific user
  fastify.get('/status/:userId', {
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

      const status = await fastify.friendService.getFriendshipStatus(payload.userId, userId);

      logger.httpEvent('GET', `/friends/status/${userId}`, 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        ...status
      });
    } catch (error) {
      logger.error('Get friendship status error:', error);
      logger.httpEvent('GET', `/friends/status/${request.params.userId}`, 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get friendship status'
      });
    }
  });

  // Get online friends
  fastify.get('/online', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const onlineFriends = await fastify.friendService.getOnlineFriends(payload.userId);

      logger.httpEvent('GET', '/friends/online', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        friends: onlineFriends,
        count: onlineFriends.length
      });
    } catch (error) {
      logger.error('Get online friends error:', error);
      logger.httpEvent('GET', '/friends/online', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get online friends'
      });
    }
  });

  // Get friends count
  fastify.get('/count', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();

    try {
      const payload = request.user as { userId: number };
      const count = await fastify.friendService.getFriendsCount(payload.userId);

      logger.httpEvent('GET', '/friends/count', 200, Date.now() - startTime, payload.userId);

      return reply.send({
        success: true,
        count
      });
    } catch (error) {
      logger.error('Get friends count error:', error);
      logger.httpEvent('GET', '/friends/count', 500, Date.now() - startTime);

      return reply.status(500).send({
        success: false,
        error: 'Failed to get friends count'
      });
    }
  });
}
