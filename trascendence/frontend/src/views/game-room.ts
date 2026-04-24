/**
 * Game Room View - Multiplayer Game Room
 * Synchronized Pong game with server-side physics
 */

import { Logger } from '../utils/logger.js';
import { WebSocketService } from '../services/websocket.js';
import type { ViewContext } from '../types/app-context.js';

interface GameState {
  ball: { x: number; y: number; vx: number; vy: number };
  paddle1: { x: number; y: number; width: number; height: number };
  paddle2: { x: number; y: number; width: number; height: number };
  score1: number;
  score2: number;
  gameStatus: 'waiting' | 'playing' | 'paused' | 'finished';
  width: number;
  height: number;
}

export class GameRoomView {
  private logger: Logger;
  private element: HTMLElement | null = null;
  private context: ViewContext | null = null;
  private wsService: WebSocketService | null = null;
  private roomId: string = '';
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private gameState: GameState | null = null;
  private playerId: string | null = null;
  private playerIndex: number = 0;
  private animationId: number | null = null;
  private inputState: { up: boolean; down: boolean } = { up: false, down: false };

  constructor() {
    this.logger = new Logger('GameRoomView');
  }

  public setContext(context: ViewContext): void {
    this.context = context;
  }

  private async validateTournamentMatchAccess(matchId: number): Promise<{ allowed: boolean; reason: string }> {
    if (!this.context) {
      this.logger.error('No context available for validation');
      return { allowed: false, reason: 'No context available' };
    }

    try {
      this.logger.info(`Validating access for tournament match ${matchId}`);

      // Get current user
      const currentUser = this.context.authStore.getUser();
      this.logger.info('Current user for validation:', currentUser);

      if (!currentUser) {
        this.logger.warn('No current user found');
        return { allowed: false, reason: 'Please login to join tournament matches' };
      }

      // Get match details
      this.logger.info(`Fetching match details for match ${matchId}`);
      const matchResponse = await this.context.apiService.getMatch(matchId);
      this.logger.info('Match response:', matchResponse);

      const match = matchResponse.match;

      if (!match) {
        this.logger.error('Match not found in response');
        return { allowed: false, reason: 'Match not found' };
      }

      this.logger.info('Match details:', {
        id: match.id,
        player1_alias: match.player1_alias,
        player2_alias: match.player2_alias,
        status: match.status
      });

      // Check if user is one of the players in this match
      const userDisplayName = currentUser.displayName;
      this.logger.info(`Checking if user "${userDisplayName}" is participant in match between "${match.player1_alias}" and "${match.player2_alias}"`);

      const isPlayer1 = match.player1_alias === userDisplayName;
      const isPlayer2 = match.player2_alias === userDisplayName;

      this.logger.info('Player check results:', { isPlayer1, isPlayer2 });

      if (!isPlayer1 && !isPlayer2) {
        this.logger.warn(`Access denied: User "${userDisplayName}" is not a participant`);
        return {
          allowed: false,
          reason: `This match is between ${match.player1_alias} and ${match.player2_alias}. You are not a participant.`
        };
      }

      // Check if match is in correct status
      if (match.status === 'completed') {
        this.logger.warn('Access denied: Match already completed');
        return { allowed: false, reason: 'This match has already been completed' };
      }

      if (match.status === 'cancelled') {
        this.logger.warn('Access denied: Match cancelled');
        return { allowed: false, reason: 'This match has been cancelled' };
      }

      this.logger.info('Access granted for tournament match');
      return { allowed: true, reason: '' };

    } catch (error) {
      this.logger.error('Failed to validate tournament match access:', error);
      return { allowed: false, reason: 'Failed to validate match access. Please try again.' };
    }
  }

