/**
 * Database Service - PostgreSQL connection for Users Service
 */

import { Pool, PoolClient, QueryResult } from 'pg';
import { Logger } from '../utils/logger.js';

export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}

export interface User {
  id: number;
  email: string;
  display_name: string;
  avatar_url?: string;
  bio?: string;
  role?: string;
  is_online: boolean;
  last_seen: Date;
  created_at: Date;
  updated_at: Date;
}

export interface Friend {
  id: number;
  user_id: number;
  friend_id: number;
  status: 'pending' | 'accepted' | 'blocked';
  created_at: Date;
  updated_at: Date;
}

export interface UserStats {
  user_id: number;
  total_matches: number;
  wins: number;
  losses: number;
  draws: number;
  tournaments_played: number;
  tournaments_won: number;
  total_score: number;
  total_score_against: number;
  longest_win_streak: number;
  current_win_streak: number;
  average_match_duration: number;
  last_match_at: Date;
  updated_at: Date;
}

export interface MatchHistory {
  id: number;
  user_id: number;
  opponent_id?: number;
  opponent_type: 'human' | 'ai' | 'local';
  opponent_alias?: string;
  user_score: number;
  opponent_score: number;
  result: 'win' | 'loss';
  duration: number;
  tournament_id?: number;
  played_at: Date;
}

export interface UpdateProfileData {
  display_name?: string;
  email?: string;
  bio?: string;
  avatar_url?: string;
}

export class DatabaseService {
  private pool: Pool;
  private logger: Logger;

