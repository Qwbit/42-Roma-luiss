/**
 * Database Service for Matchmaking - Tournament management
 */

import { Pool, PoolClient, QueryResult } from 'pg';

export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}

export interface Tournament {
  id: number;
  name: string;
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  max_participants: number;
  current_participants: number;
  tournament_type: string;
  game_mode: 'local' | 'ai' | 'remote';
  created_by: number | null;
  created_at: Date;
  started_at: Date | null;
  completed_at: Date | null;
  created_by_name?: string;
}

export interface TournamentParticipant {
  id: number;
  tournament_id: number;
  user_id: number | null;
  alias: string;
  position: number | null;
  created_at: Date;
}

export interface Match {
  id: number;
  tournament_id: number | null;
  player1_id: number | null;
  player2_id: number | null;
  player1_alias: string;
  player2_alias: string;
  player1_score: number;
  player2_score: number;
  winner_id: number | null;
  winner_alias: string | null;
  match_type: 'tournament' | 'friendly' | 'ai' | 'local';
  round_number: number;
  match_number: number;
  status: 'pending' | 'in_progress' | 'completed' | 'abandoned' | 'cancelled';
  created_at: Date;
  started_at: Date | null;
  completed_at: Date | null;
}

export class DatabaseService {
  private pool: Pool;

  constructor(config: DatabaseConfig) {
    console.log('Creating database pool with config:', {
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password ? '***' : 'MISSING'
    });

    this.pool = new Pool({
      ...config,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000, // 5 seconds timeout
    });

    this.pool.on('error', (err) => {
      console.error('Unexpected database error:', err);
    });
  }

  async connect(): Promise<void> {
    try {
      process.stdout.write('Attempting database connection...\n');
      const client = await this.pool.connect();
      process.stdout.write('Pool connection acquired\n');
      await client.query('SELECT NOW()');
      process.stdout.write('Test query successful\n');
      client.release();
      process.stdout.write('Database connected\n');
    } catch (error) {
      process.stdout.write('\n=== DATABASE CONNECTION ERROR ===\n');
      process.stdout.write(`Error: ${JSON.stringify(error, Object.getOwnPropertyNames(error))}\n`);
      if (error instanceof Error) {
        process.stdout.write(`Message: ${error.message}\n`);
        process.stdout.write(`Stack: ${error.stack}\n`);
      }
      process.stdout.write('=== END CONNECTION ERROR ===\n\n');
      throw error;
    }
  }

  async query<T = any>(text: string, params?: any[]): Promise<QueryResult<T>> {
    try {
      return await this.pool.query(text, params);
    } catch (error) {
      console.error('=== MATCHMAKING DB QUERY ERROR ===');
      console.error('Query:', text);
      console.error('Params:', params);
      console.error('Error:', error);
      if (error instanceof Error) {
        console.error('Message:', error.message);
        console.error('Stack:', error.stack);
      }
      console.error('=== END QUERY ERROR ===');
      throw error;
    }
  }

  // Tournament methods
  async getAllTournaments(): Promise<Tournament[]> {
    const query = `
      SELECT
        t.*,
        u.display_name as created_by_name
      FROM tournaments t
      LEFT JOIN users u ON t.created_by = u.id
      ORDER BY t.created_at DESC
    `;
    const result = await this.query<Tournament>(query);
    return result.rows;
  }

  async getTournamentById(id: number): Promise<Tournament | null> {
    console.log('getTournamentById called with id:', id, 'type:', typeof id);
    const query = `
      SELECT
        t.*,
        u.display_name as created_by_name
      FROM tournaments t
      LEFT JOIN users u ON t.created_by = u.id
      WHERE t.id = $1
    `;
    const result = await this.query<Tournament>(query, [id]);
    console.log('Query result:', result.rows.length, 'rows');
    if (result.rows.length > 0) {
      console.log('Tournament found:', result.rows[0]);
    }
    return result.rows[0] || null;
  }

  async createTournament(name: string, maxParticipants: number, createdBy: number | null, gameMode: 'local' | 'ai' | 'remote' = 'local'): Promise<Tournament> {
    const query = `
      INSERT INTO tournaments (name, max_participants, created_by, game_mode, status)
      VALUES ($1, $2, $3, $4, 'open')
      RETURNING *
    `;
    const result = await this.query<Tournament>(query, [name, maxParticipants, createdBy, gameMode]);
    return result.rows[0];
  }

  async deleteTournament(id: number): Promise<boolean> {
    const query = 'DELETE FROM tournaments WHERE id = $1';
    const result = await this.query(query, [id]);
    return result.rowCount > 0;
  }