  public async render(): Promise<HTMLElement> {
    this.element = document.createElement('div');
    this.element.className = 'game-room-view';

    // Get room ID from URL - either from path or query params
    const params = new URLSearchParams(window.location.search);
    const matchId = params.get('match');

    if (matchId) {
      // Tournament match - validate access first
      const accessValidation = await this.validateTournamentMatchAccess(parseInt(matchId));
      if (!accessValidation.allowed) {
        this.element.innerHTML = `
          <div class="game-room-container">
            <div class="error-message">
              <h2>🚫 Access Denied</h2>
              <p>${accessValidation.reason}</p>
              <button id="back-to-tournament" class="btn btn-primary">Back to Tournament</button>
            </div>
          </div>
        `;
        return this.element;
      }

      // Tournament match - use match ID as room ID
      this.roomId = `tournament-match-${matchId}`;
      this.logger.info(`Tournament match room ID: ${this.roomId}`);
    } else {
      // Check if this is a tournament room accessed directly (without match parameter)
      const pathParts = window.location.pathname.split('/');
      const roomIdFromPath = pathParts[pathParts.length - 1];

      if (roomIdFromPath && roomIdFromPath.startsWith('tournament-match-')) {
        // Extract match ID from room ID
        const extractedMatchId = roomIdFromPath.replace('tournament-match-', '');
        const matchIdNum = parseInt(extractedMatchId);

        if (!isNaN(matchIdNum)) {
          this.logger.info(`Direct tournament room access detected: ${roomIdFromPath}, match ID: ${matchIdNum}`);

          // Validate access for direct tournament room access
          const accessValidation = await this.validateTournamentMatchAccess(matchIdNum);
          if (!accessValidation.allowed) {
            this.element.innerHTML = `
              <div class="game-room-container">
                <div class="error-message">
                  <h2>🚫 Access Denied</h2>
                  <p>${accessValidation.reason}</p>
                  <button id="back-to-tournament" class="btn btn-primary">Back to Tournament</button>
                </div>
              </div>
            `;
            return this.element;
          }

          this.roomId = roomIdFromPath;
          this.logger.info(`Direct tournament room access granted: ${this.roomId}`);
        } else {
          this.logger.error('Invalid match ID extracted from tournament room:', extractedMatchId);
          this.element.innerHTML = `
            <div class="game-room-container">
              <div class="error-message">
                <h2>❌ Invalid Tournament Room</h2>
                <p>Invalid tournament match ID.</p>
                <button id="back-to-tournament" class="btn btn-primary">Back to Tournaments</button>
              </div>
            </div>
          `;
          return this.element;
        }
      } else {
        // Regular game room - get from path
        const pathParts = window.location.pathname.split('/');
        const roomIdFromPath = pathParts[pathParts.length - 1];

      // Validate that we have a proper room ID (not just "game-room" or "game")
      if (roomIdFromPath === 'game-room' || roomIdFromPath === 'game' || !roomIdFromPath || roomIdFromPath.length < 3) {
        this.logger.error('Invalid room ID from path:', roomIdFromPath);
        this.logger.error('Full path:', window.location.pathname);
        this.logger.error('Path parts:', pathParts);

        // Try to recover from localStorage if available
        const savedRoomId = localStorage.getItem('lastGameRoomId');
        if (savedRoomId && savedRoomId.length >= 3) {
          this.logger.info('Recovering room ID from localStorage:', savedRoomId);
          this.roomId = savedRoomId;
          // Update URL to match recovered room ID
          window.history.replaceState({}, '', `/game/${savedRoomId}`);
        } else {
          // Show error and redirect
          this.element.innerHTML = `
            <div class="game-room-container">
              <div class="error-message">
                <h2>❌ Invalid Room</h2>
                <p>No valid room ID found in URL.</p>
                <p>Please create or join a room from the lobby.</p>
                <button id="back-to-lobby" class="btn btn-primary">Back to Lobby</button>
              </div>
            </div>
          `;
          return this.element;
        }
      } else {
        this.roomId = roomIdFromPath;
        // Save room ID to localStorage for recovery
        localStorage.setItem('lastGameRoomId', this.roomId);
      }

        this.logger.info(`Regular game room ID: ${this.roomId}`);
      }
    }

    this.element.innerHTML = `
      <div class="game-room-container">
        <div class="game-room-header">
          <h1>🏓 Game Room</h1>
          <div class="room-info">
            <span class="room-id">Room: ${this.roomId}</span>
            <span id="connection-status" class="connection-status">Connecting...</span>
          </div>
        </div>

        <div class="game-info">
          <div class="player-info">
            <span class="label">Player 1:</span>
            <span id="player1-name" class="player-name">Waiting...</span>
            <span id="score1" class="score">0</span>
          </div>
          <div class="game-status">
            <span id="game-status" class="status">Waiting for players...</span>
          </div>
          <div class="player-info">
            <span class="label">Player 2:</span>
            <span id="player2-name" class="player-name">Waiting...</span>
            <span id="score2" class="score">0</span>
          </div>
        </div>

        <div class="canvas-container">
          <canvas id="game-canvas" width="800" height="400"></canvas>
        </div>

        <div class="game-controls">
          <div class="controls-info">
            <h4>Your Controls:</h4>
            <p>↑ / W - Move Up | ↓ / S - Move Down</p>
            <p><small>Game is synchronized with server physics</small></p>
          </div>
          <div class="game-buttons">
            <button id="ready-btn" class="btn btn-primary" disabled>
              Waiting for connection...
            </button>
            <button id="leave-game" class="btn btn-outline">Leave Game</button>
          </div>
        </div>
      </div>
    `;

    return this.element;
  }