  constructor(config: DatabaseConfig) {
    this.logger = new Logger('DatabaseService');
    this.pool = new Pool({
      ...config,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    this.pool.on('error', (err) => {
      this.logger.error('Unexpected error on idle client:', err);
    });
  }

  async connect(): Promise<void> {
    try {
      const client = await this.pool.connect();
      await client.query('SELECT NOW()');
      client.release();
      this.logger.info('Database connected successfully');
    } catch (error) {
      this.logger.error('Database connection failed:', error);
      throw error;
    }
  }

  async query<T = any>(text: string, params?: any[]): Promise<QueryResult<T>> {
    const start = Date.now();
    try {
      const result = await this.pool.query(text, params);
      const duration = Date.now() - start;
      this.logger.debug(`Query executed in ${duration}ms:`, { text, params });
      return result;
    } catch (error) {
      this.logger.error('Query error:', { text, params, error });
      throw error;
    }
  }

  async getClient(): Promise<PoolClient> {
    return this.pool.connect();
  }

  // User methods
  async getUserById(id: number): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE id = $1 AND is_active = true';
    const result = await this.query<User>(query, [id]);
    return result.rows[0] || null;
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User | null> {
    const fields = Object.keys(updates).filter(key => key !== 'id');
    if (fields.length === 0) return null;

    const setClause = fields.map((field, index) => `${field} = $${index + 2}`).join(', ');
    const query = `
      UPDATE users
      SET ${setClause}, updated_at = NOW()
      WHERE id = $1 AND is_active = true
      RETURNING *
    `;

    const values = [id, ...fields.map(field => updates[field as keyof User])];
    const result = await this.query<User>(query, values);
    return result.rows[0] || null;
  }

  async searchUsers(query: string, limit: number = 10): Promise<User[]> {
    const searchQuery = `
      SELECT * FROM users
      WHERE is_active = true
      AND (display_name ILIKE $1 OR email ILIKE $1)
      ORDER BY display_name
      LIMIT $2
    `;

    const result = await this.query<User>(searchQuery, [`%${query}%`, limit]);
    return result.rows;
  }

  async setUserOnlineStatus(userId: number, isOnline: boolean): Promise<void> {
    const query = `
      UPDATE users
      SET is_online = $2, last_seen = NOW(), updated_at = NOW()
      WHERE id = $1
    `;

    await this.query(query, [userId, isOnline]);
  }

  async checkDisplayNameExists(displayName: string, excludeUserId?: number): Promise<boolean> {
    let query = 'SELECT id FROM users WHERE display_name = $1 AND is_active = true';
    const params: any[] = [displayName];

    if (excludeUserId) {
      query += ' AND id != $2';
      params.push(excludeUserId);
    }

    const result = await this.query(query, params);
    return result.rows.length > 0;
  }

  async updateUserProfile(userId: number, updates: { display_name?: string; email?: string; bio?: string; avatar_url?: string }): Promise<User | null> {
    const fields = Object.keys(updates).filter(key => updates[key as keyof typeof updates] !== undefined);
    if (fields.length === 0) return null;

    const setClause = fields.map((field, index) => `${field} = $${index + 2}`).join(', ');
    const query = `
      UPDATE users
      SET ${setClause}, updated_at = NOW()
      WHERE id = $1 AND is_active = true
      RETURNING *
    `;

    const values = [userId, ...fields.map(field => updates[field as keyof typeof updates])];
    const result = await this.query<User>(query, values);
    return result.rows[0] || null;
  }

  // Friend methods
  async getFriends(userId: number): Promise<Array<{
    id: number;
    display_name: string;
    avatar_url: string | null;
    is_online: boolean;
    last_seen: Date;
    friendship_created_at: Date;
  }>> {
    const query = `
      SELECT u.id, u.display_name, u.avatar_url, u.is_online, u.last_seen, f.created_at as friendship_created_at
      FROM friendships f
      JOIN users u ON (
        CASE
          WHEN f.requester_id = $1 THEN f.addressee_id
          ELSE f.requester_id
        END = u.id
      )
      WHERE (f.requester_id = $1 OR f.addressee_id = $1)
        AND f.status = 'accepted'
        AND u.is_active = true
      ORDER BY u.display_name
    `;

    const result = await this.query(query, [userId]);
    return result.rows;
  }

  async getFriendRequests(userId: number): Promise<(Friend & { requester: User })[]> {
    const query = `
      SELECT f.*, u.id as requester_id, u.email, u.display_name, u.avatar_url
      FROM friendships f
      JOIN users u ON (f.requester_id = u.id)
      WHERE f.addressee_id = $1 AND f.status = 'pending' AND u.is_active = true
      ORDER BY f.created_at DESC
    `;

    const result = await this.query(query, [userId]);
    return result.rows.map(row => ({
      id: row.id,
      user_id: row.requester_id,
      friend_id: row.addressee_id,
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
      requester: {
        id: row.requester_id,
        email: row.email,
        display_name: row.display_name,
        avatar_url: row.avatar_url
      }
    }));
  }

  async sendFriendRequest(userId: number, displayName: string): Promise<void> {
    // First find the user by display name
    const userQuery = 'SELECT id FROM users WHERE display_name = $1 AND is_active = true';
    const userResult = await this.query(userQuery, [displayName]);

    if (userResult.rows.length === 0) {
      throw new Error('User not found');
    }

    const friendId = userResult.rows[0].id;

    if (friendId === userId) {
      throw new Error('Cannot send friend request to yourself');
    }

    // Check if friendship already exists
    const existingQuery = `
      SELECT id FROM friendships
      WHERE (requester_id = $1 AND addressee_id = $2) OR (requester_id = $2 AND addressee_id = $1)
    `;
    const existingResult = await this.query(existingQuery, [userId, friendId]);

    if (existingResult.rows.length > 0) {
      throw new Error('Friend request already exists');
    }

    // Create friend request
    const insertQuery = `
      INSERT INTO friendships (requester_id, addressee_id, status)
      VALUES ($1, $2, 'pending')
    `;

    await this.query(insertQuery, [userId, friendId]);
  }

  async acceptFriendRequest(userId: number, requesterId: number): Promise<boolean> {
    const updateQuery = `
      UPDATE friendships
      SET status = 'accepted', updated_at = NOW()
      WHERE requester_id = $1 AND addressee_id = $2 AND status = 'pending'
    `;

    const result = await this.query(updateQuery, [requesterId, userId]);
    return result.rowCount > 0;
  }

  async removeFriend(userId: number, friendId: number): Promise<boolean> {
    const query = `
      DELETE FROM friendships
      WHERE (requester_id = $1 AND addressee_id = $2) OR (requester_id = $2 AND addressee_id = $1)
    `;

    const result = await this.query(query, [userId, friendId]);
    return result.rowCount > 0;
  }

  // Stats methods
  async getUserStats(userId: number): Promise<UserStats | null> {
    const query = 'SELECT * FROM user_stats WHERE user_id = $1';
    const result = await this.query<UserStats>(query, [userId]);
    return result.rows[0] || null;
  }

  async updateUserStats(userId: number, updates: Partial<UserStats>): Promise<UserStats | null> {
    const fields = Object.keys(updates).filter(key => key !== 'user_id');
    if (fields.length === 0) return null;

    const setClause = fields.map((field, index) => `${field} = $${index + 2}`).join(', ');
    const query = `
      UPDATE user_stats
      SET ${setClause}, updated_at = NOW()
      WHERE user_id = $1
      RETURNING *
    `;

    const values = [userId, ...fields.map(field => updates[field as keyof UserStats])];
    const result = await this.query<UserStats>(query, values);
    return result.rows[0] || null;
  }

  async createUserStats(userId: number): Promise<UserStats> {
    const query = `
      INSERT INTO user_stats (
        user_id,
        total_matches,
        wins,
        losses,
        draws,
        tournaments_played,
        tournaments_won,
        total_score,
        total_score_against,
        longest_win_streak,
        current_win_streak,
        average_match_duration
      )
      VALUES ($1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.0)
      ON CONFLICT (user_id) DO UPDATE SET updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;

    const result = await this.query<UserStats>(query, [userId]);
    return result.rows[0];
  }

  // Match history methods
  async getMatchHistory(userId: number, page: number = 1, limit: number = 20): Promise<{
    matches: any[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  }> {
    const offset = (page - 1) * limit;

    const countQuery = `
      SELECT COUNT(*) as count
      FROM match_history
      WHERE user_id = $1
    `;

    const countResult = await this.query(countQuery, [userId]);
    const total = parseInt(countResult.rows[0].count, 10);

    const query = `
      SELECT
        mh.id,
        mh.opponent_id,
        COALESCE(mh.opponent_alias, u.display_name) as opponent_alias,
        mh.user_score as player_score,
        mh.opponent_score,
        mh.result,
        mh.match_type,
        mh.duration_seconds,
        mh.played_at,
        COALESCE(mh.opponent_avatar_url, u.avatar_url) as opponent_avatar_url
      FROM match_history mh
      LEFT JOIN users u ON mh.opponent_id = u.id
      WHERE mh.user_id = $1
      ORDER BY mh.played_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await this.query<any>(query, [userId, limit, offset]);

    return {
      matches: result.rows,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    };
  }

  async addMatchResult(matchData: Omit<MatchHistory, 'id' | 'played_at'>): Promise<MatchHistory> {
    const query = `
      INSERT INTO match_history (user_id, opponent_id, opponent_type, opponent_alias, user_score, opponent_score, result, duration_seconds, tournament_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;

    const values = [
      matchData.user_id,
      matchData.opponent_id,
      matchData.opponent_type,
      matchData.opponent_alias || null,
      matchData.user_score,
      matchData.opponent_score,
      matchData.result,
      matchData.duration,
      matchData.tournament_id
    ];

    const result = await this.query<MatchHistory>(query, values);
    return result.rows[0];
  }

  async getPendingFriendRequests(userId: number): Promise<{
    received: Array<{
      id: number;
      requester_id: number;
      requester_display_name: string;
      requester_avatar_url: string | null;
      created_at: Date;
    }>;
    sent: Array<{
      id: number;
      addressee_id: number;
      addressee_display_name: string;
      addressee_avatar_url: string | null;
      created_at: Date;
    }>;
  }> {
    const receivedQuery = `
      SELECT f.id, f.requester_id, u.display_name as requester_display_name,
             u.avatar_url as requester_avatar_url, f.created_at
      FROM friendships f
      JOIN users u ON f.requester_id = u.id
      WHERE f.addressee_id = $1 AND f.status = 'pending' AND u.is_active = true
      ORDER BY f.created_at DESC
    `;

    const sentQuery = `
      SELECT f.id, f.addressee_id, u.display_name as addressee_display_name,
             u.avatar_url as addressee_avatar_url, f.created_at
      FROM friendships f
      JOIN users u ON f.addressee_id = u.id
      WHERE f.requester_id = $1 AND f.status = 'pending' AND u.is_active = true
      ORDER BY f.created_at DESC
    `;

    const [receivedResult, sentResult] = await Promise.all([
      this.query(receivedQuery, [userId]),
      this.query(sentQuery, [userId])
    ]);

    return {
      received: receivedResult.rows,
      sent: sentResult.rows
    };
  }

  async respondToFriendRequest(requestId: number, userId: number, accept: boolean): Promise<boolean> {
    const status = accept ? 'accepted' : 'declined';
    const query = `
      UPDATE friendships
      SET status = $1, updated_at = NOW()
      WHERE id = $2 AND addressee_id = $3 AND status = 'pending'
    `;

    const result = await this.query(query, [status, requestId, userId]);
    return result.rowCount > 0;
  }

  async checkEmailExists(email: string, excludeUserId?: number): Promise<boolean> {
    let query = 'SELECT id FROM users WHERE email = $1';
    const params: any[] = [email];

    if (excludeUserId) {
      query += ' AND id != $2';
      params.push(excludeUserId);
    }

    const result = await this.query(query, params);
    return result.rows.length > 0;
  }

  async getUserMatches(userId: number, limit: number = 20, offset: number = 0): Promise<any[]> {
    const query = `
      SELECT
        mh.id,
        mh.result,
        mh.user_score as player_score,
        mh.opponent_score,
        mh.opponent_id,
        COALESCE(mh.opponent_alias, u.display_name) as opponent_name,
        COALESCE(mh.opponent_avatar_url, u.avatar_url) as opponent_avatar,
        mh.match_type as game_mode,
        mh.duration_seconds,
        mh.played_at
      FROM match_history mh
      LEFT JOIN users u ON mh.opponent_id = u.id
      WHERE mh.user_id = $1
      ORDER BY mh.played_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await this.query(query, [userId, limit, offset]);
    return result.rows;
  }

  async getUserMatchCount(userId: number): Promise<number> {
    const query = `
      SELECT COUNT(*) as count
      FROM match_history
      WHERE user_id = $1
    `;

    const result = await this.query(query, [userId]);
    return parseInt(result.rows[0].count, 10);
  }

  async close(): Promise<void> {
    await this.pool.end();
    this.logger.info('Database connection closed');
  }
}
