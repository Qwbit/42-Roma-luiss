/**
 * Tournament Bracket View - Live tournament progress visualization
 */

import { Logger } from '../utils/logger.js';
import type { ViewContext } from '../types/app-context.js';

interface Tournament {
	id: number;
	name: string;
	status: 'open' | 'in_progress' | 'completed' | 'cancelled';
	max_participants: number;
	current_participants: number;
	bracket_data?: any;
}

interface Participant {
	id: number;
	tournament_id: number;
	user_id: number | null;
	alias: string;
	position?: number;
	seed?: number;
	eliminated_at?: string;
	final_position?: number;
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
	match_type: 'tournament' | 'friendly' | 'ai' | 'local';
}

export class TournamentBracketView {
	private logger: Logger;
	private element: HTMLElement | null = null;
	private context: ViewContext | null = null;
	private tournamentId: number;
	private tournament: Tournament | null = null;
	private participants: Participant[] = [];
	private matches: Match[] = [];
	private refreshInterval: number | null = null;

	constructor() {
		this.logger = new Logger('TournamentBracketView');
		// Extract tournament ID from URL
		const pathParts = window.location.pathname.split('/');
		this.tournamentId = parseInt(pathParts[pathParts.length - 1]) || 0;
	}

	public setContext(context: ViewContext): void {
		this.context = context;
	}

	public async render(): Promise<HTMLElement> {
		this.element = document.createElement('div');
		this.element.className = 'tournament-bracket-view';

		await this.loadTournamentData();

		// Check if user explicitly wants to view bracket (from winner page)
		const urlParams = new URLSearchParams(window.location.search);
		const forceView = urlParams.get('view') === 'bracket';

		// Only redirect to winner page if tournament is completed AND user didn't explicitly request bracket view
		if (this.tournament?.status === 'completed' && !forceView) {
			this.logger.info('Tournament is completed, redirecting to winner page');
			if (this.context?.router) {
				// Use setTimeout to avoid navigation during render
				setTimeout(() => {
					this.context?.router?.navigate(`/tournament-winner?tournament=${this.tournamentId}`);
				}, 100);
			}
		}

		this.element.innerHTML = `
      <div class="bracket-header">
        <button class="btn btn-secondary back-btn">← Back to Tournaments</button>
        <h1>🏆 ${this.escapeHtml(this.tournament?.name || 'Tournament')}</h1>
        <div class="tournament-status">
          <span class="status-badge status-${this.tournament?.status}">
            ${this.formatStatus(this.tournament?.status || 'open')}
          </span>
          <span class="participants-count">
            ${this.tournament?.current_participants}/${this.tournament?.max_participants} Players
          </span>
        </div>
      </div>

      ${this.renderTournamentControls()}
      ${this.renderBracket()}
      ${this.renderParticipantsList()}
    `;

		return this.element;
	}

	public async init(): Promise<void> {
		if (!this.element) return;
		this.attachEventListeners();
		this.startAutoRefresh();
	}

	private renderTournamentControls(): string {
		if (!this.tournament) return '';

		const canStart = this.tournament.status === 'open' &&
			this.tournament.current_participants >= 2;
		const isRemote = this.tournament.game_mode === 'remote';

		return `
      <div class="tournament-controls">
        ${canStart ? `
          <button class="btn btn-primary start-tournament-btn">
            Start Tournament
          </button>
          ${isRemote ? `
            <div class="tournament-info-box">
              <h4>🌐 Multiplayer Tournament</h4>
              <p>Once started, each match will have its own room ID.</p>
              <p>Players must join their match room and click "Ready" to begin.</p>
            </div>
          ` : ''}
        ` : ''}
        ${this.tournament.status === 'in_progress' && isRemote ? `
          <div class="tournament-info-box active">
            <h4>🎮 Tournament Started!</h4>
            <p>Find your match below and click "Join Match" to enter the game room.</p>
            <p>Both players must be ready before the match starts.</p>
          </div>
        ` : ''}
        ${this.tournament.status === 'in_progress' && !isRemote ? `
          <div class="live-indicator">
            <span class="pulse"></span>
            Tournament in Progress
          </div>
        ` : ''}
      </div>
    `;
	}

