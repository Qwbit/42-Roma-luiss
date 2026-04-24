/**
 * Home View - Landing page with tournament join
 */

import { Logger } from '../utils/logger.js';
import { ApiService } from '../services/api.js';
import type { ViewContext } from '../types/app-context.js';

const TOURNAMENT_REFRESH_INTERVAL = 30000;

export class HomeView {
  private logger: Logger;
  private apiService: ApiService;
  private element: HTMLElement | null = null;
  private context: ViewContext | null = null;
  private updateIntervalId: number | null = null;
  private authSubscription: (() => void) | null = null;

  constructor() {
    this.logger = new Logger('HomeView');
    this.apiService = new ApiService();
  }

  public setContext(context: ViewContext): void {
    this.context = context;

    const token = context.authStore.getToken();
    if (token) {
      this.apiService.setAuthToken(token);
    } else {
      this.apiService.clearAuthToken();
    }

    this.authSubscription?.();
    this.authSubscription = context.authStore.onAuthChange((user) => {
      const currentToken = context.authStore.getToken();
      if (currentToken) {
        this.apiService.setAuthToken(currentToken);
      } else {
        this.apiService.clearAuthToken();
      }

      if (!user && this.element) {
        const aliasInput = this.element.querySelector('#alias') as HTMLInputElement | null;
        aliasInput?.classList.remove('valid', 'invalid');
      }
    });
  }

  public async render(): Promise<HTMLElement> {
    this.element = document.createElement('div');
    this.element.className = 'home-view';

    this.element.innerHTML = `
      <div class="hero-section">
        <div class="hero-content">
          <h1 class="hero-title">🏓 ft_transcendence</h1>
          <p class="hero-subtitle">The Mighty Pong Contest</p>
          <p class="hero-description">
            Experience the classic 1972 Pong game with modern multiplayer features.
            Play locally, remotely, or challenge our AI opponent!
          </p>
          <div class="hero-actions">
            <button class="btn btn-primary btn-large" id="view-tournaments-btn">
              🏆 View All Tournaments
            </button>
            <button class="btn btn-secondary btn-large" id="quick-play-btn">
              🎮 Quick Play
            </button>
          </div>
        </div>
      </div>

      <div class="main-content">
        <div class="tournament-section">
          <h2>🏆 Tournaments</h2>
          <p style="text-align: center; font-size: 1.1rem; margin-bottom: 1.5rem;">
            Create or join tournaments, compete with other players, and climb the rankings!
          </p>
          <div style="text-align: center;">
            <button class="btn btn-primary" id="browse-tournaments-btn">
              Browse All Tournaments
            </button>
          </div>
        </div>

        <div class="tournament-section" style="display: none;">
          <h2>🏆 Legacy Tournament System</h2>
          <div id="tournament-info" class="tournament-info">
            <div class="loading">Loading tournament information...</div>
          </div>

          <div class="join-section">
            <h3>Join the Tournament</h3>
            <form id="join-form" class="join-form">
              <div class="form-group">
                <label for="alias">Your Alias:</label>
                <input
                  type="text"
                  id="alias"
                  name="alias"
                  placeholder="Enter your tournament alias"
                  pattern="[A-Za-z0-9_//-]{2,20}"
                  title="2-20 characters, letters, numbers, underscore, and dash only"
                  required
                >
                <small class="form-help">2-20 characters, letters, numbers, underscore, and dash only</small>
              </div>
              <button type="submit" class="btn btn-primary">Join Tournament</button>
            </form>
          </div>
        </div>

        <div class="game-modes">
          <h2>🎮 Game Modes</h2>
          <div class="modes-grid">
            <div class="mode-card">
              <h3>🏠 Local Play</h3>
              <p>Two players on the same keyboard</p>
              <p class="controls">Player 1: W/S keys | Player 2: Arrow keys</p>
              <button class="btn btn-secondary" data-route="/play?mode=local">
                Play Local
              </button>
            </div>

            <div class="mode-card">
              <h3>🌐 Remote Play</h3>
              <p>Play against friends online</p>
              <p class="controls">Real-time multiplayer with lag compensation</p>
              <button class="btn btn-secondary" data-route="/play?mode=remote">
                Play Remote
              </button>
            </div>

            <div class="mode-card">
              <h3>🤖 AI Opponent</h3>
              <p>Challenge our intelligent AI</p>
              <p class="controls">AI refreshes every 1 second, no A* algorithm</p>
              <button class="btn btn-secondary" data-route="/play?mode=ai">
                Play vs AI
              </button>
            </div>
          </div>
        </div>

        <div class="features-section">
          <h2>✨ Features</h2>
          <div class="features-grid">
            <div class="feature-item">
              <h4>🔒 Secure Authentication</h4>
              <p>Register with email or use OAuth (GitHub/Google)</p>
            </div>
            <div class="feature-item">
              <h4>👥 Social Features</h4>
              <p>Add friends, see online status, track statistics</p>
            </div>
            <div class="feature-item">
              <h4>📊 Match History</h4>
              <p>Detailed game statistics and match records</p>
            </div>
            <div class="feature-item">
              <h4>🏆 Tournament System</h4>
              <p>Organized brackets with matchmaking</p>
            </div>
            <div class="feature-item">
              <h4>⚡ Real-time Play</h4>
              <p>WebSocket-based multiplayer with reconnection</p>
            </div>
            <div class="feature-item">
              <h4>🎯 Authentic Physics</h4>
              <p>True to the original 1972 Pong experience</p>
            </div>
          </div>
        </div>
      </div>

      ${!this.context?.authStore.isAuthenticated() ? `
      <div class="auth-section">
        <h3>🔐 Account Features</h3>
        <p>Create an account to access advanced features:</p>
        <div class="auth-buttons">
          <button class="btn btn-outline" data-route="/login">
            Login
          </button>
          <button class="btn btn-primary" data-route="/register">
            Register
          </button>
        </div>
      </div>
      ` : ''}
    `;

    return this.element;
  }

