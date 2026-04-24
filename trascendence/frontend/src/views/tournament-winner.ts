/**
 * Tournament Winner View - Display tournament results and winner
 */

import { Logger } from '../utils/logger.js';
import type { ViewContext } from '../types/app-context.js';

interface Tournament {
  id: number;
  name: string;
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  max_participants: number;
  current_participants: number;
  created_at: string;
  started_at?: string;
  completed_at?: string;
  game_mode?: 'local' | 'ai' | 'remote';
}

interface Participant {
  id: number;
  tournament_id: number;
  user_id: number | null;
  alias: string;
  final_position?: number;
  eliminated_at?: string;
}

interface Match {
  id: number;
  tournament_id: number;
  player1_alias: string;
  player2_alias: string;
  player1_score: number;
  player2_score: number;
  winner_alias: string | null;
  round_number: number;
  match_number: number;
  status: 'pending' | 'in_progress' | 'completed' | 'abandoned';
  duration_seconds?: number;
  completed_at?: string;
}

interface TournamentStats {
  totalMatches: number;
  completedMatches: number;
  averageMatchDuration: number;
  totalDuration: number;
  participantCount: number;
}

export class TournamentWinnerView {
  private logger: Logger;
  private element: HTMLElement | null = null;
  private context: ViewContext | null = null;
  private tournamentId: number;
  private tournament: Tournament | null = null;
  private participants: Participant[] = [];
  private matches: Match[] = [];
  private winner: Participant | null = null;
  private stats: TournamentStats | null = null;

  constructor() {
    this.logger = new Logger('TournamentWinnerView');

    // Extract tournament ID from URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    this.tournamentId = parseInt(urlParams.get('tournament') || '0');

    if (!this.tournamentId) {
      // Try to extract from path
      const pathParts = window.location.pathname.split('/');
      const winnerIndex = pathParts.indexOf('tournament-winner');
      if (winnerIndex !== -1 && pathParts[winnerIndex + 1]) {
        this.tournamentId = parseInt(pathParts[winnerIndex + 1]);
      }
    }
  }

  public setContext(context: ViewContext): void {
    this.context = context;
  }

  public async render(): Promise<HTMLElement> {
    this.element = document.createElement('div');
    this.element.className = 'tournament-winner-view';

    await this.loadTournamentData();

    if (!this.tournament || this.tournament.status !== 'completed') {
      return this.renderError('Tournament not found or not completed');
    }

    this.element.innerHTML = `
      <div class="winner-header">
        <div class="winner-celebration">
          <div class="trophy-icon">🏆</div>
          <h1 class="winner-title">Tournament Complete!</h1>
          <h2 class="tournament-name">${this.escapeHtml(this.tournament.name)}</h2>
        </div>
      </div>

      ${this.renderWinnerAnnouncement()}
      ${this.renderFinalRankings()}
      ${this.renderTournamentStats()}
      ${this.renderFinalMatch()}
      ${this.renderActionButtons()}
    `;

    return this.element;
  }

  public async init(): Promise<void> {
    if (!this.element) return;
    this.attachEventListeners();
  }

  private renderWinnerAnnouncement(): string {
    if (!this.winner) {
      return `
        <div class="winner-announcement">
          <div class="winner-card">
            <h3>No Winner Determined</h3>
            <p>Tournament completed without a clear winner.</p>
          </div>
        </div>
      `;
    }

    return `
      <div class="winner-announcement">
        <div class="winner-card champion">
          <div class="winner-crown">👑</div>
          <h3>Champion</h3>
          <div class="winner-name">${this.escapeHtml(this.winner.alias)}</div>
          <div class="winner-subtitle">Tournament Winner</div>
        </div>
      </div>
    `;
  }

