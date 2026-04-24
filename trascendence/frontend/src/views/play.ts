/**
 * Play View - Pong Game Interface
 */

import { Logger } from '../utils/logger.js';
import { GameEngine } from '../game/engine.js';
import { WebSocketService } from '../services/websocket.js';
import type { ViewContext } from '../types/app-context.js';

export class PlayView {
  private logger: Logger;
  private element: HTMLElement | null = null;
  private gameEngine: GameEngine | null = null;
  private wsService: WebSocketService | null = null;
  private gameMode: 'local' | 'remote' | 'ai' = 'local';
  private aiDifficulty: 'easy' | 'medium' | 'hard' = 'medium';
  private context: ViewContext | null = null;
  private userDisplayName: string = 'You';

  constructor() {
    this.logger = new Logger('PlayView');
  }

  public setContext(context: ViewContext): void {
    this.context = context;
  }

  public async render(): Promise<HTMLElement> {
    this.element = document.createElement('div');
    this.element.className = 'play-view';

    // Get game mode and difficulty from URL params
    const urlParams = new URLSearchParams(window.location.search);
    this.gameMode = (urlParams.get('mode') as any) || 'local';
    this.aiDifficulty = (urlParams.get('difficulty') as any) || 'medium';

    // Fetch user display name early if logged in
    if (this.context?.authStore.isAuthenticated()) {
      await this.fetchUserDisplayName();
    }

    this.element.innerHTML = `
      <div class="game-container">
        <div class="game-header">
          <h1>🏓 Pong Game</h1>
          <div class="game-mode">Mode: ${this.gameMode.toUpperCase()}${this.gameMode === 'ai' ? ` (${this.aiDifficulty.toUpperCase()})` : ''}</div>
          ${this.gameMode === 'ai' ? `
            <div class="difficulty-controls">
              <label>AI Difficulty:</label>
              <button id="difficulty-easy" class="difficulty-btn ${this.aiDifficulty === 'easy' ? 'active' : ''}">Easy</button>
              <button id="difficulty-medium" class="difficulty-btn ${this.aiDifficulty === 'medium' ? 'active' : ''}">Medium</button>
              <button id="difficulty-hard" class="difficulty-btn ${this.aiDifficulty === 'hard' ? 'active' : ''}">Hard</button>
            </div>
          ` : ''}
        </div>

        <div class="game-info">
          <div class="game-stat">
            <span class="label">${this.gameMode === 'ai' ? 'AI' : (this.context?.authStore.isAuthenticated() ? this.escapeHtml(this.userDisplayName) : 'Player 1')}:</span>
            <span id="score1" class="score">0</span>
          </div>
          <div class="game-stat">
            <span class="label">${this.gameMode === 'ai' ? this.escapeHtml(this.userDisplayName) : (this.context?.authStore.isAuthenticated() ? 'Guest' : 'Player 2')}:</span>
            <span id="score2" class="score">0</span>
          </div>
          <div class="game-stat">
            <span class="label">Status:</span>
            <span id="game-status" class="status">Loading...</span>
          </div>
        </div>

        <div class="canvas-container">
          <canvas id="game-canvas" width="800" height="400"></canvas>
        </div>

        <div class="game-controls">
          <div class="controls-info">
            ${this.getControlsInfo()}
          </div>
          <div class="game-buttons">
            <button id="start-game" class="btn btn-primary">Start Game</button>
            <button id="pause-game" class="btn btn-secondary" disabled>Pause</button>
            <button id="quit-game" class="btn btn-outline">Quit</button>
          </div>
        </div>

        <div id="connection-status" class="connection-status" style="display: none;">
          <span class="status-indicator"></span>
          <span class="status-text">Connecting...</span>
        </div>
      </div>
    `;

    return this.element;
  }