  public async init(): Promise<void> {
    if (!this.element) return;

    // Check if we have an error message (invalid room ID)
    const backToLobbyBtn = this.element.querySelector('#back-to-lobby');
    if (backToLobbyBtn) {
      backToLobbyBtn.addEventListener('click', () => {
        this.context?.router.navigate('/lobby').catch((error) => {
          this.logger.error('Failed to navigate to lobby', error);
        });
      });
      return; // Don't proceed with initialization
    }

    const backToTournamentBtn = this.element.querySelector('#back-to-tournament');
    if (backToTournamentBtn) {
      backToTournamentBtn.addEventListener('click', () => {
        // Extract tournament ID from match ID if possible, otherwise go to tournament list
        const params = new URLSearchParams(window.location.search);
        const matchId = params.get('match');

        if (matchId) {
          // Try to get tournament ID from match data
          this.context?.apiService.getMatch(parseInt(matchId))
            .then((response) => {
              const tournamentId = response.match?.tournament_id;
              if (tournamentId) {
                this.context?.router.navigate(`/tournament/${tournamentId}`);
              } else {
                this.context?.router.navigate('/tournament');
              }
            })
            .catch(() => {
              this.context?.router.navigate('/tournament');
            });
        } else {
          this.context?.router.navigate('/tournament');
        }
      });
      return; // Don't proceed with initialization
    }

    try {
      this.logger.info('Initializing game room, context:', this.context);
      this.logger.info('Auth store:', this.context?.authStore);
      this.logger.info('Is authenticated:', this.context?.authStore.isAuthenticated());
      this.logger.info('Room ID:', this.roomId);

      // Clean up any existing connection
      if (this.wsService) {
        this.wsService.disconnect();
        this.wsService = null;
      }

      // Check authentication
      if (!this.context?.authStore.isAuthenticated()) {
        this.showError('Please log in to play multiplayer games.');
        this.context?.router.navigate('/login').catch((error) => {
          this.logger.error('Failed to redirect to login', error);
        });
        return;
      }

      // Get canvas
      this.canvas = this.element.querySelector('#game-canvas') as HTMLCanvasElement;
      if (!this.canvas) {
        throw new Error('Game canvas not found');
      }

      const context = this.canvas.getContext('2d');
      if (!context) {
        throw new Error('Failed to get 2D context');
      }
      this.ctx = context;

      // Setup canvas
      this.setupCanvas();

      // Setup event handlers
      this.setupEventHandlers();

      // Connect to WebSocket
      await this.connectToGame();

      this.logger.info(`Game room initialized: ${this.roomId}`);
    } catch (error) {
      this.logger.error('Failed to initialize game room:', error);
      this.showError('Failed to initialize game room');
    }
  }

  private setupCanvas(): void {
    if (!this.ctx || !this.canvas) return;

    this.ctx.imageSmoothingEnabled = false;
    if (this.canvas.style) {
      this.canvas.style.imageRendering = 'pixelated';
    }
  }

  private setupEventHandlers(): void {
    if (!this.element) return;

    // Ready button
    const readyBtn = this.element.querySelector('#ready-btn') as HTMLButtonElement;
    readyBtn?.addEventListener('click', () => this.handleReady());

    // Leave button
    const leaveBtn = this.element.querySelector('#leave-game') as HTMLButtonElement;
    leaveBtn?.addEventListener('click', () => this.handleLeaveGame());

    // Keyboard controls
    document.addEventListener('keydown', (e) => this.handleKeyDown(e));
    document.addEventListener('keyup', (e) => this.handleKeyUp(e));
  }

