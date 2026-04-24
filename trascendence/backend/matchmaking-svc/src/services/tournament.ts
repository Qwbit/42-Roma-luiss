/**
 * Tournament Service - Business logic for tournament management
 */

import { DatabaseService, Tournament, TournamentParticipant, Match } from './database.js';

export class TournamentService {
	constructor(private db: DatabaseService) { }

	async getAllTournaments(): Promise<Tournament[]> {
		return this.db.getAllTournaments();
	}

	async getTournamentById(id: number): Promise<Tournament | null> {
		return this.db.getTournamentById(id);
	}

	async createTournament(name: string, maxParticipants: number, createdBy: number | null, gameMode: 'local' | 'ai' | 'remote' = 'local'): Promise<Tournament> {
		// Validate max participants (must be 4, 8, or 16)
		if (![4, 8, 16].includes(maxParticipants)) {
			throw new Error('Max participants must be 4, 8, or 16');
		}

		// Validate game mode
		if (!['local', 'ai', 'remote'].includes(gameMode)) {
			throw new Error('Game mode must be local, ai, or remote');
		}

		return this.db.createTournament(name, maxParticipants, createdBy, gameMode);
	}

	async deleteTournament(id: number, userId: number, userRole?: string): Promise<{ success: boolean; error?: string }> {
		const tournament = await this.db.getTournamentById(id);

		if (!tournament) {
			return { success: false, error: 'Tournament not found' };
		}

		// Admin can delete any tournament
		const isAdmin = userRole === 'admin';
		const isCreator = tournament.created_by === userId;

		if (!isAdmin && !isCreator) {
			return { success: false, error: 'Only the creator or admin can delete this tournament' };
		}

		// Check if tournament is not in progress (unless admin)
		if (!isAdmin && tournament.status === 'in_progress') {
			return { success: false, error: 'Cannot delete tournament in progress' };
		}

		const deleted = await this.db.deleteTournament(id);
		return { success: deleted };
	}

	async joinTournament(tournamentId: number, userId: number | null, alias: string): Promise<{ success: boolean; error?: string; participant?: TournamentParticipant }> {
		const tournament = await this.db.getTournamentById(tournamentId);

		if (!tournament) {
			return { success: false, error: 'Tournament not found' };
		}

		if (tournament.status !== 'open') {
			return { success: false, error: 'Tournament is not open for registration' };
		}

		if (tournament.current_participants >= tournament.max_participants) {
			return { success: false, error: 'Tournament is full' };
		}

		// For remote tournaments, check if user already joined
		// For local/AI tournaments, use NULL user_id to allow multiple participations
		if (tournament.game_mode === 'remote' && userId !== null) {
			const alreadyJoined = await this.db.isUserInTournament(tournamentId, userId);
			if (alreadyJoined) {
				return { success: false, error: 'Already joined this tournament' };
			}
		}

		try {
			// For local/AI tournaments, set user_id to null to bypass unique constraint
			const participantUserId = (tournament.game_mode === 'local' || tournament.game_mode === 'ai') ? null : userId;
			const participant = await this.db.addParticipant(tournamentId, participantUserId, alias);
			return { success: true, participant };
		} catch (error: any) {
			// Handle duplicate key error for remote tournaments
			if (error.code === '23505') {
				return { success: false, error: 'Already joined this tournament' };
			}
			return { success: false, error: error.message || 'Failed to join tournament' };
		}
	}

	async leaveTournament(tournamentId: number, userId: number): Promise<{ success: boolean; error?: string }> {
		const tournament = await this.db.getTournamentById(tournamentId);

		if (!tournament) {
			return { success: false, error: 'Tournament not found' };
		}

		if (tournament.status !== 'open') {
			return { success: false, error: 'Cannot leave tournament that has started' };
		}

		const removed = await this.db.removeParticipant(tournamentId, userId);
		if (!removed) {
			return { success: false, error: 'Not a participant in this tournament' };
		}

		return { success: true };
	}

	async getTournamentParticipants(tournamentId: number): Promise<TournamentParticipant[]> {
		return this.db.getTournamentParticipants(tournamentId);
	}