  public async init(): Promise<void> {
    if (!this.element) return;

    try {
      // Setup hero buttons
      this.setupHeroButtons();

      // Load tournament information
      await this.loadTournamentInfo();

      // Setup form handler
      this.setupJoinForm();

      // Setup periodic updates
      this.startPeriodicUpdates();

    } catch (error) {
      this.logger.error('Failed to initialize home view:', error);
    }
  }

  private setupHeroButtons(): void {
    const viewTournamentsBtn = this.element?.querySelector('#view-tournaments-btn');
    const quickPlayBtn = this.element?.querySelector('#quick-play-btn');
    const browseTournamentsBtn = this.element?.querySelector('#browse-tournaments-btn');

    if (viewTournamentsBtn) {
      viewTournamentsBtn.addEventListener('click', () => {
        this.context?.router.navigate('/tournament').catch((error) => {
          this.logger.error('Failed to navigate to tournaments', error);
        });
      });
    }

    if (quickPlayBtn) {
      quickPlayBtn.addEventListener('click', () => {
        this.context?.router.navigate('/play').catch((error) => {
          this.logger.error('Failed to navigate to play', error);
        });
      });
    }

    if (browseTournamentsBtn) {
      browseTournamentsBtn.addEventListener('click', () => {
        this.context?.router.navigate('/tournament').catch((error) => {
          this.logger.error('Failed to navigate to tournaments', error);
        });
      });
    }
  }

  private async loadTournamentInfo(): Promise<void> {
    const infoContainer = this.element?.querySelector('#tournament-info');
    if (!infoContainer) return;

    try {
      // Get current tournament info
      const response = await this.apiService.get('/tournament/current');
      const tournament = response.tournament;

      if (!tournament) {
        throw new Error('No tournament data received');
      }

      infoContainer.innerHTML = `
        <div class="tournament-details">
          <h4>${tournament.name}</h4>
          <div class="tournament-stats">
            <span class="stat">
              <strong>${tournament.current_participants}</strong> / ${tournament.max_participants} players
            </span>
            <span class="stat status-${tournament.status}">
              Status: ${tournament.status.replace('_', ' ').toUpperCase()}
            </span>
          </div>
          ${tournament.status === 'in_progress' ? `
            <div class="current-match">
              <strong>Current Match:</strong> ${tournament.currentMatch || 'Loading...'}
            </div>
          ` : ''}
        </div>
      `;

      // Show/hide join form based on tournament status
      const joinSection = this.element?.querySelector('.join-section') as HTMLElement;
      if (joinSection) {
        if (tournament.status === 'open' && tournament.currentParticipants < tournament.maxParticipants) {
          joinSection.style.display = 'block';
        } else {
          joinSection.style.display = 'none';
        }
      }

    } catch (error) {
      this.logger.error('Failed to load tournament info:', error);
      infoContainer.innerHTML = `
        <div class="error-message">
          <p>⚠️ Unable to load tournament information</p>
          <button class="btn btn-small" onclick="location.reload()">Retry</button>
        </div>
      `;
    }
  }