  async updateTournamentStatus(id: number, status: string): Promise<boolean> {
    let query = 'UPDATE tournaments SET status = $1';
    const params = [status, id];

    // Set completion timestamp when tournament is completed
    if (status === 'completed') {
      query += ', completed_at = CURRENT_TIMESTAMP';
    } else if (status === 'in_progress') {
      query += ', started_at = CURRENT_TIMESTAMP';
    }

    query += ' WHERE id = $2';
    const result = await this.query(query, params);
    return result.rowCount > 0;
  }

  async updateTournamentParticipantCount(id: number): Promise<void> {
    const query = `
      UPDATE tournaments
      SET current_participants = (
        SELECT COUNT(*) FROM tournament_participants WHERE tournament_id = $1
      )
      WHERE id = $1
    `;
    await this.query(query, [id]);
  }

  // Participant methods
  async getTournamentParticipants(tournamentId: number): Promise<TournamentParticipant[]> {
    const query = `
      SELECT * FROM tournament_participants
      WHERE tournament_id = $1
      ORDER BY created_at ASC
    `;
    const result = await this.query<TournamentParticipant>(query, [tournamentId]);
    return result.rows;
  }

  async addParticipant(tournamentId: number, userId: number | null, alias: string): Promise<TournamentParticipant> {
    // Check if alias already exists in this tournament
    const checkQuery = 'SELECT 1 FROM tournament_participants WHERE tournament_id = $1 AND alias = $2';
    const existing = await this.query(checkQuery, [tournamentId, alias]);

    if (existing.rows.length > 0) {
      throw new Error(`Alias "${alias}" is already taken in this tournament`);
    }

    const query = `
      INSERT INTO tournament_participants (tournament_id, user_id, alias)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    const result = await this.query<TournamentParticipant>(query, [tournamentId, userId, alias]);
    await this.updateTournamentParticipantCount(tournamentId);
    return result.rows[0];
  }

  async removeParticipant(tournamentId: number, userId: number): Promise<boolean> {
    const query = 'DELETE FROM tournament_participants WHERE tournament_id = $1 AND user_id = $2';
    const result = await this.query(query, [tournamentId, userId]);
    await this.updateTournamentParticipantCount(tournamentId);
    return result.rowCount > 0;
  }

  async isUserInTournament(tournamentId: number, userId: number): Promise<boolean> {
    const query = 'SELECT 1 FROM tournament_participants WHERE tournament_id = $1 AND user_id = $2';
    const result = await this.query(query, [tournamentId, userId]);
    return result.rows.length > 0;
  }

  // Match methods
  async getTournamentMatches(tournamentId: number): Promise<Match[]> {
    const query = `
      SELECT * FROM matches
      WHERE tournament_id = $1
      ORDER BY round_number ASC, match_number ASC
    `;
    const result = await this.query<Match>(query, [tournamentId]);
    return result.rows;
  }

  async getMatchById(id: number): Promise<Match | null> {
    const query = 'SELECT * FROM matches WHERE id = $1';
    const result = await this.query<Match>(query, [id]);
    return result.rows[0] || null;
  }

  async createMatch(data: {
    tournamentId: number;
    player1Alias: string;
    player2Alias: string;
    player1Id?: number | null;
    player2Id?: number | null;
    roundNumber: number;
    matchNumber: number;
    matchType?: string;
  }): Promise<Match> {
    const query = `
      INSERT INTO matches (
        tournament_id, player1_id, player2_id, player1_alias, player2_alias,
        round_number, match_number, match_type, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')
      RETURNING *
    `;
    const result = await this.query<Match>(query, [
      data.tournamentId,
      data.player1Id || null,
      data.player2Id || null,
      data.player1Alias,
      data.player2Alias,
      data.roundNumber,
      data.matchNumber,
      data.matchType || 'tournament'
    ]);
    return result.rows[0];
  }

  async updateMatchStatus(id: number, status: string): Promise<boolean> {
    const query = 'UPDATE matches SET status = $1 WHERE id = $2';
    const result = await this.query(query, [status, id]);
    return result.rowCount > 0;
  }

  async updateMatchResult(id: number, data: {
    winnerId?: number | null;
    winnerAlias: string;
    player1Score: number;
    player2Score: number;
  }): Promise<boolean> {
    const query = `
      UPDATE matches
      SET winner_id = $1, winner_alias = $2, player1_score = $3, player2_score = $4,
          status = 'completed', completed_at = NOW()
      WHERE id = $5
    `;
    const result = await this.query(query, [
      data.winnerId || null,
      data.winnerAlias,
      data.player1Score,
      data.player2Score,
      id
    ]);
    return result.rowCount > 0;
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