	private renderBracket(): string {
		if (!this.tournament || this.matches.length === 0) {
			return `
        <div class="bracket-empty">
          <p>No matches yet. ${this.tournament?.status === 'open' ? 'Start the tournament to generate matches.' : ''}</p>
        </div>
      `;
		}

		const rounds = this.groupMatchesByRound();
		const maxRound = Math.max(...Object.keys(rounds).map(Number));

		return `
      <div class="bracket-container">
        <div class="bracket-rounds">
          ${Object.keys(rounds).sort((a, b) => Number(a) - Number(b)).map(roundNum => `
            <div class="bracket-round" data-round="${roundNum}">
              <h3 class="round-title">${this.getRoundName(Number(roundNum), maxRound)}</h3>
              <div class="round-matches">
                ${rounds[Number(roundNum)].map(match => this.renderMatch(match)).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
	}

	private renderMatch(match: Match): string {
		const isCompleted = match.status === 'completed';
		const isInProgress = match.status === 'in_progress';
		const isPending = match.status === 'pending';

		const player1Won = match.winner_alias === match.player1_alias;
		const player2Won = match.winner_alias === match.player2_alias;

		return `
      <div class="bracket-match ${match.status}" data-match-id="${match.id}">
        <div class="match-header">
          <span class="match-number">Match #${match.match_number}</span>
          ${isInProgress ? '<span class="live-badge">LIVE</span>' : ''}
        </div>
        <div class="match-players">
          <div class="player ${player1Won ? 'winner' : ''} ${isCompleted && !player1Won ? 'loser' : ''}">
            <span class="player-name">${this.escapeHtml(match.player1_alias)}</span>
            <span class="player-score">${match.player1_score}</span>
          </div>
          <div class="match-vs">vs</div>
          <div class="player ${player2Won ? 'winner' : ''} ${isCompleted && !player2Won ? 'loser' : ''}">
            <span class="player-name">${this.escapeHtml(match.player2_alias)}</span>
            <span class="player-score">${match.player2_score}</span>
          </div>
        </div>
        ${this.renderMatchActions(match)}
      </div>
    `;
	}

	private renderMatchActions(match: Match): string {
		if (match.status === 'completed') {
			return `<div class="match-status">✓ Completed</div>`;
		}

		if (match.status === 'in_progress') {
			return `<div class="match-status">⚡ In Progress</div>`;
		}

		// Pending match - show play button based on tournament game mode
		const gameMode = this.tournament?.game_mode || 'local';

		if (gameMode === 'remote') {
			return `
        <div class="match-actions">
          <button class="btn btn-sm btn-success play-remote-btn" data-match-id="${match.id}">
            🌐 Join Match
          </button>
          <div class="match-info-text">Room: tournament-match-${match.id}</div>
        </div>
      `;
		} else if (gameMode === 'ai') {
			return `
        <div class="match-actions">
          <button class="btn btn-sm btn-info play-ai-btn" data-match-id="${match.id}">
            🤖 Play vs AI
          </button>
        </div>
      `;
		} else {
			// Local mode
			return `
        <div class="match-actions">
          <button class="btn btn-sm btn-primary play-local-btn" data-match-id="${match.id}">
            🎮 Play Local
          </button>
        </div>
      `;
		}
	}

	private renderParticipantsList(): string {
		if (this.participants.length === 0) {
			return '';
		}

		const active = this.participants.filter(p => !p.eliminated_at);
		const eliminated = this.participants.filter(p => p.eliminated_at);

		return `
      <div class="participants-panel">
        <h3>Participants</h3>
        <div class="participants-grid">
          ${active.length > 0 ? `
            <div class="participants-section">
              <h4>Active (${active.length})</h4>
              <ul class="participants-list">
                ${active.map(p => `
                  <li class="participant active">
                    <span class="participant-name">${this.escapeHtml(p.alias)}</span>
                    ${p.seed ? `<span class="participant-seed">Seed #${p.seed}</span>` : ''}
                  </li>
                `).join('')}
              </ul>
            </div>
          ` : ''}
          ${eliminated.length > 0 ? `
            <div class="participants-section">
              <h4>Eliminated (${eliminated.length})</h4>
              <ul class="participants-list">
                ${eliminated.map(p => `
                  <li class="participant eliminated">
                    <span class="participant-name">${this.escapeHtml(p.alias)}</span>
                    ${p.final_position ? `<span class="participant-position">#${p.final_position}</span>` : ''}
                  </li>
                `).join('')}
              </ul>
            </div>
          ` : ''}
        </div>
      </div>
    `;
	}

	private groupMatchesByRound(): Record<number, Match[]> {
		const rounds: Record<number, Match[]> = {};

		for (const match of this.matches) {
			if (!rounds[match.round_number]) {
				rounds[match.round_number] = [];
			}
			rounds[match.round_number].push(match);
		}

		// Sort matches within each round
		for (const round in rounds) {
			rounds[round].sort((a, b) => a.match_number - b.match_number);
		}

		return rounds;
	}

	private getRoundName(roundNum: number, maxRound: number): string {
		const remaining = maxRound - roundNum + 1;

		if (roundNum === maxRound) return 'Final';
		if (roundNum === maxRound - 1) return 'Semi-Finals';
		if (roundNum === maxRound - 2) return 'Quarter-Finals';

		return `Round ${roundNum}`;
	}

	private formatStatus(status: string): string {
		const statusMap: Record<string, string> = {
			'open': 'Registration Open',
			'in_progress': 'In Progress',
			'completed': 'Completed',
			'cancelled': 'Cancelled'
		};
		return statusMap[status] || status;
	}

	private attachEventListeners(): void {
		if (!this.element) return;

		// Back button
		const backBtn = this.element.querySelector('.back-btn');
		if (backBtn) {
			backBtn.addEventListener('click', () => this.handleBack());
		}

		// Start tournament button
		const startBtn = this.element.querySelector('.start-tournament-btn');
		if (startBtn) {
			startBtn.addEventListener('click', () => this.handleStartTournament());
		}

		// Play buttons
		this.element.querySelectorAll('.play-local-btn').forEach(btn => {
			btn.addEventListener('click', (e) => this.handlePlayMatch(e, 'local'));
		});

		this.element.querySelectorAll('.play-remote-btn').forEach(btn => {
			btn.addEventListener('click', (e) => this.handlePlayMatch(e, 'remote'));
		});

		this.element.querySelectorAll('.play-ai-btn').forEach(btn => {
			btn.addEventListener('click', (e) => this.handlePlayMatch(e, 'ai'));
		});
	}

	private async loadTournamentData(): Promise<void> {
		if (!this.context) return;

		try {
			// Load tournament details
			const response = await this.context.apiService.get(`/tournament/tournaments/${this.tournamentId}`);
			this.tournament = response.tournament;
			this.participants = response.participants || [];

			// Load matches
			const matchesResponse = await this.context.apiService.get(`/tournament/tournaments/${this.tournamentId}/matches`);
			this.matches = matchesResponse.matches || [];

			this.logger.info('Tournament data loaded:', {
				tournament: this.tournament,
				participants: this.participants.length,
				matches: this.matches.length
			});
		} catch (error) {
			this.logger.error('Failed to load tournament data:', error);
			this.showError('Failed to load tournament data');
		}
	}

	private async handleStartTournament(): Promise<void> {
		console.log('handleStartTournament called');
		console.log('context:', this.context);
		console.log('tournament:', this.tournament);

		if (!this.context || !this.tournament) {
			console.error('Missing context or tournament');
			return;
		}

		if (!confirm('Start the tournament? This will generate all matches and begin the competition.')) {
			console.log('User cancelled');
			return;
		}

		try {
			console.log('Starting tournament:', this.tournamentId);
			this.showLoading('Starting tournament...');

			const response = await this.context.apiService.post(`/tournament/tournaments/${this.tournamentId}/start`);
			console.log('Start tournament response:', response);

			await this.loadTournamentData();

			const gameMode = this.tournament.game_mode || 'local';

			// For remote tournaments, just reload to show bracket - don't auto-navigate
			if (gameMode === 'remote') {
				this.logger.info('Remote tournament started, showing bracket');

				// Reload data
				await this.loadTournamentData();

				// Re-render the entire view
				if (this.element) {
					this.element.innerHTML = `
            ${this.renderTournamentControls()}
            ${this.renderBracket()}
            ${this.renderParticipantsList()}
          `;

					// Re-attach event listeners
					this.attachEventListeners();
				}
			} else {
				// For local/AI, navigate to first match automatically
				if (this.matches.length > 0) {
					const firstMatch = this.matches[0];

					this.logger.info('Navigating to first match:', { matchId: firstMatch.id, gameMode });

					if (this.context.router) {
						this.context.router.navigate(`/tournament-match?match=${firstMatch.id}&type=${gameMode}`);
					}
				} else {
					this.showError('No matches generated');
				}
			}
		} catch (error: any) {
			this.logger.error('Failed to start tournament:', error);
			this.showError(error.message || 'Failed to start tournament');
		}
	}

	private async handlePlayMatch(event: Event, gameType: 'local' | 'remote' | 'ai'): Promise<void> {
		const btn = event.target as HTMLButtonElement;
		const matchId = parseInt(btn.dataset.matchId || '0');

		if (!matchId || !this.context) return;

		this.logger.info(`Starting ${gameType} match:`, matchId);

		// Navigate based on game type
		if (this.context.router) {
			if (gameType === 'remote') {
				// For remote matches, use the game-room (WebSocket multiplayer)
				this.context.router.navigate(`/game-room?match=${matchId}&type=${gameType}`);
			} else {
				// For local and AI matches, use the tournament-match view
				this.context.router.navigate(`/tournament-match?match=${matchId}&type=${gameType}`);
			}
		}
	}

	private handleBack(): void {
		if (this.context?.router) {
			this.context.router.navigate('/tournament');
		}
	}

	private startAutoRefresh(): void {
		// Refresh every 5 seconds if tournament is in progress
		if (this.tournament?.status === 'in_progress') {
			this.refreshInterval = window.setInterval(async () => {
				try {
					// Only refresh if element still exists and is in DOM
					if (this.element && document.contains(this.element)) {
						await this.loadTournamentData();
						await this.refreshView();
					} else {
						// Element no longer in DOM, stop refreshing
						if (this.refreshInterval) {
							clearInterval(this.refreshInterval);
							this.refreshInterval = null;
						}
					}
				} catch (error) {
					this.logger.error('Auto-refresh failed:', error);
					// Don't stop refreshing on single failure, but log it
				}
			}, 5000);
		}
	}

	private async refreshView(): Promise<void> {
		if (!this.element) return;

		// Check if user explicitly wants to view bracket
		const urlParams = new URLSearchParams(window.location.search);
		const forceView = urlParams.get('view') === 'bracket';

		// Only redirect if tournament completed AND user didn't explicitly request bracket view
		if (this.tournament?.status === 'completed' && !forceView) {
			this.logger.info('Tournament completed, redirecting to winner page');
			if (this.context?.router) {
				this.context.router.navigate(`/tournament-winner?tournament=${this.tournamentId}`);
				return;
			}
		}

		// Update individual sections more reliably
		this.updateBracketSection();
		this.updateControlsSection();
		this.updateParticipantsSection();

		// Re-attach event listeners
		this.attachEventListeners();
	}

	private updateBracketSection(): void {
		const bracketContainer = this.element?.querySelector('.bracket-container');
		if (bracketContainer) {
			// Create a temporary element to render the bracket content
			const tempDiv = document.createElement('div');
			tempDiv.innerHTML = this.renderBracket();
			const newBracketContent = tempDiv.querySelector('.bracket-container');

			if (newBracketContent) {
				bracketContainer.innerHTML = newBracketContent.innerHTML;
			}
		}
	}

	private updateControlsSection(): void {
		const controlsContainer = this.element?.querySelector('.tournament-controls');
		if (controlsContainer) {
			// Create a temporary element to render the controls content
			const tempDiv = document.createElement('div');
			tempDiv.innerHTML = this.renderTournamentControls();
			const newControlsContent = tempDiv.querySelector('.tournament-controls');

			if (newControlsContent) {
				controlsContainer.innerHTML = newControlsContent.innerHTML;
			}
		}
	}

	private updateParticipantsSection(): void {
		const participantsContainer = this.element?.querySelector('.participants-panel');
		if (participantsContainer) {
			// Create a temporary element to render the participants content
			const tempDiv = document.createElement('div');
			tempDiv.innerHTML = this.renderParticipantsList();
			const newParticipantsContent = tempDiv.querySelector('.participants-panel');

			if (newParticipantsContent) {
				participantsContainer.innerHTML = newParticipantsContent.innerHTML;
			}
		}
	}

	private showLoading(message: string): void {
		const existing = document.querySelector('.notification');
		if (existing) existing.remove();

		const notification = document.createElement('div');
		notification.className = 'notification notification-info';
		notification.textContent = message;
		document.body.appendChild(notification);
	}

	private showSuccess(message: string): void {
		const existing = document.querySelector('.notification');
		if (existing) existing.remove();

		const notification = document.createElement('div');
		notification.className = 'notification notification-success';
		notification.textContent = message;
		document.body.appendChild(notification);

		setTimeout(() => notification.remove(), 3000);
	}

	private showError(message: string): void {
		const existing = document.querySelector('.notification');
		if (existing) existing.remove();

		const notification = document.createElement('div');
		notification.className = 'notification notification-error';
		notification.textContent = message;
		document.body.appendChild(notification);

		setTimeout(() => notification.remove(), 5000);
	}

	private escapeHtml(text: string): string {
		const div = document.createElement('div');
		div.textContent = text;
		return div.innerHTML;
	}

	public destroy(): void {
		if (this.refreshInterval) {
			clearInterval(this.refreshInterval);
			this.refreshInterval = null;
		}
		this.element = null;
		this.context = null;
	}
}