  private setupJoinForm(): void {
    const form = this.element?.querySelector('#join-form') as HTMLFormElement;
    if (!form) return;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (!this.context?.authStore.isAuthenticated()) {
        this.showError('You need to be logged in to join the tournament.');
        this.context?.router.navigate('/login').catch((error) => {
          this.logger.error('Failed to redirect to login from home view', error);
        });
        return;
      }

      const aliasInput = form.querySelector('#alias') as HTMLInputElement;
      const alias = aliasInput?.value.trim() ?? '';

      const isValid = this.validateAlias(alias);
      if (!isValid) {
        this.showError('Please enter a valid alias (2-20 characters, letters, numbers, underscore, and dash).');
        return;
      }

      try {
        this.setFormLoading(true);

        // Legacy tournament system - redirecting to new system
        this.context?.router.navigate('/tournament').catch((error) => {
          this.logger.error('Failed to navigate to tournaments', error);
        });
        return;

        /* Legacy code - commented out
        const result = await this.apiService.joinTournament(alias);

        if (result.success) {
          this.logger.info('Successfully joined tournament:', result);
          this.showSuccess(`Successfully joined tournament as "${alias}"!`);

          window.setTimeout(() => {
            this.context?.router.navigate('/tournament').catch((error) => {
              this.logger.error('Failed to navigate to tournament view after join', error);
            });
          }, 2000);
        } else {
          this.showError(result.message || 'Failed to join tournament');
        }
        */

      } catch (error) {
        this.logger.error('Failed to join tournament:', error);
        this.showError(this.getErrorMessage(error));
      } finally {
        this.setFormLoading(false);
      }
    });

    const aliasInput = form.querySelector('#alias') as HTMLInputElement;
    if (aliasInput) {
      aliasInput.addEventListener('input', () => {
        this.validateAlias(aliasInput.value.trim());
      });
    }
  }

  private validateAlias(alias: string): boolean {
    const aliasInput = this.element?.querySelector('#alias') as HTMLInputElement;
    if (!aliasInput) return false;

    const isValid = alias.length >= 2 && alias.length <= 20 && /^[A-Za-z0-9_//-]+$/.test(alias);

    aliasInput.classList.toggle('invalid', !isValid && alias.length > 0);
    aliasInput.classList.toggle('valid', isValid);

    return isValid;
  }

  private setFormLoading(loading: boolean): void {
    const form = this.element?.querySelector('#join-form') as HTMLFormElement;
    const submitButton = form?.querySelector('button[type="submit"]') as HTMLButtonElement;

    if (submitButton) {
      submitButton.disabled = loading;
      submitButton.textContent = loading ? 'Joining...' : 'Join Tournament';
    }
  }

  private showError(message: string): void {
    this.showMessage(message, 'error');
  }

  private showSuccess(message: string): void {
    this.showMessage(message, 'success');
  }

  private showMessage(message: string, type: 'error' | 'success'): void {
    // Remove existing messages
    const existingMessage = this.element?.querySelector('.form-message');
    if (existingMessage) {
      existingMessage.remove();
    }

    const messageElement = document.createElement('div');
    messageElement.className = `form-message ${type}`;
    messageElement.textContent = message;

    const form = this.element?.querySelector('#join-form');
    if (form) {
      form.appendChild(messageElement);

      // Auto-remove after 5 seconds
      setTimeout(() => {
        if (messageElement.parentNode) {
          messageElement.remove();
        }
      }, 5000);
    }
  }

  private getErrorMessage(error: any): string {
    if (error.message) return error.message;
    if (error.error) return error.error;
    if (error.status === 409) return 'Alias already taken';
    if (error.status === 400) return 'Invalid alias format';
    return 'An unexpected error occurred';
  }

  private startPeriodicUpdates(): void {
    if (this.updateIntervalId !== null) {
      window.clearInterval(this.updateIntervalId);
    }

    this.updateIntervalId = window.setInterval(async () => {
      if (!this.element || !document.contains(this.element)) {
        this.stopPeriodicUpdates();
        return;
      }

      await this.loadTournamentInfo();
    }, TOURNAMENT_REFRESH_INTERVAL);
  }

  private stopPeriodicUpdates(): void {
    if (this.updateIntervalId !== null) {
      window.clearInterval(this.updateIntervalId);
      this.updateIntervalId = null;
    }
  }

  public destroy(): void {
    this.stopPeriodicUpdates();
    this.authSubscription?.();
    this.authSubscription = null;
    this.element = null;
    this.context = null;
  }
}