	async startTournament(tournamentId: number, userId?: number): Promise<{ success: boolean; error?: string }> {
		try {
			const tournament = await this.db.getTournamentById(tournamentId);

			if (!tournament) {
				return { success: false, error: 'Tournament not found' };
			}

			if (tournament.current_participants < 2) {
				return { success: false, error: 'Need at least 2 participants to start' };
			}

			// For remote tournaments, allow multiple "starts" - just generate bracket if not done
			if (tournament.game_mode === 'remote') {
				// Check if bracket already exists
				const existingMatches = await this.db.query(
					'SELECT * FROM matches WHERE tournament_id = $1',
					[tournamentId]
				);

				if (existingMatches.rows.length === 0) {
					// First player to start - generate bracket
					const participants = await this.db.getTournamentParticipants(tournamentId);
					console.log('Generating bracket for remote tournament with participants:', participants);

					await this.generateBracket(tournamentId, participants);
					await this.db.updateTournamentStatus(tournamentId, 'in_progress');
				}

				// For remote, always return success - players can view bracket anytime
				return { success: true };
			}

			// For local/AI tournaments, use original logic
			if (tournament.status !== 'open') {
				return { success: false, error: 'Tournament already started or completed' };
			}

			// Generate bracket and matches
			const participants = await this.db.getTournamentParticipants(tournamentId);
			console.log('Participants:', participants);

			await this.generateBracket(tournamentId, participants);

			// Update tournament status
			await this.db.updateTournamentStatus(tournamentId, 'in_progress');

			return { success: true };
		} catch (error: any) {
			console.error('Error in startTournament:', error);
			return { success: false, error: error.message || 'Failed to start tournament' };
		}
	}

	private async generateBracket(tournamentId: number, participants: TournamentParticipant[]): Promise<void> {
		// Get tournament to check game mode
		const tournament = await this.db.getTournamentById(tournamentId);

		// For local/AI tournaments, prioritize logged-in user as Player 1
		let shuffled: TournamentParticipant[];
		if (tournament && (tournament.game_mode === 'local' || tournament.game_mode === 'ai')) {
			// Find the participant with a user_id (logged-in user)
			const loggedInUser = participants.find(p => p.user_id !== null);

			if (loggedInUser) {
				// Put logged-in user first, then shuffle the rest
				const others = participants.filter(p => p.id !== loggedInUser.id).sort(() => Math.random() - 0.5);
				shuffled = [loggedInUser, ...others];
			} else {
				// No logged-in user, shuffle normally
				shuffled = [...participants].sort(() => Math.random() - 0.5);
			}
		} else {
			// Remote tournaments: shuffle normally
			shuffled = [...participants].sort(() => Math.random() - 0.5);
		}

		// Calculate number of rounds needed
		const numRounds = Math.ceil(Math.log2(shuffled.length));

		// Generate first round matches
		const matchesPerRound = Math.ceil(shuffled.length / 2);

		for (let i = 0; i < matchesPerRound; i++) {
			const player1 = shuffled[i * 2];
			const player2 = shuffled[i * 2 + 1];

			if (player1 && player2) {
				// For local/AI tournaments, set player IDs to null if they're the same user
				// This avoids violating the database constraint that player1_id != player2_id
				const player1Id = (player1.user_id === player2.user_id) ? null : player1.user_id;
				const player2Id = (player1.user_id === player2.user_id) ? null : player2.user_id;

				await this.db.createMatch({
					tournamentId,
					player1Alias: player1.alias,
					player2Alias: player2.alias,
					player1Id,
					player2Id,
					roundNumber: 1,
					matchNumber: i + 1,
					matchType: 'tournament'
				});
			}
		}
	}

	async getTournamentMatches(tournamentId: number): Promise<Match[]> {
		return this.db.getTournamentMatches(tournamentId);
	}

	async getMatchById(matchId: number): Promise<Match | null> {
		return this.db.getMatchById(matchId);
	}

	async updateMatchResult(matchId: number, data: {
		winnerId?: number;
		winnerAlias: string;
		player1Score: number;
		player2Score: number;
	}): Promise<{ success: boolean; error?: string }> {
		try {
			console.log(`[TournamentService] Updating match ${matchId} with data:`, data);

			const match = await this.db.getMatchById(matchId);

			if (!match) {
				console.log(`[TournamentService] Match ${matchId} not found`);
				return { success: false, error: 'Match not found' };
			}

			console.log(`[TournamentService] Match found:`, match);

			if (match.status === 'completed') {
				console.log(`[TournamentService] Match ${matchId} already completed`);
				return { success: false, error: 'Match already completed' };
			}

			console.log(`[TournamentService] Updating match result in database...`);
			await this.db.updateMatchResult(matchId, data);

			// Record match history for both players
			console.log(`[TournamentService] Recording match history...`);
			await this.recordMatchHistory(match, data);

			// Check if we need to generate next round match
			if (match.tournament_id) {
				console.log(`[TournamentService] Checking for next round generation...`);
				await this.checkAndGenerateNextRound(match.tournament_id, match.round_number);
			}

			console.log(`[TournamentService] Match ${matchId} updated successfully`);
			return { success: true };
		} catch (error) {
			console.error(`[TournamentService] Error updating match ${matchId}:`, error);
			throw error;
		}
	}

