/**
 * Stats Service - User statistics and match history
 */

import { DatabaseService, UserStats, MatchHistory } from './database.js';
import { Logger } from '../utils/logger.js';

export interface GameResult {
  userId: number;
  opponentId?: number;
  opponentType: 'human' | 'ai';
  userScore: number;
  opponentScore: number;
  duration: number;
  tournamentId?: number;
}

export interface StatsOverview {
  games_played: number;
  games_won: number;
  games_lost: number;
  win_rate: number;
  total_score: number;
  average_score: number;
  best_streak: number;
  current_streak: number;
  last_game?: Date;
  rank?: number;
}

export class StatsService {
  private db: DatabaseService;
  private logger: Logger;

  constructor(database: DatabaseService) {
    this.db = database;
    this.logger = new Logger('StatsService');
  }

  async getUserStats(userId: number): Promise<StatsOverview | null> {
    try {
      let stats = await this.db.getUserStats(userId);

      // Create stats if they don't exist
      if (!stats) {
        stats = await this.db.createUserStats(userId);
      }

      const overview: StatsOverview = {
        games_played: stats.total_matches,
        games_won: stats.wins,
        games_lost: stats.losses,
        win_rate: stats.total_matches > 0 ? (stats.wins / stats.total_matches) * 100 : 0,
        total_score: stats.total_score,
        average_score: stats.average_match_duration,
        best_streak: stats.longest_win_streak,
        current_streak: stats.current_win_streak,
        last_game: stats.last_match_at
      };

      // Calculate rank (optional - could be expensive for large user bases)
      overview.rank = await this.getUserRank(userId);

      return overview;
    } catch (error) {
      this.logger.error('Get user stats error:', error);
      return null;
    }
  }

  async recordGameResult(gameResult: GameResult): Promise<boolean> {
    try {
      const { userId, opponentId, opponentType, userScore, opponentScore, duration, tournamentId } = gameResult;

      // Determine result
      const result: 'win' | 'loss' = userScore > opponentScore ? 'win' : 'loss';

      // Add to match history
      await this.db.addMatchResult({
        user_id: userId,
        opponent_id: opponentId,
        opponent_type: opponentType,
        user_score: userScore,
        opponent_score: opponentScore,
        result,
        duration,
        tournament_id: tournamentId
      });

      // Update user stats
      await this.updateUserStats(userId, result, userScore);

      // If opponent is human, update their stats too
      if (opponentType === 'human' && opponentId) {
        const opponentResult: 'win' | 'loss' = opponentScore > userScore ? 'win' : 'loss';

        await this.db.addMatchResult({
          user_id: opponentId,
          opponent_id: userId,
          opponent_type: 'human',
          user_score: opponentScore,
          opponent_score: userScore,
          result: opponentResult,
          duration,
          tournament_id: tournamentId
        });

        await this.updateUserStats(opponentId, opponentResult, opponentScore);
      }

      this.logger.info(`Game result recorded for user ${userId}: ${result} (${userScore}-${opponentScore})`);
      return true;
    } catch (error) {
      this.logger.error('Record game result error:', error);
      return false;
    }
  }

  private async updateUserStats(userId: number, result: 'win' | 'loss', score: number): Promise<void> {
    try {
      let stats = await this.db.getUserStats(userId);

      if (!stats) {
        stats = await this.db.createUserStats(userId);
      }

      const updates: Partial<UserStats> = {
        games_played: stats.games_played + 1,
        total_score: stats.total_score + score,
        last_game: new Date()
      };

      if (result === 'win') {
        updates.games_won = stats.games_won + 1;
        updates.current_streak = stats.current_streak + 1;
        updates.best_streak = Math.max(stats.best_streak, updates.current_streak);
      } else {
        updates.games_lost = stats.games_lost + 1;
        updates.current_streak = 0;
      }

      // Calculate new average score
      updates.average_score = updates.total_score / updates.games_played;

      await this.db.updateUserStats(userId, updates);
    } catch (error) {
      this.logger.error('Update user stats error:', error);
      throw error;
    }
  }

  async getMatchHistory(userId: number, limit: number = 20, offset: number = 0): Promise<MatchHistory[]> {
    try {
      const matches = await this.db.getMatchHistory(userId, limit, offset);
      this.logger.debug(`Retrieved ${matches.length} matches for user ${userId}`);
      return matches;
    } catch (error) {
      this.logger.error('Get match history error:', error);
      return [];
    }
  }

  async getRecentMatches(userId: number, limit: number = 5): Promise<MatchHistory[]> {
    try {
      return await this.getMatchHistory(userId, limit, 0);
    } catch (error) {
      this.logger.error('Get recent matches error:', error);
      return [];
    }
  }

