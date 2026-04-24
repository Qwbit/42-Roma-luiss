/**
 * Database Service - PostgreSQL connection and queries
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
  password_hash?: string;
  display_name: string;
  avatar_url?: string;
  oauth_provider?: string;
  oauth_id?: string;
  is_active: boolean;
  is_online?: boolean;
  role?: string;
  created_at: Date;
  updated_at: Date;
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
      // Force output to stdout
      process.stdout.write('\n=== DATABASE QUERY ERROR ===\n');
      process.stdout.write(`Query: ${text}\n`);
      process.stdout.write(`Params: ${JSON.stringify(params)}\n`);
      process.stdout.write(`Error: ${JSON.stringify(error, Object.getOwnPropertyNames(error))}\n`);
      if (error instanceof Error) {
        process.stdout.write(`Message: ${error.message}\n`);
        process.stdout.write(`Stack: ${error.stack}\n`);
      }
      process.stdout.write('=== END QUERY ERROR ===\n\n');
      this.logger.error('Query error:', { text, params, error });
      throw error;
    }
  }

  async getClient(): Promise<PoolClient> {
    return this.pool.connect();
  }

  // User management methods
  async createUser(userData: {
    email: string;
    password_hash?: string;
    display_name: string;
    oauth_provider?: string;
    oauth_id?: string;
    avatar_url?: string;
  }): Promise<User> {
    const query = `
      INSERT INTO users (email, password_hash, display_name, oauth_provider, oauth_id, avatar_url)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const values = [
      userData.email,
      userData.password_hash,
      userData.display_name,
      userData.oauth_provider,
      userData.oauth_id,
      userData.avatar_url
    ];

    const result = await this.query<User>(query, values);
    return result.rows[0];
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE email = $1 AND is_active = true';
    const result = await this.query<User>(query, [email]);
    return result.rows[0] || null;
  }

  async getUserById(id: number): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE id = $1 AND is_active = true';
    const result = await this.query<User>(query, [id]);
    return result.rows[0] || null;
  }

  async getUserByOAuth(provider: string, oauthId: string): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE oauth_provider = $1 AND oauth_id = $2 AND is_active = true';
    const result = await this.query<User>(query, [provider, oauthId]);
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

  async deleteUser(id: number): Promise<boolean> {
    const query = 'UPDATE users SET is_active = false, updated_at = NOW() WHERE id = $1';
    const result = await this.query(query, [id]);
    return result.rowCount > 0;
  }

  async reactivateUser(id: number): Promise<boolean> {
    const query = 'UPDATE users SET is_active = true, updated_at = NOW() WHERE id = $1';
    const result = await this.query(query, [id]);
    return result.rowCount > 0;
  }

  async hardDeleteUser(id: number): Promise<boolean> {
    const query = 'DELETE FROM users WHERE id = $1';
    const result = await this.query(query, [id]);
    return result.rowCount > 0;
  }

  // OAuth state management
  async storeOAuthState(state: string, data: any, expiresAt: Date): Promise<void> {
    const query = `
      INSERT INTO oauth_states (state, data, expires_at)
      VALUES ($1, $2, $3)
      ON CONFLICT (state) DO UPDATE SET
        data = EXCLUDED.data,
        expires_at = EXCLUDED.expires_at,
        updated_at = NOW()
    `;

    // Convert data to JSON string if it's an object
    const jsonData = typeof data === 'string' ? data : JSON.stringify(data);
    await this.query(query, [state, jsonData, expiresAt]);
  }

  async getOAuthState(state: string): Promise<any | null> {
    const query = `
      SELECT data FROM oauth_states
      WHERE state = $1 AND expires_at > NOW()
    `;

    const result = await this.query(query, [state]);
    if (result.rows.length === 0) return null;

    // PostgreSQL returns JSONB as already parsed object
    return result.rows[0].data;
  }

  async deleteOAuthState(state: string): Promise<void> {
    const query = 'DELETE FROM oauth_states WHERE state = $1';
    await this.query(query, [state]);
  }

  // Cleanup expired states
  async cleanupExpiredStates(): Promise<void> {
    const query = 'DELETE FROM oauth_states WHERE expires_at <= NOW()';
    await this.query(query);
  }

  async getAllUsers(limit: number = 20, offset: number = 0): Promise<User[]> {
    const query = `
      SELECT id, email, display_name, avatar_url, oauth_provider, oauth_id,
             is_active, created_at, updated_at
      FROM users
      ORDER BY created_at DESC
      LIMIT $1 OFFSET $2
    `;
    const result = await this.query<User>(query, [limit, offset]);
    return result.rows;
  }

  async getUserCount(): Promise<number> {
    const query = 'SELECT COUNT(*) as count FROM users';
    const result = await this.query<{ count: string }>(query);
    return parseInt(result.rows[0].count);
  }

  async getUserByDisplayName(displayName: string): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE display_name = $1 AND is_active = true';
    const result = await this.query<User>(query, [displayName]);
    return result.rows[0] || null;
  }

  async searchUsersByDisplayName(searchTerm: string, limit: number = 10): Promise<User[]> {
    const query = `
      SELECT id, email, display_name, avatar_url, is_online
      FROM users
      WHERE display_name ILIKE $1 AND is_active = true
      ORDER BY display_name
      LIMIT $2
    `;
    const result = await this.query<User>(query, [`%${searchTerm}%`, limit]);
    return result.rows;
  }

  async getPendingFriendRequests(userId: number): Promise<any[]> {
    const query = `
      SELECT
        f.id,
        f.requester_id,
        f.created_at,
        u.display_name as requester_name,
        u.avatar_url as requester_avatar,
        u.is_online as requester_online
      FROM friendships f
      JOIN users u ON f.requester_id = u.id
      WHERE f.addressee_id = $1 AND f.status = 'pending'
      ORDER BY f.created_at DESC
    `;
    const result = await this.query(query, [userId]);
    return result.rows;
  }

  async acceptFriendRequest(requesterId: number, addresseeId: number): Promise<boolean> {
    const query = `
      UPDATE friendships
      SET status = 'accepted', updated_at = NOW()
      WHERE requester_id = $1 AND addressee_id = $2 AND status = 'pending'
      RETURNING *
    `;
    const result = await this.query(query, [requesterId, addresseeId]);
    return result.rowCount > 0;
  }

  async declineFriendRequest(requesterId: number, addresseeId: number): Promise<boolean> {
    const query = `
      UPDATE friendships
      SET status = 'declined', updated_at = NOW()
      WHERE requester_id = $1 AND addressee_id = $2 AND status = 'pending'
      RETURNING *
    `;
    const result = await this.query(query, [requesterId, addresseeId]);
    return result.rowCount > 0;
  }

  // Friendship management
  async createFriendship(requesterId: number, addresseeId: number): Promise<any> {
    const query = `
      INSERT INTO friendships (requester_id, addressee_id, status)
      VALUES ($1, $2, 'pending')
      RETURNING *
    `;
    const result = await this.query(query, [requesterId, addresseeId]);
    return result.rows[0];
  }

  async updateFriendshipStatus(requesterId: number, addresseeId: number, status: string): Promise<any> {
    const query = `
      UPDATE friendships
      SET status = $3, updated_at = NOW()
      WHERE requester_id = $1 AND addressee_id = $2
      RETURNING *
    `;
    const result = await this.query(query, [requesterId, addresseeId, status]);
    return result.rows[0];
  }

  async getFriendship(requesterId: number, addresseeId: number): Promise<any> {
    const query = `
      SELECT * FROM friendships
      WHERE requester_id = $1 AND addressee_id = $2
    `;
    const result = await this.query(query, [requesterId, addresseeId]);
    return result.rows[0] || null;
  }

  async getAllFriendships(limit: number = 50, offset: number = 0): Promise<any[]> {
    const query = `
      SELECT
        f.id,
        f.requester_id,
        f.addressee_id,
        f.status,
        f.created_at,
        u1.display_name as requester_name,
        u1.email as requester_email,
        u2.display_name as addressee_name,
        u2.email as addressee_email
      FROM friendships f
      JOIN users u1 ON f.requester_id = u1.id
      JOIN users u2 ON f.addressee_id = u2.id
      ORDER BY f.created_at DESC
      LIMIT $1 OFFSET $2
    `;
    const result = await this.query(query, [limit, offset]);
    return result.rows;
  }

  async getFriendshipCount(): Promise<number> {
    const query = 'SELECT COUNT(*) as count FROM friendships';
    const result = await this.query<{ count: string }>(query);
    return parseInt(result.rows[0].count);
  }

  async deleteFriendship(requesterId: number, addresseeId: number): Promise<boolean> {
    const query = 'DELETE FROM friendships WHERE requester_id = $1 AND addressee_id = $2';
    const result = await this.query(query, [requesterId, addresseeId]);
    return result.rowCount > 0;
  }

  // Tournament management
  async createTournament(data: {
    name: string;
    max_participants?: number;
    created_by?: number;
  }): Promise<any> {
    const query = `
      INSERT INTO tournaments (name, max_participants, created_by, status)
      VALUES ($1, $2, $3, 'open')
      RETURNING *
    `;
    const result = await this.query(query, [
      data.name,
      data.max_participants || 16,
      data.created_by
    ]);
    return result.rows[0];
  }

  async getTournamentById(id: number): Promise<any> {
    const query = 'SELECT * FROM tournaments WHERE id = $1';
    const result = await this.query(query, [id]);
    return result.rows[0] || null;
  }

  async getCurrentTournament(): Promise<any> {
    const query = `
      SELECT * FROM tournaments
      WHERE status IN ('open', 'in_progress')
      ORDER BY created_at DESC
      LIMIT 1
    `;
    const result = await this.query(query);
    return result.rows[0] || null;
  }

  async getAllTournaments(limit: number = 20, offset: number = 0): Promise<any[]> {
    const query = `
      SELECT * FROM tournaments
      ORDER BY created_at DESC
      LIMIT $1 OFFSET $2
    `;
    const result = await this.query(query, [limit, offset]);
    return result.rows;
  }

  async updateTournamentStatus(id: number, status: string): Promise<any> {
    const query = `
      UPDATE tournaments
      SET status = $2,
          started_at = CASE WHEN $2 = 'in_progress' AND started_at IS NULL THEN NOW() ELSE started_at END,
          completed_at = CASE WHEN $2 = 'completed' THEN NOW() ELSE completed_at END
      WHERE id = $1
      RETURNING *
    `;
    const result = await this.query(query, [id, status]);
    return result.rows[0];
  }

  async joinTournament(tournamentId: number, userId: number | null, alias: string): Promise<any> {
    const query = `
      INSERT INTO tournament_participants (tournament_id, user_id, alias)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    const result = await this.query(query, [tournamentId, userId, alias]);
    return result.rows[0];
  }

  async getTournamentParticipants(tournamentId: number): Promise<any[]> {
    const query = `
      SELECT
        tp.*,
        u.display_name,
        u.avatar_url,
        u.is_online
      FROM tournament_participants tp
      LEFT JOIN users u ON tp.user_id = u.id
      WHERE tp.tournament_id = $1
      ORDER BY tp.created_at ASC
    `;
    const result = await this.query(query, [tournamentId]);
    return result.rows;
  }

  async getParticipantByAlias(tournamentId: number, alias: string): Promise<any> {
    const query = `
      SELECT * FROM tournament_participants
      WHERE tournament_id = $1 AND alias = $2
    `;
    const result = await this.query(query, [tournamentId, alias]);
    return result.rows[0] || null;
  }

  async getParticipantByUserId(tournamentId: number, userId: number): Promise<any> {
    const query = `
      SELECT * FROM tournament_participants
      WHERE tournament_id = $1 AND user_id = $2
    `;
    const result = await this.query(query, [tournamentId, userId]);
    return result.rows[0] || null;
  }

  async isUserInTournament(tournamentId: number, userId: number): Promise<boolean> {
    const query = `
      SELECT COUNT(*) as count FROM tournament_participants
      WHERE tournament_id = $1 AND user_id = $2
    `;
    const result = await this.query<{ count: string }>(query, [tournamentId, userId]);
    return parseInt(result.rows[0].count) > 0;
  }

  async leaveTournament(tournamentId: number, alias: string): Promise<boolean> {
    const query = `
      DELETE FROM tournament_participants
      WHERE tournament_id = $1 AND alias = $2
      RETURNING *
    `;
    const result = await this.query(query, [tournamentId, alias]);
    return result.rowCount > 0;
  }

  async leaveTournamentByUserId(tournamentId: number, userId: number): Promise<boolean> {
    const query = `
      DELETE FROM tournament_participants
      WHERE tournament_id = $1 AND user_id = $2
      RETURNING *
    `;
    const result = await this.query(query, [tournamentId, userId]);
    return result.rowCount > 0;
  }

  async deleteTournament(tournamentId: number): Promise<boolean> {
    // CASCADE will automatically delete participants and matches
    const query = 'DELETE FROM tournaments WHERE id = $1';
    const result = await this.query(query, [tournamentId]);
    return result.rowCount > 0;
  }

  async createMatch(data: {
    tournament_id: number;
    player1_id?: number;
    player2_id?: number;
    player1_alias: string;
    player2_alias: string;
    round_number: number;
    match_number: number;
  }): Promise<any> {
    const query = `
      INSERT INTO matches (
        tournament_id, player1_id, player2_id,
        player1_alias, player2_alias,
        round_number, match_number, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
      RETURNING *
    `;
    const result = await this.query(query, [
      data.tournament_id,
      data.player1_id,
      data.player2_id,
      data.player1_alias,
      data.player2_alias,
      data.round_number,
      data.match_number
    ]);
    return result.rows[0];
  }

  async getTournamentMatches(tournamentId: number): Promise<any[]> {
    const query = `
      SELECT * FROM matches
      WHERE tournament_id = $1
      ORDER BY round_number ASC, match_number ASC
    `;
    const result = await this.query(query, [tournamentId]);
    return result.rows;
  }

  async getNextPendingMatch(tournamentId: number): Promise<any> {
    const query = `
      SELECT * FROM matches
      WHERE tournament_id = $1 AND status = 'pending'
      ORDER BY round_number ASC, match_number ASC
      LIMIT 1
    `;
    const result = await this.query(query, [tournamentId]);
    return result.rows[0] || null;
  }

  async updateMatchResult(matchId: number, data: {
    player1_score: number;
    player2_score: number;
    winner_id?: number;
    winner_alias: string;
    status: string;
  }): Promise<any> {
    const query = `
      UPDATE matches
      SET player1_score = $2,
          player2_score = $3,
          winner_id = $4,
          winner_alias = $5,
          status = $6,
          completed_at = CASE WHEN $6 = 'completed' THEN NOW() ELSE completed_at END
      WHERE id = $1
      RETURNING *
    `;
    const result = await this.query(query, [
      matchId,
      data.player1_score,
      data.player2_score,
      data.winner_id,
      data.winner_alias,
      data.status
    ]);
    return result.rows[0];
  }

  async close(): Promise<void> {
    await this.pool.end();
    this.logger.info('Database connection closed');
  }
}
