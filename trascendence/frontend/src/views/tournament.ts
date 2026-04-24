/**
 * Tournament View - Tournament list and management
 */

import { Logger } from '../utils/logger.js';
import type { ViewContext } from '../types/app-context.js';

interface Tournament {
  id: number;
  name: string;
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  max_participants: number;
  current_participants: number;
  created_by: number | null;
  created_by_name?: string;
  created_at: string;
}

interface TournamentParticipant {
  id: number;
  tournament_id: number;
  user_id: number | null;
  alias: string;
}

export class TournamentView {
  private logger: Logger;
  private element: HTMLElement | null = null;
  private context: ViewContext | null = null;
  private currentUser: any = null;
  private tournaments: Tournament[] = [];
  private participants: Map<number, TournamentParticipant[]> = new Map();

  constructor() {
    this.logger = new Logger('TournamentView');
  }

  public setContext(context: ViewContext): void {
    this.context = context;
  }

  public async render(): Promise<HTMLElement> {
    this.element = document.createElement('div');
    this.element.className = 'tournament-view';

    // Try to get current user
    const token = localStorage.getItem('auth_token');
    if (token && this.context) {
      try {
        const response = await this.context.apiService.getCurrentUser();
        this.currentUser = response.user || response;
        this.logger.info('Current user loaded:', this.currentUser);
      } catch (error) {
        this.logger.warn('Failed to get current user:', error);
        this.currentUser = null;
      }
    }

    await this.loadTournaments();

    this.element.innerHTML = `
      <div class="tournament-header">
        <h1>🏆 Tournaments</h1>
        ${this.currentUser ? `<p>Welcome, ${this.currentUser.displayName}</p>` : '<p>Please login to create tournaments</p>'}
      </div>

      ${this.currentUser ? this.renderCreateForm() : ''}

      <div class="tournament-list">
        <h2>Available Tournaments</h2>
        ${this.renderTournamentTable()}
      </div>
    `;

    return this.element;
  }

  public async init(): Promise<void> {
    if (!this.element) return;
    this.attachEventListeners();
  }

  private renderCreateForm(): string {
    return `
      <div class="create-tournament-form">
        <h2>Create New Tournament</h2>
        <form id="create-tournament-form">
          <div class="form-group">
            <label for="tournament-name">Tournament Name:</label>
            <input type="text" id="tournament-name" name="name" required minlength="3" maxlength="100" placeholder="Epic Pong Championship">
          </div>
          <div class="form-group">
            <label for="max-participants">Max Participants:</label>
            <select id="max-participants" name="maxParticipants" required>
              <option value="4">4 Players</option>
              <option value="8" selected>8 Players</option>
              <option value="16">16 Players</option>
            </select>
          </div>
          <div class="form-group">
            <label for="game-mode">Game Mode:</label>
            <select id="game-mode" name="gameMode" required>
              <option value="local" selected>🎮 Local (Same Keyboard)</option>
              <option value="remote">🌐 Remote (Multiplayer Online)</option>
            </select>
            <small class="form-help">
              Local: Players alternate on same keyboard<br>
              Remote: Online multiplayer matches
            </small>
          </div>

          <!-- Player Names Section (for Local/AI modes) -->
          <div id="player-names-section" style="display: none;">
            <h3>Player Names</h3>
            <div id="player-names-container"></div>
            <small class="form-help">Enter the names of all participants</small>
          </div>

          <button type="submit" class="btn btn-primary">Create Tournament</button>
        </form>
      </div>
    `;
  }

  private updateTournamentList(): void {
    const listContainer = this.element?.querySelector('.tournament-list');
    if (!listContainer) return;

    const html = `
      <h2>Available Tournaments</h2>
      ${this.renderTournamentTable()}
    `;
    listContainer.innerHTML = html;

    // Re-attach event listeners for new buttons
    this.element?.querySelectorAll('.view-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.handleViewTournament(e));
    });