  public async init(): Promise<void> {
    if (!this.element) return;

    try {
      // Redirect to lobby for remote mode
      if (this.gameMode === 'remote') {
        this.logger.info('Remote mode selected, redirecting to lobby');
        this.context?.router.navigate('/lobby').catch((error) => {
          this.logger.error('Failed to redirect to lobby', error);
        });
        return;
      }

      // Check authentication for AI mode (if needed)
      if (this.gameMode === 'ai' && !this.context?.authStore.isAuthenticated()) {
        this.showError('Please log in to play against AI.');
        this.context?.router.navigate('/login').catch((error) => {
          this.logger.error('Failed to redirect to login from play view', error);
        });
        return;
      }

      // Fetch user display name if logged in
      if (this.context?.authStore.isAuthenticated()) {
        await this.fetchUserDisplayName();
      }

      // Update player labels with display name
      this.updatePlayerLabels();

      const canvas = this.element.querySelector('#game-canvas') as HTMLCanvasElement;
      if (!canvas) {
        throw new Error('Game canvas not found');
      }

      // Initialize game engine
      this.gameEngine = new GameEngine(canvas, {
        gameMode: this.gameMode,
        paddleSpeed: 5, // Uniform speed as per requirements
        ballSpeed: 3,
        winningScore: 11
      });

      // Setup event handlers
      this.setupEventHandlers();

      // Setup game mode specific initialization
      await this.initializeGameMode();

      this.logger.info(`Play view initialized with mode: ${this.gameMode}`);

    } catch (error) {
      this.logger.error('Failed to initialize play view:', error);
      this.showError('Failed to initialize game');
    }
  }

  private getControlsInfo(): string {
    switch (this.gameMode) {
      case 'local':
        return `
          <div class="controls-section">
            <h4>Player 1 Controls:</h4>
            <p>W - Move Up | S - Move Down</p>
            <p><small>💡 Hold keys for continuous movement with acceleration</small></p>
          </div>
          <div class="controls-section">
            <h4>Player 2 Controls:</h4>
            <p>↑ - Move Up | ↓ - Move Down</p>
            <p><small>💡 Longer you hold, faster the paddle moves</small></p>
          </div>
          <div class="controls-section">
            <p>SPACE - Pause/Resume</p>
          </div>
        `;
      case 'remote':
        return `
          <div class="controls-section">
            <h4>Your Controls:</h4>
            <p>↑ - Move Up | ↓ - Move Down | WASD also works</p>
            <p><small>💡 Smooth acceleration - hold for faster movement</small></p>
            <p>SPACE - Pause/Resume</p>
          </div>
        `;
      case 'ai':
        return `
          <div class="controls-section">
            <h4>Your Controls (Right Paddle):</h4>
            <p>↑ - Move Up | ↓ - Move Down | WASD also works</p>
            <p><small>💡 Progressive speed - hold longer for maximum velocity</small></p>
            <p>SPACE - Pause/Resume</p>
          </div>
          <div class="controls-section">
            <h4>AI Opponent (Left Paddle):</h4>
            <p>🤖 AI updates its strategy once per second</p>
            <p>🎯 Predicts ball trajectory with human-like imperfection</p>
            <p>⚡ Same paddle speed as human players</p>
          </div>
        `;
      default:
        return '<p>Game controls will appear here</p>';
    }
  }

  private setupEventHandlers(): void {
    if (!this.element || !this.gameEngine) return;

    const startBtn = this.element.querySelector('#start-game') as HTMLButtonElement;
    const pauseBtn = this.element.querySelector('#pause-game') as HTMLButtonElement;
    const quitBtn = this.element.querySelector('#quit-game') as HTMLButtonElement;

    startBtn.addEventListener('click', () => this.startGame());
    pauseBtn.addEventListener('click', () => this.togglePause());
    quitBtn.addEventListener('click', () => this.quitGame());

    // Difficulty controls (only for AI mode)
    if (this.gameMode === 'ai') {
      const easyBtn = this.element.querySelector('#difficulty-easy') as HTMLButtonElement;
      const mediumBtn = this.element.querySelector('#difficulty-medium') as HTMLButtonElement;
      const hardBtn = this.element.querySelector('#difficulty-hard') as HTMLButtonElement;

      if (easyBtn) {
        easyBtn.addEventListener('click', () => this.changeDifficulty('easy'));
      }
      if (mediumBtn) {
        mediumBtn.addEventListener('click', () => this.changeDifficulty('medium'));
      }
      if (hardBtn) {
        hardBtn.addEventListener('click', () => this.changeDifficulty('hard'));
      }
    }

    // Game engine event handlers
    this.gameEngine.onScore((score) => {
      this.updateScore(score);
    });

    this.gameEngine.onGameEnd((winner) => {
      this.handleGameEnd(winner);
    });

    this.gameEngine.onStateChange((state) => {
      this.updateGameStatus(state.gameStatus);
    });
  }

