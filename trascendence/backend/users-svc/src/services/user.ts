/**
 * User Service - Handles user profile operations
 */
import { DatabaseService } from './database.js';
import { Logger } from '../utils/logger.js';

const logger = new Logger('UserService');

export interface User {
  id: number;
  username: string;
  email: string;
  display_name: string;
  avatar_url?: string;
  created_at: Date;
  updated_at: Date;
  is_online: boolean;
  last_seen: Date;
}

export interface CreateUserData {
  username: string;
  email: string;
  display_name: string;
  password_hash?: string;
  oauth_provider?: string;
  oauth_id?: string;
}

export interface UpdateUserData {
  display_name?: string;
  avatar_url?: string;
  is_online?: boolean;
}

export class UserService {
  constructor(private db: DatabaseService) {}

  async createUser(userData: CreateUserData): Promise<User> {
    try {
      const query = `
        INSERT INTO users (username, email, display_name, password_hash, oauth_provider, oauth_id)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `;

      const values = [
        userData.username,
        userData.email,
        userData.display_name,
        userData.password_hash || null,
        userData.oauth_provider || null,
        userData.oauth_id || null
      ];

      const result = await this.db.query(query, values);
      logger.info(`User created: ${userData.username}`);
      return result.rows[0];
    } catch (error) {
      logger.error('Error creating user:', error);
      throw error;
    }
  }

  async getUserById(id: number): Promise<User | null> {
    try {
      const query = 'SELECT * FROM users WHERE id = $1';
      const result = await this.db.query(query, [id]);
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error getting user by ID:', error);
      throw error;
    }
  }

  async getUserByUsername(username: string): Promise<User | null> {
    try {
      const query = 'SELECT * FROM users WHERE username = $1';
      const result = await this.db.query(query, [username]);
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error getting user by username:', error);
      throw error;
    }
  }

  async getUserByEmail(email: string): Promise<User | null> {
    try {
      const query = 'SELECT * FROM users WHERE email = $1';
      const result = await this.db.query(query, [email]);
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error getting user by email:', error);
      throw error;
    }
  }

  async updateUser(id: number, userData: UpdateUserData): Promise<User | null> {
    try {
      const fields = [];
      const values = [];
      let paramCount = 1;

      if (userData.display_name !== undefined) {
        fields.push(`display_name = $${paramCount++}`);
        values.push(userData.display_name);
      }

      if (userData.avatar_url !== undefined) {
        fields.push(`avatar_url = $${paramCount++}`);
        values.push(userData.avatar_url);
      }

      if (userData.is_online !== undefined) {
        fields.push(`is_online = $${paramCount++}`);
        values.push(userData.is_online);
      }

      if (fields.length === 0) {
        return await this.getUserById(id);
      }

      fields.push(`updated_at = NOW()`);
      values.push(id);

      const query = `
        UPDATE users
        SET ${fields.join(', ')}
        WHERE id = $${paramCount}
        RETURNING *
      `;

      const result = await this.db.query(query, values);
      logger.info(`User updated: ${id}`);
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error updating user:', error);
      throw error;
    }
  }

  async deleteUser(id: number): Promise<boolean> {
    try {
      const query = 'DELETE FROM users WHERE id = $1';
      const result = await this.db.query(query, [id]);
      logger.info(`User deleted: ${id}`);
      return result.rowCount > 0;
    } catch (error) {
      logger.error('Error deleting user:', error);
      throw error;
    }
  }

  async updateLastSeen(id: number): Promise<void> {
    try {
      const query = 'UPDATE users SET last_seen = NOW() WHERE id = $1';
      await this.db.query(query, [id]);
    } catch (error) {
      logger.error('Error updating last seen:', error);
      throw error;
    }
  }

  async setOnlineStatus(id: number, isOnline: boolean): Promise<void> {
    try {
      const query = 'UPDATE users SET is_online = $1, last_seen = NOW() WHERE id = $2';
      await this.db.query(query, [isOnline, id]);
    } catch (error) {
      logger.error('Error setting online status:', error);
      throw error;
    }
  }

  async searchUsers(query: string, limit: number = 10): Promise<User[]> {
    try {
      const searchQuery = `
        SELECT * FROM users
        WHERE username ILIKE $1 OR display_name ILIKE $1
        ORDER BY username
        LIMIT $2
      `;
      const result = await this.db.query(searchQuery, [`%${query}%`, limit]);
      return result.rows;
    } catch (error) {
      logger.error('Error searching users:', error);
      throw error;
    }
  }

  async getUserStats(id: number): Promise<any> {
    try {
      // This would typically join with a stats table
      const query = `
        SELECT
          u.*,
          COALESCE(s.games_played, 0) as games_played,
          COALESCE(s.games_won, 0) as games_won,
          COALESCE(s.tournaments_played, 0) as tournaments_played,
          COALESCE(s.tournaments_won, 0) as tournaments_won
        FROM users u
        LEFT JOIN user_stats s ON u.id = s.user_id
        WHERE u.id = $1
      `;
      const result = await this.db.query(query, [id]);
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error getting user stats:', error);
      throw error;
    }
  }

  async getProfile(userId: number): Promise<User | null> {
    return this.getUserById(userId);
  }

  async updateProfile(userId: number, updates: { display_name?: string; bio?: string; avatar_url?: string }): Promise<User | null> {
    return this.updateUser(userId, updates);
  }
}
