/**
 * Friend Service - Friend management and social features
 */

import { DatabaseService, Friend, User } from './database.js';
import { Logger } from '../utils/logger.js';

export interface FriendWithUser extends Friend {
  friend: User;
}

export interface FriendRequest extends Friend {
  requester: User;
}

export class FriendService {
  private db: DatabaseService;
  private logger: Logger;

  constructor(database: DatabaseService) {
    this.db = database;
    this.logger = new Logger('FriendService');
  }

  async getFriends(userId: number): Promise<FriendWithUser[]> {
    try {
      const friends = await this.db.getFriends(userId);
      this.logger.debug(`Retrieved ${friends.length} friends for user ${userId}`);
      return friends;
    } catch (error) {
      this.logger.error('Get friends error:', error);
      return [];
    }
  }

  async getFriendRequests(userId: number): Promise<FriendRequest[]> {
    try {
      const requests = await this.db.getFriendRequests(userId);
      this.logger.debug(`Retrieved ${requests.length} friend requests for user ${userId}`);
      return requests;
    } catch (error) {
      this.logger.error('Get friend requests error:', error);
      return [];
    }
  }

  async sendFriendRequest(userId: number, friendId: number): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Validate that users are not the same
      if (userId === friendId) {
        return {
          success: false,
          error: 'Cannot send friend request to yourself'
        };
      }

      // Check if target user exists
      const targetUser = await this.db.getUserById(friendId);
      if (!targetUser) {
        return {
          success: false,
          error: 'User not found'
        };
      }

      // Check if they are already friends
      const existingFriends = await this.db.getFriends(userId);
      const isAlreadyFriend = existingFriends.some(friendship => friendship.friend.id === friendId);

      if (isAlreadyFriend) {
        return {
          success: false,
          error: 'You are already friends with this user'
        };
      }

      // Check for existing pending request
      const existingRequest = await this.db.query(
        'SELECT * FROM friends WHERE user_id = $1 AND friend_id = $2 AND status = $3',
        [userId, friendId, 'pending']
      );

      if (existingRequest.rows.length > 0) {
        return {
          success: false,
          error: 'Friend request already sent'
        };
      }

      // Check for reverse pending request
      const reverseRequest = await this.db.query(
        'SELECT * FROM friends WHERE user_id = $1 AND friend_id = $2 AND status = $3',
        [friendId, userId, 'pending']
      );

      if (reverseRequest.rows.length > 0) {
        return {
          success: false,
          error: 'This user has already sent you a friend request'
        };
      }

      // Send friend request
      const request = await this.db.sendFriendRequest(userId, friendId);

      if (!request) {
        return {
          success: false,
          error: 'Failed to send friend request'
        };
      }

      this.logger.info(`Friend request sent from user ${userId} to user ${friendId}`);

      return { success: true };
    } catch (error) {
      this.logger.error('Send friend request error:', error);
      return {
        success: false,
        error: 'Failed to send friend request'
      };
    }
  }

  async acceptFriendRequest(userId: number, requesterId: number): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Validate that users are not the same
      if (userId === requesterId) {
        return {
          success: false,
          error: 'Invalid friend request'
        };
      }

      // Check if request exists
      const existingRequest = await this.db.query(
        'SELECT * FROM friends WHERE user_id = $1 AND friend_id = $2 AND status = $3',
        [requesterId, userId, 'pending']
      );

      if (existingRequest.rows.length === 0) {
        return {
          success: false,
          error: 'Friend request not found'
        };
      }

      // Accept the request
      const success = await this.db.acceptFriendRequest(userId, requesterId);

      if (!success) {
        return {
          success: false,
          error: 'Failed to accept friend request'
        };
      }

      this.logger.info(`Friend request accepted: user ${userId} accepted request from user ${requesterId}`);

      return { success: true };
    } catch (error) {
      this.logger.error('Accept friend request error:', error);
      return {
        success: false,
        error: 'Failed to accept friend request'
      };
    }
  }

  async rejectFriendRequest(userId: number, requesterId: number): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Delete the pending request
      const result = await this.db.query(
        'DELETE FROM friends WHERE user_id = $1 AND friend_id = $2 AND status = $3',
        [requesterId, userId, 'pending']
      );

      if (result.rowCount === 0) {
        return {
          success: false,
          error: 'Friend request not found'
        };
      }

      this.logger.info(`Friend request rejected: user ${userId} rejected request from user ${requesterId}`);

      return { success: true };
    } catch (error) {
      this.logger.error('Reject friend request error:', error);
      return {
        success: false,
        error: 'Failed to reject friend request'
      };
    }
  }

  async removeFriend(userId: number, friendId: number): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Check if they are friends
      const friends = await this.db.getFriends(userId);
      const isFriend = friends.some(friendship => friendship.friend.id === friendId);

      if (!isFriend) {
        return {
          success: false,
          error: 'You are not friends with this user'
        };
      }

      // Remove friendship
      const success = await this.db.removeFriend(userId, friendId);

      if (!success) {
        return {
          success: false,
          error: 'Failed to remove friend'
        };
      }

      this.logger.info(`Friendship removed: user ${userId} removed friend ${friendId}`);

      return { success: true };
    } catch (error) {
      this.logger.error('Remove friend error:', error);
      return {
        success: false,
        error: 'Failed to remove friend'
      };
    }
  }

  async blockUser(userId: number, targetUserId: number): Promise<{ success: boolean; error?: string }> {
    try {
      // Implementation would depend on your blocking system
      // For now, return a placeholder
      return { success: true };
    } catch (error) {
      this.logger.error('Block user error:', error);
      return { success: false, error: 'Failed to block user' };
    }
  }

  async unblockUser(userId: number, targetUserId: number): Promise<{ success: boolean; error?: string }> {
    try {
      // Implementation would depend on your blocking system
      return { success: true };
    } catch (error) {
      this.logger.error('Unblock user error:', error);
      return { success: false, error: 'Failed to unblock user' };
    }
  }

  async getBlockedUsers(userId: number): Promise<User[]> {
    try {
      // Implementation would depend on your blocking system
      return [];
    } catch (error) {
      this.logger.error('Get blocked users error:', error);
      return [];
    }
  }

  async getFriendshipStatus(userId: number, targetUserId: number): Promise<string> {
    try {
      const friends = await this.db.getFriends(userId);
      const isFriend = friends.some(f => f.friend.id === targetUserId);

      if (isFriend) {
        return 'friends';
      }

      const requests = await this.db.getFriendRequests(userId);
      const hasPendingRequest = requests.some(r => r.requester.id === targetUserId);

      if (hasPendingRequest) {
        return 'pending';
      }

      return 'none';
    } catch (error) {
      this.logger.error('Get friendship status error:', error);
      return 'none';
    }
  }

  async getOnlineFriends(userId: number): Promise<User[]> {
    try {
      const friends = await this.db.getFriends(userId);
      return friends.filter(f => f.friend.is_online).map(f => f.friend);
    } catch (error) {
      this.logger.error('Get online friends error:', error);
      return [];
    }
  }

  async getFriendsCount(userId: number): Promise<number> {
    try {
      const friends = await this.db.getFriends(userId);
      return friends.length;
    } catch (error) {
      this.logger.error('Get friends count error:', error);
      return 0;
    }
  }
}