  private async initializeGameMode(): Promise<void> {
    switch (this.gameMode) {
      case 'remote':
        await this.initializeRemoteGame();
        break;
      case 'ai':
        await this.initializeAIGame();
        break;
      case 'local':
      default:
        // Local game doesn't need special initialization
        this.updateGameStatus('ready');
        break;
    }
  }

  private async initializeRemoteGame(): Promise<void> {
    try {
      this.showConnectionStatus('Connecting to game server...');

      this.wsService = new WebSocketService();

      this.wsService.onConnect(() => {
        this.showConnectionStatus('Connected', 'connected');
      });

      this.wsService.onDisconnect(() => {
        this.showConnectionStatus('Disconnected', 'disconnected');
      });

      this.wsService.onError((error) => {
        this.showConnectionStatus('Connection error', 'error');
        this.logger.error('WebSocket error:', error);
      });

      await this.wsService.connect();

    } catch (error) {
      this.logger.error('Failed to initialize remote game:', error);
      this.showError('Failed to connect to game server');
    }
  }

  private async initializeAIGame(): Promise<void> {
    try {
      // Enable AI opponent (paddle 1 = left paddle) with selected difficulty
      if (this.gameEngine) {
        this.gameEngine.enableAI(1, this.aiDifficulty);
        this.updateGameStatus(`AI opponent ready (${this.aiDifficulty.toUpperCase()})`);
        this.logger.info(`AI opponent initialized for paddle 1 with difficulty: ${this.aiDifficulty}`);
      }

    } catch (error) {
      this.logger.error('Failed to initialize AI game:', error);
      this.showError('Failed to initialize AI opponent');
    }
  }

  private async startGame(): Promise<void> {
    if (!this.gameEngine) return;

    try {
      const roomId = this.generateRoomId();
      await this.gameEngine.startGame(roomId);

      const startBtn = this.element?.querySelector('#start-game') as HTMLButtonElement;
      const pauseBtn = this.element?.querySelector('#pause-game') as HTMLButtonElement;

      if (startBtn) startBtn.disabled = true;
      if (pauseBtn) pauseBtn.disabled = false;

      this.updateGameStatus('playing');

    } catch (error) {
      this.logger.error('Failed to start game:', error);
      this.showError('Failed to start game');
    }
  }

  private togglePause(): void {
    if (!this.gameEngine) return;

    const state = this.gameEngine.getState();
    if (state.gameStatus === 'playing') {
      this.gameEngine.pause();
      this.updateGameStatus('paused');
    } else if (state.gameStatus === 'paused') {
      this.gameEngine.resume();
      this.updateGameStatus('playing');
    }
  }

  private quitGame(): void {
    if (this.gameEngine) {
      this.gameEngine.stop();
    }

    // Navigate to home using router
    this.context?.router.navigate('/').catch((error) => {
      this.logger.error('Failed to navigate to home', error);
    });
  }

  private updateScore(score: { player1: number; player2: number }): void {
    const score1Element = this.element?.querySelector('#score1');
    const score2Element = this.element?.querySelector('#score2');

    if (score1Element) score1Element.textContent = score.player1.toString();
    if (score2Element) score2Element.textContent = score.player2.toString();
  }

  private updateGameStatus(status: string): void {
    const statusElement = this.element?.querySelector('#game-status');
    if (statusElement) {
      statusElement.textContent = status.charAt(0).toUpperCase() + status.slice(1);
    }
  }

