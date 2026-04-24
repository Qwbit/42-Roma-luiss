/**
 * Users Routes
 * Handles user profiles, friends, stats, and avatars
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { DatabaseService, UpdateProfileData } from '../services/database.js';
import { AvatarService } from '../services/avatar.js';
import { Logger } from '../utils/logger.js';
import { elkLogger } from '../utils/elk-logger.js';
import { validateProfileUpdate, validateFriendRequest, validatePagination } from '../utils/validation.js';

const logger = new Logger('UsersRoutes');

export async function usersRoutes(fastify: FastifyInstance) {
  const db = fastify.db as DatabaseService;
  const avatar = fastify.avatar as AvatarService;

  // Authentication preHandler
  const authenticate = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.send(err);
    }
  };

  // Get user profile
  fastify.get('/profile', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user;

      const userProfile = await db.getUserById(user.userId);
      if (!userProfile) {
        return reply.code(404).send({
          success: false,
          error: 'User not found'
        });
      }

      const stats = await db.getUserStats(user.userId);

      // Set user as online when they access their profile
      await db.setUserOnlineStatus(user.userId, true);

      return reply.send({
        success: true,
        user: {
          id: userProfile.id,
          email: userProfile.email,
          displayName: userProfile.display_name,
          avatarUrl: userProfile.avatar_url || avatar.getDefaultAvatarUrl(),
          isOnline: true, // User is online if they're accessing their profile
          lastSeen: userProfile.last_seen,
          createdAt: userProfile.created_at,
          role: userProfile.role || 'user',
          stats: stats || {
            totalMatches: 0,
            wins: 0,
            losses: 0,
            draws: 0,
            tournamentsPlayed: 0,
            tournamentsWon: 0,
            winRate: 0
          }
        }
      });

    } catch (error) {
      logger.error('Get profile failed:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to get user profile'
      });
    }
  });

  // Avatar upload
  fastify.post('/avatar', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user;
      const data = await request.file();

      if (!data) {
        return reply.code(400).send({
          success: false,
          error: 'No file uploaded'
        });
      }

      // Upload avatar using avatar service
      const uploadResult = await avatar.uploadAvatar(user.userId, data);

      if (!uploadResult.success) {
        return reply.code(400).send({
          success: false,
          error: uploadResult.error
        });
      }

      // Update user profile with new avatar URL
      const updatedUser = await db.updateUserProfile(user.userId, {
        avatar_url: uploadResult.url
      });

      if (!updatedUser) {
        return reply.code(404).send({
          success: false,
          error: 'User not found'
        });
      }

      logger.info(`Avatar uploaded for user: ${updatedUser.email}`);
      await elkLogger.logInfo(
        `Avatar uploaded for user ${updatedUser.email}`,
        'avatar',
        updatedUser.id
      );

      return reply.send({
        success: true,
        avatarUrl: uploadResult.url,
        user: {
          id: updatedUser.id,
          displayName: updatedUser.display_name,
          avatarUrl: updatedUser.avatar_url
        }
      });

    } catch (error) {
      logger.error('Avatar upload failed:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to upload avatar'
      });
    }
  });

  // Update user profile
  fastify.put('/profile', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user;

      logger.info(`Profile update request for user ${user.userId}`, { body: request.body });

      const validation = validateProfileUpdate(request.body);

      if (!validation.isValid) {
        logger.warn(`Profile update validation failed for user ${user.userId}`, { errors: validation.errors });
        return reply.code(400).send({
          success: false,
          error: 'Validation failed',
          details: validation.errors
        });
      }

      const body = validation.sanitized || {};
      logger.info(`Sanitized profile data for user ${user.userId}`, { sanitized: body });

      // Check if display name is already taken
      if (body.display_name) {
        const existingUser = await db.checkDisplayNameExists(body.display_name, user.userId);
        if (existingUser) {
          return reply.code(409).send({
            success: false,
            error: 'Display name already taken'
          });
        }
      }

      // Check if email is already taken (if email update is provided)
      if (body.email) {
        const existingUser = await db.checkEmailExists(body.email, user.userId);
        if (existingUser) {
          return reply.code(409).send({
            success: false,
            error: 'Email already taken'
          });
        }
      }

      const updateData: UpdateProfileData = {};
      if (body.display_name) updateData.display_name = body.display_name;
      if (body.email) updateData.email = body.email;
      if (body.avatar_url !== undefined) updateData.avatar_url = body.avatar_url || null;
      if (body.bio !== undefined) updateData.bio = body.bio;

      const updatedUser = await db.updateUserProfile(user.userId, updateData);
      if (!updatedUser) {
        return reply.code(404).send({
          success: false,
          error: 'User not found'
        });
      }

      logger.info(`User profile updated: ${updatedUser.email}`);
      await elkLogger.logInfo(
        `Profile updated for user ${updatedUser.email}`,
        'profile',
        updatedUser.id,
        { updatedFields: Object.keys(updateData) }
      );

      return reply.send({
        success: true,
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          displayName: updatedUser.display_name,
          avatarUrl: updatedUser.avatar_url || avatar.getDefaultAvatarUrl(),
          isOnline: updatedUser.is_online,
          lastSeen: updatedUser.last_seen,
          role: updatedUser.role || 'user',
          updatedAt: updatedUser.updated_at
        }
      });

    } catch (error) {
      logger.error('Update profile failed:', error);

      if (error instanceof Error && error.message.includes('validation')) {
        return reply.code(400).send({
          success: false,
          error: error.message
        });
      }

      return reply.code(500).send({
        success: false,
        error: 'Failed to update profile'
      });
    }
  });



  // Get friends list
  fastify.get('/friends', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user;

      const [friends, requests] = await Promise.all([
        db.getFriends(user.userId),
        db.getPendingFriendRequests(user.userId)
      ]);

      return reply.send({
        success: true,
        friends: friends.map(friend => ({
          id: friend.id,
          displayName: friend.display_name,
          avatarUrl: friend.avatar_url || avatar.getDefaultAvatarUrl(),
          isOnline: friend.is_online,
          lastSeen: friend.last_seen,
          friendshipCreatedAt: friend.friendship_created_at
        })),
        pendingRequests: {
          received: requests.received.map(req => ({
            id: req.id,
            from: {
              id: req.requester_id,
              displayName: req.requester_display_name,
              avatarUrl: req.requester_avatar_url || avatar.getDefaultAvatarUrl()
            },
            createdAt: req.created_at
          })),
          sent: requests.sent.map(req => ({
            id: req.id,
            to: {
              id: req.addressee_id,
              displayName: req.addressee_display_name,
              avatarUrl: req.addressee_avatar_url || avatar.getDefaultAvatarUrl()
            },
            createdAt: req.created_at
          }))
        }
      });

    } catch (error) {
      logger.error('Get friends failed:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to get friends list'
      });
    }
  });

  // Send friend request
  fastify.post('/friends', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user;

      logger.info(`Friend request body received:`, request.body);

      const validation = validateFriendRequest(request.body);

      if (!validation.isValid) {
        logger.warn(`Friend request validation failed:`, validation.errors);
        return reply.code(400).send({
          success: false,
          error: 'Validation failed',
          details: validation.errors
        });
      }

      const displayName = validation.sanitized?.displayName || request.body.displayName;

      logger.info(`Validated friend request - userId: ${user.userId}, targetDisplayName: ${displayName}`);

      await db.sendFriendRequest(user.userId, displayName);

      logger.info(`Friend request sent from ${user.userId} to ${displayName}`);

      return reply.send({
        success: true,
        message: 'Friend request sent successfully'
      });

    } catch (error) {
      logger.error('Send friend request failed:', error);

      if (error instanceof Error) {
        if (error.message.includes('User not found')) {
          return reply.code(404).send({
            success: false,
            error: 'User not found'
          });
        }

        if (error.message.includes('already exists') || error.message.includes('yourself')) {
          return reply.code(409).send({
            success: false,
            error: error.message
          });
        }
      }

      return reply.code(500).send({
        success: false,
        error: 'Failed to send friend request'
      });
    }
  });

  // Respond to friend request
  fastify.put('/friends/:requestId', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user;
      const { requestId } = request.params as { requestId: string };
      const { accept } = request.body as { accept: boolean };

      if (typeof accept !== 'boolean') {
        return reply.code(400).send({
          success: false,
          error: 'Accept parameter must be a boolean'
        });
      }

      const success = await db.respondToFriendRequest(
        parseInt(requestId, 10),
        user.userId,
        accept
      );

      if (!success) {
        return reply.code(404).send({
          success: false,
          error: 'Friend request not found or already processed'
        });
      }

      logger.info(`Friend request ${accept ? 'accepted' : 'declined'} by ${user.userId}`);

      return reply.send({
        success: true,
        message: `Friend request ${accept ? 'accepted' : 'declined'}`
      });

    } catch (error) {
      logger.error('Respond to friend request failed:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to respond to friend request'
      });
    }
  });

  // Set user online/offline status
  fastify.post('/status', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user;
      const { isOnline } = request.body as { isOnline: boolean };

      if (typeof isOnline !== 'boolean') {
        return reply.code(400).send({
          success: false,
          error: 'isOnline parameter must be a boolean'
        });
      }

      await db.setUserOnlineStatus(user.userId, isOnline);

      logger.info(`User ${user.userId} status set to ${isOnline ? 'online' : 'offline'}`);

      return reply.send({
        success: true,
        isOnline
      });

    } catch (error) {
      logger.error('Set user status failed:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to set user status'
      });
    }
  });

  // Remove friend
  fastify.delete('/friends/:friendId', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user;
      const { friendId } = request.params as { friendId: string };

      const success = await db.removeFriend(user.userId, parseInt(friendId, 10));

      if (!success) {
        return reply.code(404).send({
          success: false,
          error: 'Friendship not found'
        });
      }

      logger.info(`Friendship removed between ${user.userId} and ${friendId}`);

      return reply.send({
        success: true,
        message: 'Friend removed successfully'
      });

    } catch (error) {
      logger.error('Remove friend failed:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to remove friend'
      });
    }
  });

  // Get user statistics
  fastify.get('/stats', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user;

      const stats = await db.getUserStats(user.userId);

      if (!stats) {
        return reply.send({
          success: true,
          stats: {
            totalMatches: 0,
            wins: 0,
            losses: 0,
            draws: 0,
            winRate: 0,
            tournamentsPlayed: 0,
            tournamentsWon: 0,
            totalScore: 0,
            totalScoreAgainst: 0,
            longestWinStreak: 0,
            currentWinStreak: 0,
            averageMatchDuration: 0,
            lastMatchAt: null
          }
        });
      }

      const winRate = stats.total_matches > 0 ?
        Math.round((stats.wins / stats.total_matches) * 100) : 0;

      return reply.send({
        success: true,
        stats: {
          totalMatches: stats.total_matches,
          wins: stats.wins,
          losses: stats.losses,
          draws: stats.draws,
          winRate,
          tournamentsPlayed: stats.tournaments_played,
          tournamentsWon: stats.tournaments_won,
          totalScore: stats.total_score,
          totalScoreAgainst: stats.total_score_against,
          longestWinStreak: stats.longest_win_streak,
          currentWinStreak: stats.current_win_streak,
          averageMatchDuration: Math.round(stats.average_match_duration),
          lastMatchAt: stats.last_match_at
        }
      });

    } catch (error) {
      logger.error('Get stats failed:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to get user statistics'
      });
    }
  });

  // Get match history
  fastify.get('/match-history', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user;
      const query = validatePagination(request.query);

      logger.info(`Getting match history for user ${user.userId}, page: ${query.page}, limit: ${query.limit}`);

      const history = await db.getMatchHistory(user.userId, query.page, query.limit);

      logger.info(`Match history retrieved: ${history.matches.length} matches, total: ${history.total}`);

      return reply.send({
        success: true,
        matches: history.matches.map(match => ({
          id: match.id,
          opponent: {
            id: match.opponent_id,
            alias: match.opponent_alias,
            avatarUrl: match.opponent_avatar_url || avatar.getDefaultAvatarUrl()
          },
          score: {
            player: match.player_score,
            opponent: match.opponent_score
          },
          result: match.result,
          matchType: match.match_type,
          duration: match.duration_seconds,
          playedAt: match.played_at
        })),
        pagination: {
          page: history.page,
          limit: history.limit,
          total: history.total,
          totalPages: history.totalPages
        }
      });

    } catch (error) {
      logger.error('Get match history failed:', error);

      // Return empty matches instead of error to prevent UI breaking
      return reply.send({
        success: true,
        matches: [],
        pagination: {
          page: 1,
          limit: 5,
          total: 0,
          totalPages: 0
        }
      });
    }
  });

  // Search users
  fastify.get('/search', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user;
      const { q, limit } = request.query as { q?: string; limit?: string };

      if (!q || q.trim().length < 2) {
        return reply.code(400).send({
          success: false,
          error: 'Search query must be at least 2 characters long'
        });
      }

      const searchLimit = limit ? Math.min(parseInt(limit, 10), 50) : 10;
      const users = await db.searchUsers(q.trim(), user.userId, searchLimit);

      return reply.send({
        success: true,
        users: users.map(foundUser => ({
          id: foundUser.id,
          displayName: foundUser.display_name,
          avatarUrl: foundUser.avatar_url || avatar.getDefaultAvatarUrl(),
          isOnline: foundUser.is_online,
          lastSeen: foundUser.last_seen
        }))
      });

    } catch (error) {
      logger.error('Search users failed:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to search users'
      });
    }
  });



  // Get match history
  fastify.get('/matches', {
    preHandler: [authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user;
      const query = request.query as any;
      const page = parseInt(query.page || '1', 10);
      const limit = Math.min(parseInt(query.limit || '20', 10), 50);
      const offset = (page - 1) * limit;

      const matches = await db.getUserMatches(user.userId, limit, offset);
      const totalMatches = await db.getUserMatchCount(user.userId);

      return reply.send({
        success: true,
        matches: matches.map(match => ({
          id: match.id,
          result: match.result,
          opponent: {
            id: match.opponent_id,
            displayName: match.opponent_name,
            avatarUrl: match.opponent_avatar || avatar.getDefaultAvatarUrl()
          },
          score: {
            player: match.player_score,
            opponent: match.opponent_score
          },
          gameMode: match.game_mode,
          duration: match.duration_seconds,
          playedAt: match.played_at
        })),
        pagination: {
          page,
          limit,
          total: totalMatches,
          totalPages: Math.ceil(totalMatches / limit)
        }
      });

    } catch (error) {
      logger.error('Get match history failed:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to get match history'
      });
    }
  });

  // Save match result (called by game service)
  fastify.post('/matches', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const matchData = request.body as {
        userId: string;
        opponentId: string | null;
        opponentType: 'human' | 'ai' | 'local';
        opponentAlias?: string;
        userScore: number;
        opponentScore: number;
        result: 'win' | 'loss' | 'draw';
        duration: number;
        tournamentId?: number;
      };

      logger.info('Saving match result:', matchData);

      const result = await db.addMatchResult({
        user_id: parseInt(matchData.userId, 10),
        opponent_id: matchData.opponentId ? parseInt(matchData.opponentId, 10) : null,
        opponent_type: matchData.opponentType,
        opponent_alias: matchData.opponentAlias || null,
        user_score: matchData.userScore,
        opponent_score: matchData.opponentScore,
        result: matchData.result,
        duration: matchData.duration,
        tournament_id: matchData.tournamentId || null
      });

      logger.info(`Match result saved for user ${matchData.userId}`);

      return reply.send({
        success: true,
        data: result
      });

    } catch (error) {
      logger.error('Save match result failed:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to save match result'
      });
    }
  });
}