	private async recordMatchHistory(match: Match, result: {
		winnerAlias: string;
		player1Score: number;
		player2Score: number;
	}): Promise<void> {
		try {
			// Determine opponent type based on match type
			let opponentType: 'human' | 'ai' | 'local' = 'human';
			if (match.match_type === 'ai') {
				opponentType = 'ai';
			} else if (match.match_type === 'local') {
				opponentType = 'local';
			}

			// Record for player 1 if they have a user_id
			if (match.player1_id) {
				const player1Result = result.winnerAlias === match.player1_alias ? 'win' : 'loss';
				await this.db.query(`
          INSERT INTO match_history (
            user_id, opponent_id, opponent_type, opponent_alias,
            user_score, opponent_score, result, match_type,
            tournament_id, played_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
        `, [
					match.player1_id,
					match.player2_id,
					opponentType,
					match.player2_alias,
					result.player1Score,
					result.player2Score,
					player1Result,
					'tournament',
					match.tournament_id
				]);
			}

			// Record for player 2 if they have a user_id and it's not AI
			if (match.player2_id && match.match_type !== 'ai') {
				const player2Result = result.winnerAlias === match.player2_alias ? 'win' : 'loss';
				await this.db.query(`
          INSERT INTO match_history (
            user_id, opponent_id, opponent_type, opponent_alias,
            user_score, opponent_score, result, match_type,
            tournament_id, played_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
        `, [
					match.player2_id,
					match.player1_id,
					opponentType,
					match.player1_alias,
					result.player2Score,
					result.player1Score,
					player2Result,
					'tournament',
					match.tournament_id
				]);
			}

			console.log(`[TournamentService] Match history recorded successfully`);
		} catch (error) {
			console.error(`[TournamentService] Error recording match history:`, error);
			// Don't throw - match result is already saved, history is secondary
		}
	}

	private async checkAndGenerateNextRound(tournamentId: number, currentRound: number): Promise<void> {
		const currentRoundMatches = await this.db.query(
			'SELECT * FROM matches WHERE tournament_id = $1 AND round_number = $2',
			[tournamentId, currentRound]
		);

		const allCompleted = currentRoundMatches.rows.every((m: Match) => m.status === 'completed');

		if (!allCompleted) {
			return; // Wait for all matches in current round to complete
		}

		// Get winners
		const winners = currentRoundMatches.rows
			.filter((m: Match) => m.winner_alias)
			.map((m: Match) => ({
				alias: m.winner_alias!,
				userId: m.winner_id
			}));

		if (winners.length < 2) {
			// Tournament completed - set final positions
			await this.db.updateTournamentStatus(tournamentId, 'completed');

			// Set winner (final position 1)
			if (winners.length === 1) {
				await this.db.query(
					'UPDATE tournament_participants SET final_position = 1 WHERE tournament_id = $1 AND alias = $2',
					[tournamentId, winners[0].alias]
				);
			}

			// Set runner-up (final position 2) from the final match loser
			const finalMatch = currentRoundMatches.rows[0];
			if (finalMatch && winners.length === 1) {
				const runnerUpAlias = finalMatch.winner_alias === finalMatch.player1_alias
					? finalMatch.player2_alias
					: finalMatch.player1_alias;

				await this.db.query(
					'UPDATE tournament_participants SET final_position = 2 WHERE tournament_id = $1 AND alias = $2',
					[tournamentId, runnerUpAlias]
				);
			}

			return;
		}

		// Generate next round matches
		const nextRound = currentRound + 1;
		const matchesPerRound = Math.ceil(winners.length / 2);

		for (let i = 0; i < matchesPerRound; i++) {
			const player1 = winners[i * 2];
			const player2 = winners[i * 2 + 1];

			if (player1 && player2) {
				await this.db.createMatch({
					tournamentId,
					player1Alias: player1.alias,
					player2Alias: player2.alias,
					player1Id: player1.userId || null,
					player2Id: player2.userId || null,
					roundNumber: nextRound,
					matchNumber: i + 1,
					matchType: 'tournament'
				});
			}
		}
	}
}