  private async handleGameEnd(winner: string): Promise<void> {
    this.updateGameStatus('finished');

    const startBtn = this.element?.querySelector('#start-game') as HTMLButtonElement;
    const pauseBtn = this.element?.querySelector('#pause-game') as HTMLButtonElement;

    if (startBtn) startBtn.disabled = false;
    if (pauseBtn) pauseBtn.disabled = true;

    // Get final score from game engine
    const gameState = this.gameEngine?.getState();
    const finalScore = gameState ? {
      player1: gameState.score.player1,
      player2: gameState.score.player2
    } : { player1: 0, player2: 0 };

    // Save match results to database if user is logged in
    await this.saveMatchResults(winner, finalScore);

    // Show winner screen
    this.showWinnerScreen({
      winner,
      finalScore,
      matchId: 'local_game'
    });
  }

  private async saveMatchResults(winner: string, finalScore: { player1: number; player2: number }): Promise<void> {
    // Only save if user is authenticated
    if (!this.context?.authStore.isAuthenticated() || !this.context?.apiService) {
      this.logger.info('User not authenticated, skipping match result save');
      return;
    }

    try {
      const currentUser = await this.context.apiService.getCurrentUser();
      if (!currentUser || !currentUser.user) {
        this.logger.warn('Could not get current user info');
        return;
      }

      const userId = currentUser.user.id.toString();

      // Determine opponent type and scores based on game mode
      let opponentType: 'human' | 'ai' | 'local';
      let opponentAlias: string;
      let userScore: number;
      let opponentScore: number;
      let result: 'win' | 'loss';

      if (this.gameMode === 'ai') {
        opponentType = 'ai';
        opponentAlias = 'AI';
        // In AI mode, user is always player2 (right paddle)
        userScore = finalScore.player2;
        opponentScore = finalScore.player1;
        result = winner === 'player2' ? 'win' : 'loss';
      } else if (this.gameMode === 'local') {
        opponentType = 'human'; // Local opponent is human
        opponentAlias = 'Guest';
        // In local mode, user is player1 (left paddle)
        userScore = finalScore.player1;
        opponentScore = finalScore.player2;
        result = winner === 'player1' ? 'win' : 'loss';
      } else {
        // Remote mode - don't save here, it's handled by game-svc
        return;
      }

      this.logger.info('Saving match result:', { userId, opponentType, opponentAlias, userScore, opponentScore, result });

      // Save match result via API (same format as game-svc uses)
      const response = await this.context.apiService.post('/users/matches', {
        userId,
        opponentId: null,
        opponentType,
        opponentAlias,
        userScore,
        opponentScore,
        result,
        duration: 0
      });

      this.logger.info('Match result saved successfully:', response);
      this.showMessage('Match saved to history!', 'success');
    } catch (error: any) {
      this.logger.error('Failed to save match result:', error);
      this.showMessage(`Failed to save match: ${error.message || error}`, 'error');
    }
  }

  private showConnectionStatus(message: string, status: 'connecting' | 'connected' | 'disconnected' | 'error' = 'connecting'): void {
    const statusElement = this.element?.querySelector('#connection-status');
    const textElement = this.element?.querySelector('.status-text');
    const indicatorElement = this.element?.querySelector('.status-indicator');

    if (statusElement && textElement && indicatorElement) {
      (statusElement as HTMLElement).style.display = 'flex';
      textElement.textContent = message;
      indicatorElement.className = `status-indicator ${status}`;
    }
  }

  private showError(message: string): void {
    this.showMessage(message, 'error');
  }

  private showMessage(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    // Remove existing messages
    const existing = this.element?.querySelector('.game-message');
    if (existing) existing.remove();

    const messageElement = document.createElement('div');
    messageElement.className = `game-message ${type}`;
    messageElement.textContent = message;

    const container = this.element?.querySelector('.game-container');
    if (container) {
      container.appendChild(messageElement);

      // Auto-remove after 5 seconds
      setTimeout(() => {
        if (messageElement.parentNode) {
          messageElement.remove();
        }
      }, 5000);
    }
  }