  private handleReady(): void {
    if (!this.wsService) {
      this.logger.error('Cannot send ready: WebSocket not connected');
      return;
    }

    this.logger.info('Player ready - sending message to server');
    this.wsService.sendMessage('playerReady', {});

    // Disable ready button
    const readyBtn = this.element?.querySelector('#ready-btn') as HTMLButtonElement;
    if (readyBtn) {
      readyBtn.disabled = true;
      readyBtn.textContent = '✓ Ready!';
      this.logger.info('Ready button disabled');
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    // Ignore input if user is typing in a form field
    const target = event.target as HTMLElement;
    if (target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable
    )) {
      return;
    }

    if (event.code === 'ArrowUp' || event.code === 'KeyW') {
      event.preventDefault();
      if (!this.inputState.up) {
        this.inputState.up = true;
        this.sendInput('up');
      }
    } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      event.preventDefault();
      if (!this.inputState.down) {
        this.inputState.down = true;
        this.sendInput('down');
      }
    }
  }

  private handleKeyUp(event: KeyboardEvent): void {
    // Ignore input if user is typing in a form field
    const target = event.target as HTMLElement;
    if (target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable
    )) {
      return;
    }

    if (event.code === 'ArrowUp' || event.code === 'KeyW') {
      event.preventDefault();
      if (this.inputState.up) {
        this.inputState.up = false;
        this.sendInput('stop');
      }
    } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      event.preventDefault();
      if (this.inputState.down) {
        this.inputState.down = false;
        this.sendInput('stop');
      }
    }
  }

  private async connectToGame(): Promise<void> {
    try {
      this.updateConnectionStatus('Connecting...', 'connecting');

      // Get WebSocket URL with smart host detection
      let wsBaseUrl = (import.meta as any).env?.VITE_WS_URL;
      if (!wsBaseUrl) {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        let host = window.location.host;

        // Smart host detection for optimal connection
        const hostname = window.location.hostname;
        const port = window.location.port;

        if (hostname === 'localhost' || hostname === '127.0.0.1') {
          // Local access - always use localhost for best performance and consistency
          // This ensures that even if someone accesses via 127.0.0.1, we use localhost
          host = port ? `localhost:${port}` : 'localhost';
          this.logger.info('Using localhost for local connection');
        } else if (hostname.match(/^192\.168\.|^10\.|^172\.(1[6-9]|2[0-9]|3[01])\./)) {
          // Private IP ranges - use the actual IP for LAN connections
          host = port ? `${hostname}:${port}` : hostname;
          this.logger.info(`Using private IP ${hostname} for LAN connection`);
        } else {
          // Public IP or domain - use as-is
          host = window.location.host;
          this.logger.info(`Using public address ${host} for remote connection`);
        }

        wsBaseUrl = `${protocol}//${host}`;
        this.logger.info(`WebSocket base URL determined: ${wsBaseUrl} (from hostname: ${window.location.hostname})`);
      }

      // Try to get user from authStore first
      let user = this.context?.authStore.getUser();

      // If not available, try localStorage (key is 'auth_user')
      if (!user || !user.id) {
        const storedUser = localStorage.getItem('auth_user');
        if (storedUser) {
          try {
            user = JSON.parse(storedUser);
            this.logger.info('User loaded from localStorage:', user);
          } catch (e) {
            this.logger.error('Failed to parse user from localStorage:', e);
          }
        }
      }

      this.logger.info('User data:', user);
      this.logger.info('Auth store exists:', !!this.context?.authStore);
      this.logger.info('Is authenticated:', this.context?.authStore?.isAuthenticated());

      if (!user || !user.id) {
        throw new Error('Cannot connect: User not found. Please refresh the page and try again.');
      }

      this.playerId = user.id.toString();
      const playerName = user.displayName || user.email || `User${user.id}`;

      this.logger.info('Connecting with:', { playerId: this.playerId, playerName });

      // Create WebSocket connection to game room
      const wsUrl = `${wsBaseUrl}/ws/game/${this.roomId}?playerId=${this.playerId}&playerName=${encodeURIComponent(playerName)}`;

      this.logger.info('WebSocket URL:', wsUrl);
      this.logger.info('Room ID:', this.roomId);

      this.wsService = new WebSocketService(wsUrl);

      // Store reference globally to prevent duplicate connections
      (window as any).__gameRoomWebSocket = this.wsService;

      // Setup message handlers
      this.wsService.onConnect(() => {
        this.updateConnectionStatus('Connected', 'connected');
        this.logger.info('Connected to game server');
      });

      this.wsService.onDisconnect(() => {
        this.updateConnectionStatus('Disconnected', 'disconnected');
        this.logger.warn('Disconnected from game server');

        // Show user-friendly message
        this.updateGameStatus('Connection lost. Attempting to reconnect...');

        // Attempt automatic reconnection for normal rooms (not tournament matches)
        if (!this.roomId.startsWith('tournament-match-')) {
          this.attemptReconnection();
        }
      });

      this.wsService.onError((error) => {
        this.updateConnectionStatus('Error', 'error');
        this.logger.error('WebSocket error:', error);
      });

      // Handle server error messages
      this.wsService.onMessage('error', (data) => {
        this.logger.error('Server error:', data);
        if (data.message === 'Room not found') {
          this.showError('Room not found. Redirecting to lobby...');

          // Stop trying to reconnect
          if (this.wsService) {
            this.wsService.disconnect();
          }

          // Redirect to lobby immediately
          setTimeout(() => {
            this.context?.router.navigate('/lobby').catch((error) => {
              this.logger.error('Failed to redirect to lobby', error);
            });
          }, 1500);
        } else {
          this.showError(`Server error: ${data.message || 'Unknown error'}`);
        }
      });

      // Setup all WebSocket message handlers
      this.setupWebSocketHandlers();

      // Connect
      this.logger.info('Connecting to WebSocket...');
      try {
        await this.wsService.connect();
        this.logger.info('WebSocket connected successfully');

        // Start render loop
        this.startRenderLoop();

        // Add beforeunload handler
        this.setupBeforeUnloadHandler();
      } catch (error) {
        this.logger.error('Failed to connect to game:', error);
        this.showError('Failed to connect to game room. Redirecting to lobby...');

        // Redirect to lobby after a short delay
        setTimeout(() => {
          this.context?.router.navigate('/lobby').catch((err) => {
            this.logger.error('Failed to navigate to lobby', err);
          });
        }, 2000);
        return;
      }

    } catch (error) {
      this.logger.error('Failed to connect to game:', error);
      this.showError('Failed to connect to game server');
    }
  }

  private attemptReconnection(): void {
    // Don't reconnect if we're already trying or if component is destroyed
    if (!this.element || (this.wsService && this.wsService.isConnected())) {
      return;
    }

    this.logger.info('Attempting to reconnect to game room...');
    this.updateGameStatus('Reconnecting...');

    // Wait a bit before reconnecting
    setTimeout(async () => {
      try {
        // Only reconnect if we're still on the same page
        if (this.element && document.contains(this.element)) {
          await this.connectToGame();
          this.logger.info('Reconnection successful');
          this.updateGameStatus('Reconnected successfully!');
        }
      } catch (error) {
        this.logger.error('Reconnection failed:', error);
        this.updateGameStatus('Reconnection failed. Please refresh the page.');

        // Try again after a longer delay
        setTimeout(() => {
          if (this.element && document.contains(this.element)) {
            this.attemptReconnection();
          }
        }, 5000);
      }
    }, 2000);
  }

  private sendInput(action: 'up' | 'down' | 'stop'): void {
    if (this.wsService) {
      this.wsService.sendMessage('input', {
        action,
        playerId: this.playerId,
        timestamp: Date.now()
      });
    }
  }

  private handleGameState(data: any): void {
    this.logger.info('Received game state:', data);

    // The data might be nested in data.state or directly be the state
    if (data.state) {
      this.gameState = data.state;
    } else {
      this.gameState = data;
    }

    // Update game status if playing
    if (this.gameState && this.gameState.gameStatus === 'playing') {
      this.updateGameStatus('Playing...');
    }
  }

  private handlePlayerJoined(data: any): void {
    this.logger.info('Player joined:', data);
    this.updatePlayerName(data.playerIndex, data.playerName);
  }

  private handlePlayerLeft(data: any): void {
    this.logger.info('Player left:', data);
    this.updatePlayerName(data.playerIndex, 'Waiting...');
  }

  private handleMatchResult(data: any): void {
    this.logger.info('Match result:', data);
    this.showWinnerScreen(data);
  }

  private showWinnerScreen(matchResult: any): void {
    // Stop the game rendering
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    // Get player names from the UI
    const player1NameEl = this.element?.querySelector('#player1-name');
    const player2NameEl = this.element?.querySelector('#player2-name');
    const player1Name = player1NameEl?.textContent || 'Player 1';
    const player2Name = player2NameEl?.textContent || 'Player 2';

    // Determine winner name - matchResult.winner might be player name or "Player 1"/"Player 2"
    let winnerName = matchResult.winner;
    if (matchResult.winner === 'Player 1' || matchResult.winner === player1Name) {
      winnerName = player1Name;
    } else if (matchResult.winner === 'Player 2' || matchResult.winner === player2Name) {
      winnerName = player2Name;
    }

    this.logger.info('Winner screen - Player names:', { player1Name, player2Name, winnerName, matchResult });

    // Create winner screen overlay
    const winnerOverlay = document.createElement('div');
    winnerOverlay.className = 'winner-overlay';
    winnerOverlay.innerHTML = `
      <div class="winner-screen">
        <div class="winner-celebration">
          <div class="trophy-icon">🏆</div>
          <h1 class="winner-title">Game Over!</h1>
          <h2 class="winner-name">${this.escapeHtml(winnerName)} Wins!</h2>
        </div>

        <div class="final-score">
          <h3>Final Score</h3>
          <div class="score-display">
            <div class="player-score">
              <span class="player-label">${this.escapeHtml(player1Name)}</span>
              <span class="score-value">${matchResult.finalScore.player1}</span>
            </div>
            <div class="score-separator">-</div>
            <div class="player-score">
              <span class="player-label">${this.escapeHtml(player2Name)}</span>
              <span class="score-value">${matchResult.finalScore.player2}</span>
            </div>
          </div>
        </div>

        <div class="winner-actions">
          <button id="play-again-btn" class="btn btn-primary">Play Again</button>
          <button id="back-to-lobby-btn" class="btn btn-outline">Back to Lobby</button>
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

    // Auto-redirect after 15 seconds
    const autoRedirectTimer = setTimeout(() => {
      this.logger.info('Auto-redirecting to lobby after 15 seconds');
      this.leaveGameAndGoToLobby(winnerOverlay, style);
    }, 15000);

    // Add event listeners
    const playAgainBtn = winnerOverlay.querySelector('#play-again-btn') as HTMLButtonElement;
    const backToLobbyBtn = winnerOverlay.querySelector('#back-to-lobby-btn') as HTMLButtonElement;

    // Track if button was already clicked to prevent double-clicks
    let buttonClicked = false;

    // Play Again: stay in room, close overlay
    playAgainBtn?.addEventListener('click', () => {
      if (buttonClicked) return;
      buttonClicked = true;

      this.logger.info('Play Again clicked');
      clearTimeout(autoRedirectTimer);

      if (document.body.contains(winnerOverlay)) {
        document.body.removeChild(winnerOverlay);
      }
      if (document.head.contains(style)) {
        document.head.removeChild(style);
      }

      this.logger.info('Player wants to play again - staying in room');
      this.updateGameStatus('Waiting for other player...');
    });

    // Back to Lobby: leave room and go to lobby
    backToLobbyBtn?.addEventListener('click', () => {
      if (buttonClicked) return;
      buttonClicked = true;

      this.logger.info('Back to Lobby clicked');
      clearTimeout(autoRedirectTimer);
      this.leaveGameAndGoToLobby(winnerOverlay, style);
    });
  }

  private leaveGameAndGoToLobby(overlay?: HTMLElement, style?: HTMLStyleElement): void {
    this.logger.info('Leaving game and going to lobby');

    // Clean up overlay if provided
    if (overlay && document.body.contains(overlay)) {
      document.body.removeChild(overlay);
    }
    if (style && document.head.contains(style)) {
      document.head.removeChild(style);
    }

    // Send leave message and disconnect
    if (this.wsService && this.wsService.isConnected()) {
      try {
        this.wsService.sendMessage('leave', {
          playerId: this.playerId,
          roomId: this.roomId
        });
        this.logger.info('Sent leave message');
      } catch (error) {
        this.logger.error('Failed to send leave message:', error);
      }

      // Wait a moment for the message to be sent
      setTimeout(() => {
        if (this.wsService) {
          this.wsService.disconnect();
        }
      }, 200);
    }

    // Navigate to lobby
    this.context?.router.navigate('/lobby').catch((error) => {
      this.logger.error('Failed to navigate to lobby', error);
    });
  }

  private setupWebSocketHandlers(): void {
    if (!this.wsService) return;

    // Setup message handlers
    this.wsService.onConnect(() => {
      this.updateConnectionStatus('Connected', 'connected');
      this.logger.info('Connected to game server');
    });

    this.wsService.onDisconnect(() => {
      this.updateConnectionStatus('Disconnected', 'disconnected');
      this.logger.warn('Disconnected from game server');

      // Show user-friendly message
      this.updateGameStatus('Connection lost. Attempting to reconnect...');
    });

    this.wsService.onError((error) => {
      this.updateConnectionStatus('Error', 'error');
      this.logger.error('WebSocket error:', error);
    });

    // Handle server error messages
    this.wsService.onMessage('error', (data) => {
      this.logger.error('Server error:', data);
      if (data.message === 'Room not found') {
        this.showError('Room not found. The game room may have expired or been deleted.');
        // Redirect to lobby after a delay
        setTimeout(() => {
          this.context?.router.navigate('/lobby').catch((error) => {
            this.logger.error('Failed to redirect to lobby', error);
          });
        }, 3000);
      } else {
        this.showError(`Server error: ${data.message || 'Unknown error'}`);
      }
    });

    this.wsService.onMessage('gameState', (data) => {
      this.logger.debug('gameState message received');
      this.handleGameState(data);
    });

    this.wsService.onMessage('playerJoined', (data) => {
      this.logger.debug('playerJoined message received');
      this.handlePlayerJoined(data);
    });

    this.wsService.onMessage('playerLeft', (data) => {
      this.logger.debug('playerLeft message received');
      this.handlePlayerLeft(data);
    });

    this.wsService.onMessage('matchResult', (data) => {
      this.logger.debug('matchResult message received');
      this.handleMatchResult(data);
    });

    this.wsService.onMessage('playerAssignment', (data) => {
      this.logger.info('playerAssignment message received:', data);
      this.handlePlayerAssignment(data);
    });

    this.wsService.onMessage('playerDisconnected', (data) => {
      this.logger.warn('Player disconnected:', data);
      this.updateGameStatus(data.message || 'Player disconnected');
    });

    this.wsService.onMessage('gameResumed', (data) => {
      this.logger.info('Game resumed:', data);
      this.updateGameStatus('Game resumed!');
    });

    this.wsService.onMessage('playerReady', (data) => {
      this.logger.info('Player ready:', data);
      this.updateGameStatus(`${data.playerName} is ready!`);
    });
  }

  private setupBeforeUnloadHandler(): void {
    // Send leave message when user closes browser/tab or navigates away
    const handleBeforeUnload = () => {
      if (this.wsService && this.wsService.isConnected()) {
        try {
          // Use sendBeacon for reliable delivery during page unload
          const leaveData = JSON.stringify({
            type: 'leave',
            data: {
              playerId: this.playerId,
              roomId: this.roomId
            }
          });

          // Try sendBeacon first (more reliable for page unload)
          if (navigator.sendBeacon) {
            const wsUrl = this.wsService.getUrl?.() || '';
            if (wsUrl) {
              navigator.sendBeacon(wsUrl, leaveData);
            }
          } else {
            // Fallback to WebSocket message
            this.wsService.sendMessage('leave', {
              playerId: this.playerId,
              roomId: this.roomId
            });
          }
        } catch (error) {
          this.logger.error('Failed to send leave message on unload:', error);
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    // Clean up event listeners when component is destroyed
    if (this.element) {
      this.element.addEventListener('beforeunload', () => {
        window.removeEventListener('beforeunload', handleBeforeUnload);
        window.removeEventListener('pagehide', handleBeforeUnload);
      });
    }
  }

  private startConnectionMonitoring(): void {
    // Monitor connection health every 30 seconds
    const monitorInterval = setInterval(() => {
      if (!this.wsService || !this.wsService.isConnected()) {
        this.logger.warn('Connection health check failed - connection lost');
        clearInterval(monitorInterval);
        return;
      }

      // Send ping to verify connection is working
      try {
        this.wsService.sendPing();
        this.logger.debug('Connection health check - ping sent');
      } catch (error) {
        this.logger.error('Connection health check failed:', error);
        this.updateConnectionStatus('Connection Issues', 'error');
      }
    }, 30000);

    // Clean up interval when component is destroyed
    if (this.element) {
      this.element.addEventListener('beforeunload', () => {
        clearInterval(monitorInterval);
      });
    }
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private handlePlayerAssignment(data: any): void {
    this.playerIndex = data.playerIndex;
    this.logger.info('Assigned as Player ' + this.playerIndex);

    // Update own player name
    if (data.playerName) {
      this.updatePlayerName(data.playerIndex, data.playerName);
      this.logger.info(`Updated own name to: ${data.playerName}`);
    }

    this.updateGameStatus('Click Ready when you are ready to play!');

    // Enable ready button with retry logic (DOM might not be ready yet)
    const enableReadyButton = (attempts = 0) => {
      const readyBtn = document.querySelector('#ready-btn') as HTMLButtonElement;

      if (readyBtn) {
        readyBtn.disabled = false;
        readyBtn.textContent = 'Ready to Play';
        this.logger.info('Ready button enabled successfully');
      } else if (attempts < 10) {
        this.logger.warn(`Ready button not found, retry ${attempts + 1}/10`);
        setTimeout(() => enableReadyButton(attempts + 1), 100);
      } else {
        this.logger.error('Ready button not found after 10 attempts!');
      }
    };

    enableReadyButton();
  }

  private startRenderLoop(): void {
    const render = () => {
      this.renderFrame();
      this.animationId = requestAnimationFrame(render);
    };
    this.animationId = requestAnimationFrame(render);
  }

  private renderFrame(): void {
    if (!this.ctx || !this.canvas) return;

    if (!this.gameState) {
      // Draw waiting screen
      this.ctx.fillStyle = '#000000';
      this.ctx.fillRect(0, 0, 800, 400);
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.font = '24px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('Waiting for game state...', 400, 200);
      return;
    }

    const state = this.gameState;

    // Clear canvas
    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(0, 0, state.width, state.height);

    // Draw center line
    this.ctx.strokeStyle = '#FFFFFF';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([10, 10]);
    this.ctx.beginPath();
    this.ctx.moveTo(state.width / 2, 0);
    this.ctx.lineTo(state.width / 2, state.height);
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    // Draw paddles
    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.fillRect(
      state.paddle1.x,
      state.paddle1.y,
      state.paddle1.width,
      state.paddle1.height
    );
    this.ctx.fillRect(
      state.paddle2.x,
      state.paddle2.y,
      state.paddle2.width,
      state.paddle2.height
    );

    // Draw ball
    this.ctx.beginPath();
    this.ctx.arc(state.ball.x, state.ball.y, 8, 0, Math.PI * 2);
    this.ctx.fill();

    // Update scores
    this.updateScore(state.score1, state.score2);
  }

  private updateConnectionStatus(message: string, status: 'connecting' | 'connected' | 'disconnected' | 'error'): void {
    const statusElement = this.element?.querySelector('#connection-status');
    if (statusElement) {
      statusElement.textContent = message;
      statusElement.className = `connection-status ${status}`;
    }
  }

  private updateGameStatus(message: string): void {
    const statusElement = this.element?.querySelector('#game-status');
    if (statusElement) {
      statusElement.textContent = message;
    }
  }

  private updatePlayerName(playerIndex: number, name: string): void {
    const nameElement = this.element?.querySelector(`#player${playerIndex}-name`);
    if (nameElement) {
      nameElement.textContent = name;
    }
  }

  private updateScore(score1: number, score2: number): void {
    const score1Element = this.element?.querySelector('#score1');
    const score2Element = this.element?.querySelector('#score2');

    if (score1Element) score1Element.textContent = score1.toString();
    if (score2Element) score2Element.textContent = score2.toString();
  }

  private handleLeaveGame(): void {
    if (this.wsService && this.wsService.isConnected()) {
      try {
        this.wsService.sendMessage('leave', {
          playerId: this.playerId,
          roomId: this.roomId
        });
        this.logger.info('Sent leave message, waiting before disconnect...');

        // Wait a moment for the message to be sent before disconnecting
        setTimeout(() => {
          if (this.wsService) {
            this.wsService.disconnect();
          }
        }, 200);
      } catch (error) {
        this.logger.error('Failed to send leave message:', error);
        if (this.wsService) {
          this.wsService.disconnect();
        }
      }
    }

    // Navigate back to lobby
    this.context?.router.navigate('/lobby').catch((error) => {
      this.logger.error('Failed to navigate to lobby', error);
    });
  }

  private showError(message: string): void {
    const existing = this.element?.querySelector('.game-room-error');
    if (existing) existing.remove();

    const errorElement = document.createElement('div');
    errorElement.className = 'game-room-error';
    errorElement.textContent = message;

    const container = this.element?.querySelector('.game-room-container');
    if (container) {
      container.insertBefore(errorElement, container.firstChild);

      setTimeout(() => {
        if (errorElement.parentNode) {
          errorElement.remove();
        }
      }, 5000);
    }
  }

  public destroy(): void {
    this.logger.info('Destroying game room view');

    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    if (this.wsService) {
      // Send leave message before disconnecting
      if (this.wsService.isConnected()) {
        try {
          this.wsService.sendMessage('leave', {
            playerId: this.playerId,
            roomId: this.roomId
          });
          this.logger.info('Sent leave message on destroy');
        } catch (error) {
          this.logger.error('Failed to send leave message on destroy:', error);
        }
      }

      this.wsService.disconnect();
      this.wsService = null;

      // Clean up global reference
      delete (window as any).__gameRoomWebSocket;
    }

    // Clean up localStorage for normal rooms (not tournament matches)
    if (this.roomId && !this.roomId.startsWith('tournament-match-')) {
      localStorage.removeItem('lastGameRoomId');
      this.logger.info('Cleaned up room ID from localStorage');
    }

    // Remove event listeners
    document.removeEventListener('keydown', (e) => this.handleKeyDown(e));
    document.removeEventListener('keyup', (e) => this.handleKeyUp(e));

    this.context = null;
    this.element = null;
  }
}