  async getLeaderboard(limit: number = 10, offset: number = 0): Promise<(UserStats & { user: { id: number; display_name: string; avatar_url?: string } })[]> {
    try {
      const query = `
        SELECT s.*, u.id as user_id, u.display_name, u.avatar_url
        FROM user_stats s
        JOIN users u ON s.user_id = u.id
        WHERE u.is_active = true AND s.games_played > 0
        ORDER BY
          (CAST(s.games_won AS FLOAT) / s.games_played) DESC,
          s.games_won DESC,
          s.best_streak DESC
        LIMIT $1 OFFSET $2
      `;

      const result = await this.db.query(query, [limit, offset]);

      return result.rows.map(row => ({
        user_id: row.user_id,
        games_played: row.games_played,
        games_won: row.games_won,
        games_lost: row.games_lost,
        total_score: row.total_score,
        best_streak: row.best_streak,
        current_streak: row.current_streak,
        average_score: row.average_score,
        last_game: row.last_game,
        created_at: row.created_at,
        updated_at: row.updated_at,
        user: {
          id: row.user_id,
          display_name: row.display_name,
          avatar_url: row.avatar_url
        }
      }));
    } catch (error) {
      this.logger.error('Get leaderboard error:', error);
      return [];
    }
  }

  private async getUserRank(userId: number): Promise<number | undefined> {
    try {
      const query = `
        WITH ranked_users AS (
          SELECT
            s.user_id,
            ROW_NUMBER() OVER (
              ORDER BY
                (CAST(s.games_won AS FLOAT) / s.games_played) DESC,
                s.games_won DESC,
                s.best_streak DESC
            ) as rank
          FROM user_stats s
          JOIN users u ON s.user_id = u.id
          WHERE u.is_active = true AND s.games_played > 0
        )
        SELECT rank FROM ranked_users WHERE user_id = $1
      `;

      const result = await this.db.query(query, [userId]);
      return result.rows[0]?.rank;
    } catch (error) {
      this.logger.error('Get user rank error:', error);
      return undefined;
    }
  }

  async getWinRate(userId: number): Promise<number> {
    try {
      const stats = await this.db.getUserStats(userId);
      if (!stats || stats.games_played === 0) return 0;

      return (stats.games_won / stats.games_played) * 100;
    } catch (error) {
      this.logger.error('Get win rate error:', error);
      return 0;
    }
  }

  async getStreakInfo(userId: number): Promise<{
    current: number;
    best: number;
  }> {
    try {
      const stats = await this.db.getUserStats(userId);
      return {
        current: stats?.current_streak || 0,
        best: stats?.best_streak || 0
      };
    } catch (error) {
      this.logger.error('Get streak info error:', error);
      return { current: 0, best: 0 };
    }
  }

  async getGameStats(userId: number): Promise<{
    total: number;
    wins: number;
    losses: number;
    winRate: number;
  }> {
    try {
      const stats = await this.db.getUserStats(userId);

      if (!stats) {
        return { total: 0, wins: 0, losses: 0, winRate: 0 };
      }

      return {
        total: stats.games_played,
        wins: stats.games_won,
        losses: stats.games_lost,
        winRate: stats.games_played > 0 ? (stats.games_won / stats.games_played) * 100 : 0
      };
    } catch (error) {
      this.logger.error('Get game stats error:', error);
      return { total: 0, wins: 0, losses: 0, winRate: 0 };
    }
  }

  async getOpponentStats(userId: number): Promise<{
    vsHuman: { wins: number; losses: number };
    vsAI: { wins: number; losses: number };
  }> {
    try {
      const humanQuery = `
        SELECT
          SUM(CASE WHEN result = 'win' THEN 1 ELSE 0 END) as wins,
          SUM(CASE WHEN result = 'loss' THEN 1 ELSE 0 END) as losses
        FROM matches
        WHERE user_id = $1 AND opponent_type = 'human'
      `;

      const aiQuery = `
        SELECT
          SUM(CASE WHEN result = 'win' THEN 1 ELSE 0 END) as wins,
          SUM(CASE WHEN result = 'loss' THEN 1 ELSE 0 END) as losses
        FROM matches
        WHERE user_id = $1 AND opponent_type = 'ai'
      `;

      const [humanResult, aiResult] = await Promise.all([
        this.db.query(humanQuery, [userId]),
        this.db.query(aiQuery, [userId])
      ]);

      return {
        vsHuman: {
          wins: parseInt(humanResult.rows[0]?.wins || '0'),
          losses: parseInt(humanResult.rows[0]?.losses || '0')
        },
        vsAI: {
          wins: parseInt(aiResult.rows[0]?.wins || '0'),
          losses: parseInt(aiResult.rows[0]?.losses || '0')
        }
      };
    } catch (error) {
      this.logger.error('Get opponent stats error:', error);
      return {
        vsHuman: { wins: 0, losses: 0 },
        vsAI: { wins: 0, losses: 0 }
      };
    }
  }
}