  private showWinnerScreen(matchResult: any): void {
    // Determine winner display name based on game mode
    let winnerDisplayName = matchResult.winner;
    let player1Label = 'Player 1';
    let player2Label = 'Player 2';

    if (this.gameMode === 'ai') {
      player1Label = 'AI';
      player2Label = this.userDisplayName;
      if (matchResult.winner === 'player1') {
        winnerDisplayName = 'AI';
      } else if (matchResult.winner === 'player2') {
        winnerDisplayName = this.userDisplayName;
      }
    } else if (this.gameMode === 'local') {
      // In local mode, show user's name for Player 1 if logged in
      if (this.context?.authStore.isAuthenticated()) {
        player1Label = this.userDisplayName;
        player2Label = 'Guest';
        if (matchResult.winner === 'player1') {
          winnerDisplayName = this.userDisplayName;
        } else {
          winnerDisplayName = 'Guest';
        }
      } else {
        winnerDisplayName = matchResult.winner === 'player1' ? 'Player 1' : 'Player 2';
      }
    }

    // Create winner screen overlay
    const winnerOverlay = document.createElement('div');
    winnerOverlay.className = 'winner-overlay';
    winnerOverlay.innerHTML = `
      <div class="winner-screen">
        <div class="winner-celebration">
          <div class="trophy-icon">🏆</div>
          <h1 class="winner-title">Game Over!</h1>
          <h2 class="winner-name">${this.escapeHtml(winnerDisplayName)} Wins!</h2>
        </div>

        <div class="final-score">
          <h3>Final Score</h3>
          <div class="score-display">
            <div class="player-score">
              <span class="player-label">${this.escapeHtml(player1Label)}</span>
              <span class="score-value">${matchResult.finalScore.player1}</span>
            </div>
            <div class="score-separator">-</div>
            <div class="player-score">
              <span class="player-label">${this.escapeHtml(player2Label)}</span>
              <span class="score-value">${matchResult.finalScore.player2}</span>
            </div>
          </div>
        </div>

        <div class="winner-actions">
          <button id="play-again-btn" class="btn btn-primary">Play Again</button>
          <button id="back-to-menu-btn" class="btn btn-outline">Back to Menu</button>
        </div>
      </div>
    `;

    // Add styles for the winner screen
    const style = document.createElement('style');
    style.textContent = `
      .winner-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
        animation: fadeIn 0.5s ease-in;
      }

      .winner-screen {
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        border: 2px solid #00ffff;
        border-radius: 20px;
        padding: 40px;
        text-align: center;
        max-width: 500px;
        width: 90%;
        box-shadow: 0 0 30px rgba(0, 255, 255, 0.3);
        animation: slideIn 0.5s ease-out;
      }

      .winner-celebration .trophy-icon {
        font-size: 4rem;
        margin-bottom: 20px;
        animation: bounce 2s infinite;
      }

      .winner-title {
        color: #00ffff;
        font-size: 2.5rem;
        margin-bottom: 10px;
        text-shadow: 0 0 10px rgba(0, 255, 255, 0.5);
      }

      .winner-name {
        color: #ffd700;
        font-size: 2rem;
        margin-bottom: 30px;
        text-shadow: 0 0 10px rgba(255, 215, 0, 0.5);
      }

      .final-score h3 {
        color: #fff;
        margin-bottom: 20px;
        font-size: 1.5rem;
      }

      .score-display {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 20px;
        margin-bottom: 30px;
      }

      .player-score {
        display: flex;
        flex-direction: column;
        align-items: center;
      }

      .player-label {
        color: #ccc;
        font-size: 1rem;
        margin-bottom: 5px;
      }

      .score-value {
        color: #00ffff;
        font-size: 2rem;
        font-weight: bold;
      }

      .score-separator {
        color: #fff;
        font-size: 2rem;
        font-weight: bold;
      }

      .winner-actions {
        display: flex;
        gap: 20px;
        justify-content: center;
      }

      .winner-actions .btn {
        padding: 12px 24px;
        font-size: 1.1rem;
        min-width: 140px;
      }

      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }

      @keyframes slideIn {
        from { transform: translateY(-50px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
      }

      @keyframes bounce {
        0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
        40% { transform: translateY(-10px); }
        60% { transform: translateY(-5px); }
      }
    `;

    document.head.appendChild(style);
    document.body.appendChild(winnerOverlay);

    // Add event listeners
    const playAgainBtn = winnerOverlay.querySelector('#play-again-btn') as HTMLButtonElement;
    const backToMenuBtn = winnerOverlay.querySelector('#back-to-menu-btn') as HTMLButtonElement;

    playAgainBtn?.addEventListener('click', () => {
      document.body.removeChild(winnerOverlay);
      document.head.removeChild(style);
      // Redirect to a new game in the same mode
      const currentMode = this.gameMode;
      const currentDifficulty = this.aiDifficulty;

      // Build URL with current game mode and difficulty
      let playUrl = `/play?mode=${currentMode}`;
      if (currentMode === 'ai') {
        playUrl += `&difficulty=${currentDifficulty}`;
      }

      // Navigate to new game
      this.context?.router.navigate(playUrl).catch((error) => {
        this.logger.error('Failed to navigate to new game', error);
      });
    });

    backToMenuBtn?.addEventListener('click', () => {
      document.body.removeChild(winnerOverlay);
      document.head.removeChild(style);
      this.context?.router.navigate('/').catch((error) => {
        this.logger.error('Failed to navigate to home', error);
      });
    });

    // Auto-close after 30 seconds
    setTimeout(() => {
      if (document.body.contains(winnerOverlay)) {
        document.body.removeChild(winnerOverlay);
        document.head.removeChild(style);
      }
    }, 30000);
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private generateRoomId(): string {
    return `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private changeDifficulty(difficulty: 'easy' | 'medium' | 'hard'): void {
    if (this.gameMode !== 'ai' || !this.gameEngine) return;

    this.aiDifficulty = difficulty;
    this.gameEngine.setAIDifficulty(difficulty);

    // Update UI
    const difficultyButtons = this.element?.querySelectorAll('.difficulty-btn');
    difficultyButtons?.forEach(btn => btn.classList.remove('active'));

    const activeBtn = this.element?.querySelector(`#difficulty-${difficulty}`);
    activeBtn?.classList.add('active');

    // Update game mode display
    const gameModeElement = this.element?.querySelector('.game-mode');
    if (gameModeElement) {
      gameModeElement.textContent = `Mode: ${this.gameMode.toUpperCase()} (${difficulty.toUpperCase()})`;
    }

    this.updateGameStatus(`AI difficulty changed to ${difficulty.toUpperCase()}`);
    this.logger.info(`AI difficulty changed to: ${difficulty}`);
  }

  private async fetchUserDisplayName(): Promise<void> {
    try {
      if (!this.context?.apiService) return;

      const response = await this.context.apiService.getCurrentUser();
      if (response && response.user && response.user.displayName) {
        this.userDisplayName = response.user.displayName;
        this.logger.info(`User display name fetched: ${this.userDisplayName}`);
      }
    } catch (error) {
      this.logger.warn('Failed to fetch user display name:', error);
      // Keep default "You" if fetch fails
    }
  }

  private updatePlayerLabels(): void {
    if (!this.element) return;

    if (this.gameMode === 'ai') {
      // Update Player 2 label in game info for AI mode
      const player2Label = this.element.querySelector('.game-info .game-stat:nth-child(2) .label');
      if (player2Label) {
        player2Label.textContent = `${this.userDisplayName}:`;
      }
    } else if (this.gameMode === 'local' && this.context?.authStore.isAuthenticated()) {
      // Update Player 1 label in game info for local mode
      const player1Label = this.element.querySelector('.game-info .game-stat:nth-child(1) .label');
      if (player1Label) {
        player1Label.textContent = `${this.userDisplayName}:`;
      }
    }
  }

  public destroy(): void {
    if (this.gameEngine) {
      this.gameEngine.destroy();
      this.gameEngine = null;
    }

    if (this.wsService) {
      this.wsService.disconnect();
      this.wsService = null;
    }

    this.context = null;
    this.element = null;
  }
}