  private renderFinalRankings(): string {
    const rankedParticipants = this.participants
      .filter(p => p.final_position)
      .sort((a, b) => (a.final_position || 999) - (b.final_position || 999));

    if (rankedParticipants.length === 0) {
      return '';
    }

    return `
      <div class="final-rankings">
        <h3>🏅 Final Rankings</h3>
        <div class="rankings-table">
          <div class="rankings-header">
            <span>Position</span>
            <span>Player</span>
            <span>Status</span>
          </div>
          ${rankedParticipants.map(participant => `
            <div class="ranking-row ${participant.final_position === 1 ? 'winner' : ''}">
              <span class="position">
                ${this.getPositionDisplay(participant.final_position || 0)}
              </span>
              <span class="player-name">${this.escapeHtml(participant.alias)}</span>
              <span class="status">
                ${participant.final_position === 1 ? '🏆 Champion' :
                  participant.final_position === 2 ? '🥈 Runner-up' :
                  participant.final_position === 3 ? '🥉 Third Place' :
                  `#${participant.final_position}`}
              </span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  private renderTournamentStats(): string {
    if (!this.stats) {
      return '';
    }

    const duration = this.formatDuration(this.stats.totalDuration);
    const avgMatchDuration = this.formatDuration(this.stats.averageMatchDuration);

    return `
      <div class="tournament-stats">
        <h3>📊 Tournament Statistics</h3>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-value">${this.stats.participantCount}</div>
            <div class="stat-label">Participants</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${this.stats.completedMatches}</div>
            <div class="stat-label">Matches Played</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${duration}</div>
            <div class="stat-label">Total Duration</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${avgMatchDuration}</div>
            <div class="stat-label">Avg Match Time</div>
          </div>
        </div>
      </div>
    `;
  }

  private renderFinalMatch(): string {
    const finalMatch = this.matches
      .filter(m => m.status === 'completed')
      .sort((a, b) => b.round_number - a.round_number)[0];

    if (!finalMatch) {
      return '';
    }

    const isPlayer1Winner = finalMatch.winner_alias === finalMatch.player1_alias;

    return `
      <div class="final-match">
        <h3>🎯 Championship Match</h3>
        <div class="match-result">
          <div class="final-match-players">
            <div class="player ${isPlayer1Winner ? 'winner' : 'loser'}">
              <div class="player-name">${this.escapeHtml(finalMatch.player1_alias)}</div>
              <div class="player-score">${finalMatch.player1_score}</div>
              ${isPlayer1Winner ? '<div class="winner-badge">👑</div>' : ''}
            </div>
            <div class="match-vs">VS</div>
            <div class="player ${!isPlayer1Winner ? 'winner' : 'loser'}">
              <div class="player-name">${this.escapeHtml(finalMatch.player2_alias)}</div>
              <div class="player-score">${finalMatch.player2_score}</div>
              ${!isPlayer1Winner ? '<div class="winner-badge">👑</div>' : ''}
            </div>
          </div>
          ${finalMatch.duration_seconds ? `
            <div class="match-duration">
              Match Duration: ${this.formatDuration(finalMatch.duration_seconds)}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  private renderActionButtons(): string {
    return `
      <div class="winner-actions">
        <button class="btn btn-primary new-tournament-btn">
          🏆 Start New Tournament
        </button>
        <button class="btn btn-secondary view-bracket-btn">
          📊 View Full Bracket
        </button>
        <button class="btn btn-outline back-tournaments-btn">
          ← Back to Tournaments
        </button>
        ${this.context?.authStore.isAuthenticated() ? `
          <button class="btn btn-outline view-profile-btn">
            👤 View Profile
          </button>
        ` : ''}
      </div>
    `;
  }

  private renderError(message: string): HTMLElement {
    const errorElement = document.createElement('div');
    errorElement.className = 'tournament-winner-error';
    errorElement.innerHTML = `
      <div class="error-content">
        <h1>⚠️ Error</h1>
        <p>${this.escapeHtml(message)}</p>
        <button class="btn btn-primary back-tournaments-btn">
          ← Back to Tournaments
        </button>
      </div>
    `;
    return errorElement;
  }

  private async loadTournamentData(): Promise<void> {
    if (!this.context || !this.tournamentId) {
      this.logger.error('Missing context or tournament ID');
      return;
    }

    try {
      this.logger.info('Loading tournament winner data:', this.tournamentId);

      // Load tournament details
      const tournamentResponse = await this.context.apiService.get(`/tournament/tournaments/${this.tournamentId}`);
      this.tournament = tournamentResponse.tournament;
      this.participants = tournamentResponse.participants || [];

      // Load matches
      const matchesResponse = await this.context.apiService.get(`/tournament/tournaments/${this.tournamentId}/matches`);
      this.matches = matchesResponse.matches || [];

      // Find winner - try multiple approaches
      // 1. Look for participant with final_position = 1
      this.winner = this.participants.find(p => p.final_position === 1) || null;

      // 2. If no winner found, look at the final match winner
      if (!this.winner && this.matches.length > 0) {
        const finalMatch = this.matches
          .filter(m => m.status === 'completed')
          .sort((a, b) => b.round_number - a.round_number)[0];

        if (finalMatch && finalMatch.winner_alias) {
          this.winner = this.participants.find(p => p.alias === finalMatch.winner_alias) || null;
          this.logger.info('Winner found from final match:', this.winner?.alias);
        }
      }

      // 3. If still no winner, create a virtual winner from final match
      if (!this.winner && this.matches.length > 0) {
        const finalMatch = this.matches
          .filter(m => m.status === 'completed')
          .sort((a, b) => b.round_number - a.round_number)[0];

        if (finalMatch && finalMatch.winner_alias) {
          this.winner = {
            id: 0,
            tournament_id: this.tournamentId,
            user_id: null,
            alias: finalMatch.winner_alias,
            final_position: 1
          };
          this.logger.info('Virtual winner created from final match:', this.winner.alias);
        }
      }

      // Calculate statistics
      this.calculateStats();

      this.logger.info('Tournament winner data loaded:', {
        tournament: this.tournament?.name,
        winner: this.winner?.alias,
        participants: this.participants.length,
        matches: this.matches.length,
        completedMatches: this.matches.filter(m => m.status === 'completed').length
      });

    } catch (error) {
      this.logger.error('Failed to load tournament winner data:', error);
      throw error;
    }
  }

  private calculateStats(): void {
    const completedMatches = this.matches.filter(m => m.status === 'completed');
    const totalMatchDuration = completedMatches.reduce((sum, match) => sum + (match.duration_seconds || 0), 0);
    const averageMatchDuration = completedMatches.length > 0 ? Math.floor(totalMatchDuration / completedMatches.length) : 0;

    // Calculate tournament duration
    let tournamentDuration = 0;
    if (this.tournament?.started_at && this.tournament?.completed_at) {
      const startTime = new Date(this.tournament.started_at).getTime();
      const endTime = new Date(this.tournament.completed_at).getTime();
      tournamentDuration = Math.floor((endTime - startTime) / 1000);
    } else if (this.tournament?.started_at) {
      // If not completed yet, calculate from start to now
      const startTime = new Date(this.tournament.started_at).getTime();
      const now = Date.now();
      tournamentDuration = Math.floor((now - startTime) / 1000);
    }

    // If we still don't have duration, estimate from match durations
    if (tournamentDuration === 0 && totalMatchDuration > 0) {
      tournamentDuration = totalMatchDuration;
    }

    this.stats = {
      totalMatches: this.matches.length,
      completedMatches: completedMatches.length,
      averageMatchDuration,
      totalDuration: tournamentDuration,
      participantCount: this.participants.length
    };

    this.logger.info('Tournament stats calculated:', this.stats);
  }

  private attachEventListeners(): void {
    if (!this.element) return;

    // New tournament button
    const newTournamentBtn = this.element.querySelector('.new-tournament-btn');
    if (newTournamentBtn) {
      newTournamentBtn.addEventListener('click', () => this.handleNewTournament());
    }

    // View bracket button
    const viewBracketBtn = this.element.querySelector('.view-bracket-btn');
    if (viewBracketBtn) {
      viewBracketBtn.addEventListener('click', () => this.handleViewBracket());
    }

    // Back to tournaments button
    this.element.querySelectorAll('.back-tournaments-btn').forEach(btn => {
      btn.addEventListener('click', () => this.handleBackToTournaments());
    });

    // View profile button
    const viewProfileBtn = this.element.querySelector('.view-profile-btn');
    if (viewProfileBtn) {
      viewProfileBtn.addEventListener('click', () => this.handleViewProfile());
    }
  }

  private handleNewTournament(): void {
    if (this.context?.router) {
      this.context.router.navigate('/tournament');
    }
  }

  private handleViewBracket(): void {
    if (this.context?.router && this.tournamentId) {
      // Force navigation to bracket view even if tournament is completed
      this.context.router.navigate(`/tournament/${this.tournamentId}?view=bracket`);
    }
  }

  private handleBackToTournaments(): void {
    if (this.context?.router) {
      this.context.router.navigate('/tournament');
    }
  }

  private handleViewProfile(): void {
    if (this.context?.router) {
      this.context.router.navigate('/profile');
    }
  }

  private getPositionDisplay(position: number): string {
    if (position === 1) return '🥇';
    if (position === 2) return '🥈';
    if (position === 3) return '🥉';
    return `#${position}`;
  }

  private formatDuration(seconds: number): string {
    if (seconds < 60) {
      return `${seconds}s`;
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes < 60) {
      return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  public destroy(): void {
    this.element = null;
    this.context = null;
    this.tournament = null;
    this.participants = [];
    this.matches = [];
    this.winner = null;
    this.stats = null;
  }
}