    this.element?.querySelectorAll('.join-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.handleJoinTournament(e));
    });

    this.element?.querySelectorAll('.leave-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.handleLeaveTournament(e));
    });
  }

  private renderTournamentTable(): string {
    this.logger.info(`Rendering ${this.tournaments.length} tournaments`);

    if (this.tournaments.length === 0) {
      return '<p class="no-tournaments">No tournaments available. Create one to get started!</p>';
    }

    const rows = this.tournaments.map(tournament => {
      this.logger.debug('Rendering tournament:', tournament);
      const tournamentParticipants = this.participants.get(tournament.id) || [];
      const isParticipant = this.currentUser && tournamentParticipants.some(p => p.user_id === this.currentUser.id);
      const canJoin = this.currentUser && !isParticipant && tournament.status === 'open' &&
        tournament.current_participants < tournament.max_participants;
      const canLeave = this.currentUser && isParticipant && tournament.status === 'open';

      return `
        <tr data-tournament-id="${tournament.id}">
          <td>${this.escapeHtml(tournament.name)}</td>
          <td>${tournament.created_by_name || 'Anonymous'}</td>
          <td>${tournament.current_participants}/${tournament.max_participants}</td>
          <td><span class="status-badge status-${tournament.status}">${this.formatStatus(tournament.status)}</span></td>
          <td class="actions">
            <button class="btn btn-sm btn-primary view-btn" data-id="${tournament.id}">View</button>
            ${canJoin ? `<button class="btn btn-sm btn-success join-btn" data-id="${tournament.id}">Join</button>` : ''}
            ${canLeave ? `<button class="btn btn-sm btn-warning leave-btn" data-id="${tournament.id}">Leave</button>` : ''}
          </td>
        </tr>
      `;
    }).join('');

    return `
      <table class="tournament-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Created By</th>
            <th>Players</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    `;
  }

  private formatStatus(status: string): string {
    const statusMap: Record<string, string> = {
      'open': 'Waiting for Players',
      'in_progress': 'In Progress',
      'completed': 'Finished',
      'cancelled': 'Cancelled'
    };
    return statusMap[status] || status;
  }

  private attachEventListeners(): void {
    if (!this.element) return;

    // Create tournament form
    const createForm = this.element.querySelector('#create-tournament-form');
    if (createForm) {
      createForm.addEventListener('submit', (e) => this.handleCreateTournament(e));
    }

    // Game mode change handler
    const gameModeSelect = this.element.querySelector('#game-mode') as HTMLSelectElement;
    const maxParticipantsSelect = this.element.querySelector('#max-participants') as HTMLSelectElement;

    if (gameModeSelect && maxParticipantsSelect) {
      const updatePlayerNames = () => {
        const gameMode = gameModeSelect.value;
        const maxParticipants = parseInt(maxParticipantsSelect.value);
        this.updatePlayerNamesSection(gameMode, maxParticipants);
      };

      gameModeSelect.addEventListener('change', updatePlayerNames);
      maxParticipantsSelect.addEventListener('change', updatePlayerNames);

      // Initial update
      updatePlayerNames();
    }

    // Join buttons
    this.element.querySelectorAll('.join-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.handleJoinTournament(e));
    });

    // Leave buttons
    this.element.querySelectorAll('.leave-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.handleLeaveTournament(e));
    });

    // View buttons
    this.element.querySelectorAll('.view-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.handleViewTournament(e));
    });
  }

  private updatePlayerNamesSection(gameMode: string, maxParticipants: number): void {
    const section = this.element?.querySelector('#player-names-section') as HTMLElement;
    const container = this.element?.querySelector('#player-names-container');

    if (!section || !container) return;

    // Show section only for local mode
    if (gameMode === 'local') {
      section.style.display = 'block';

      // Generate input fields
      let html = '';
      for (let i = 1; i <= maxParticipants; i++) {
        html += `
          <div class="form-group">
            <label for="player-${i}">Player ${i}:</label>
            <input
              type="text"
              id="player-${i}"
              name="player${i}"
              required
              minlength="2"
              maxlength="20"
              placeholder="Player ${i} Name"
              pattern="[A-Za-z0-9_//-]{2,20}"
            >
          </div>
        `;
      }
      container.innerHTML = html;
    } else {
      section.style.display = 'none';
      container.innerHTML = '';
    }
  }

  private async loadTournaments(): Promise<void> {
    if (!this.context) {
      this.logger.warn('No context available');
      return;
    }

    try {
      this.logger.info('Loading tournaments...');
      const response = await this.context.apiService.getAllTournaments();
      this.logger.info('Tournaments response:', response);

      this.tournaments = response.tournaments || [];
      this.logger.info(`Loaded ${this.tournaments.length} tournaments`);

      // Load participants for each tournament
      for (const tournament of this.tournaments) {
        try {
          const details = await this.context.apiService.getTournament(tournament.id);
          this.participants.set(tournament.id, details.participants || []);
        } catch (error) {
          this.logger.error(`Failed to load participants for tournament ${tournament.id}:`, error);
          this.participants.set(tournament.id, []);
        }
      }
    } catch (error) {
      this.logger.error('Failed to load tournaments:', error);
      this.showError('Failed to load tournaments');
      this.tournaments = [];
    }
  }

  private async handleCreateTournament(event: Event): Promise<void> {
    event.preventDefault();

    if (!this.currentUser || !this.context) {
      this.showError('Please login to create tournaments');
      return;
    }

    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const name = formData.get('name') as string;
    const maxParticipants = parseInt(formData.get('maxParticipants') as string);
    const gameMode = formData.get('gameMode') as 'local' | 'ai' | 'remote';

    const userId = this.currentUser.id;
    if (!userId) {
      this.showError('User ID not found. Please login again.');
      return;
    }

    // Collect player names for local mode
    const playerNames: string[] = [];
    if (gameMode === 'local') {
      for (let i = 1; i <= maxParticipants; i++) {
        const playerName = formData.get(`player${i}`) as string;
        if (!playerName || playerName.trim() === '') {
          this.showError(`Please enter a name for Player ${i}`);
          return;
        }
        playerNames.push(playerName.trim());
      }

      // Check for duplicate names
      const uniqueNames = new Set(playerNames);
      if (uniqueNames.size !== playerNames.length) {
        this.showError('Player names must be unique');
        return;
      }
    }

    this.logger.info('Creating tournament:', { name, maxParticipants, gameMode, userId, playerNames });

    try {
      this.showLoading('Creating tournament...');

      // Create tournament
      const response = await this.context.apiService.createTournament(name, maxParticipants, userId, gameMode);
      const tournament = response.tournament;

      // For local mode, automatically add all players as anonymous participants
      if (gameMode === 'local') {
        for (const playerName of playerNames) {
          // Use null userId to create anonymous participants for local games
          await this.context.apiService.joinTournamentById(tournament.id, null, playerName);
        }
      } else if (gameMode === 'remote') {
        // For remote tournaments, don't auto-join the creator - they can join manually if they want to play
        this.logger.info('Remote tournament created - creator not auto-joined');
      }

      // Reload tournaments to get updated list
      await this.loadTournaments();

      // Update the tournament list without full re-render
      this.updateTournamentList();

      this.showSuccess('Tournament created successfully!');
      form.reset();

      // Reset player names section
      const gameModeSelect = form.querySelector('#game-mode') as HTMLSelectElement;
      const maxParticipantsSelect = form.querySelector('#max-participants') as HTMLSelectElement;
      if (gameModeSelect && maxParticipantsSelect) {
        this.updatePlayerNamesSection(gameModeSelect.value, parseInt(maxParticipantsSelect.value));
      }
    } catch (error: any) {
      this.logger.error('Failed to create tournament:', error);
      this.showError(error.message || 'Failed to create tournament');
    }
  }

  private async handleJoinTournament(event: Event): Promise<void> {
    event.preventDefault();

    if (!this.currentUser || !this.context) {
      this.showError('Please login to join tournaments');
      return;
    }

    const btn = event.target as HTMLButtonElement;
    const tournamentId = parseInt(btn.dataset.id || '0');

    this.logger.info('Joining tournament:', {
      tournamentId,
      userId: this.currentUser.id,
      displayName: this.currentUser.displayName,
      currentUser: this.currentUser
    });

    // Verify we have the required data
    if (!this.currentUser.id) {
      this.showError('User ID not found. Please login again.');
      return;
    }

    if (!this.currentUser.displayName) {
      this.showError('Display name not found. Please update your profile.');
      return;
    }

    try {
      this.showLoading('Joining tournament...');
      await this.context.apiService.joinTournamentById(
        tournamentId,
        this.currentUser.id,
        this.currentUser.displayName
      );

      // Reload data and update table
      await this.loadTournaments();
      this.updateTournamentList();

      this.showSuccess('Joined tournament successfully!');
    } catch (error: any) {
      this.logger.error('Failed to join tournament:', error);
      this.showError(error.message || 'Failed to join tournament');
    }
  }

  private async handleLeaveTournament(event: Event): Promise<void> {
    event.preventDefault();

    if (!this.currentUser || !this.context) {
      return;
    }

    const btn = event.target as HTMLButtonElement;
    const tournamentId = parseInt(btn.dataset.id || '0');

    if (!confirm('Are you sure you want to leave this tournament?')) {
      return;
    }

    try {
      this.showLoading('Leaving tournament...');
      await this.context.apiService.leaveTournamentById(tournamentId, this.currentUser.id);

      // Reload data and update table
      await this.loadTournaments();
      this.updateTournamentList();

      this.showSuccess('Left tournament successfully!');
    } catch (error: any) {
      this.logger.error('Failed to leave tournament:', error);
      this.showError(error.message || 'Failed to leave tournament');
    }
  }

  private handleViewTournament(event: Event): void {
    event.preventDefault();
    const btn = event.target as HTMLButtonElement;
    const tournamentId = parseInt(btn.dataset.id || '0');

    if (this.context?.router) {
      this.context.router.navigate(`/tournament/${tournamentId}`);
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
    this.element = null;
    this.context = null;
    this.currentUser = null;
    this.tournaments = [];
    this.participants.clear();
  }
}
