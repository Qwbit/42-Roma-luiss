/**
 * Pong Game Engine
 * Canvas-based game with authentic 1972 Pong physics
 */

import { Logger } from '../utils/logger.js';
import { GamePhysics } from './physics.js';
import { InputHandler } from './input.js';
import { WebSocketService } from '../services/websocket.js';

export interface GameConfig {
  width: number;
  height: number;
  paddleSpeed: number;
  ballSpeed: number;
  winningScore: number;
  gameMode: 'local' | 'remote' | 'ai';
}

export interface GameState {
  ball: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
  };
  paddle1: {
    x: number;
    y: number;
    width: number;
    height: number;
    speed: number;
    velocity: number;
    acceleration: number;
    targetVelocity: number;
  };
  paddle2: {
    x: number;
    y: number;
    width: number;
    height: number;
    speed: number;
    velocity: number;
    acceleration: number;
    targetVelocity: number;
  };
  score: {
    player1: number;
    player2: number;
  };
  gameStatus: 'waiting' | 'playing' | 'paused' | 'finished';
  lastUpdate: number;
}

export interface Player {
  id: string;
  alias: string;
  isLocal: boolean;
  paddleIndex: 1 | 2;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: GameConfig;
  private state: GameState;
  private physics: GamePhysics;
  private inputHandler: InputHandler;
  private wsService: WebSocketService | null = null;
  private logger: Logger;
  private animationId: number | null = null;
  private lastFrameTime: number = 0;
  private targetFPS: number = 60;
  private frameInterval: number = 1000 / this.targetFPS;

  // Game participants
  private players: Map<string, Player> = new Map();
  private localPlayerId: string | null = null;

  // Paddle control state with direction tracking
  private paddleInputs: {
    paddle1: { up: boolean; down: boolean; currentDirection: 'up' | 'down' | 'none' };
    paddle2: { up: boolean; down: boolean; currentDirection: 'up' | 'down' | 'none' };
  } = {
      paddle1: { up: false, down: false, currentDirection: 'none' },
      paddle2: { up: false, down: false, currentDirection: 'none' }
    };

  // Movement constants
  private readonly MIN_PADDLE_SPEED = 1.5;
  private readonly MAX_PADDLE_SPEED = 8;
  private readonly ACCELERATION_RATE = 0.4;

  // AI System (respects ft_transcendence subject constraints)
  private aiEnabled: boolean = false;
  private aiPaddleIndex: 1 | 2 = 1;
  private lastAiUpdate: number = 0;
  private aiUpdateInterval: number = 1000; // 1 second as per subject requirements
  private aiTargetY: number = 200; // Where AI wants to move
  private aiDifficulty: 'easy' | 'medium' | 'hard' = 'medium'; // Difficulty levels
  private aiSnapshot: any = null; // AI's view of the game state

  // AI Decision delays and hesitations
  private aiDecisionDelay: number = 0; // Random delay before making decisions
  private aiLastDecision: number = 0; // When AI last made a decision
  private aiHesitating: boolean = false; // Is AI currently hesitating?
  private aiHesitationEnd: number = 0; // When current hesitation ends
  private aiCurrentAction: 'up' | 'down' | 'stop' = 'stop'; // Current AI action

  // Event callbacks
  private scoreChangeHandler?: (score: { player1: number; player2: number }) => void;
  private gameEndHandler?: (winner: string) => void;
  private stateChangeHandler?: (state: GameState) => void;

  constructor(canvas: HTMLCanvasElement, config: Partial<GameConfig> = {}) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to get 2D context from canvas');
    }
    this.ctx = context;

    this.logger = new Logger('GameEngine');

    // Default configuration
    this.config = {
      width: 800,
      height: 400,
      paddleSpeed: 5, // Uniform speed for all players
      ballSpeed: 3,
      winningScore: 11,
      gameMode: 'local',
      ...config
    };

    // Initialize game state
    this.state = this.createInitialState();

    // Initialize subsystems
    this.physics = new GamePhysics(this.config);
    this.inputHandler = new InputHandler();

    this.setupCanvas();
    this.setupInputHandlers();
  }

  private createInitialState(): GameState {
    const paddleWidth = 10;
    const paddleHeight = 80;
    const ballRadius = 8;

    return {
      ball: {
        x: this.config.width / 2,
        y: this.config.height / 2,
        vx: this.config.ballSpeed * (Math.random() > 0.5 ? 1 : -1),
        vy: this.config.ballSpeed * (Math.random() > 0.5 ? 1 : -1),
        radius: ballRadius
      },
      paddle1: {
        x: 20,
        y: this.config.height / 2 - paddleHeight / 2,
        width: paddleWidth,
        height: paddleHeight,
        speed: this.config.paddleSpeed,
        velocity: 0,
        acceleration: 0.3,
        targetVelocity: 0
      },
      paddle2: {
        x: this.config.width - 30,
        y: this.config.height / 2 - paddleHeight / 2,
        width: paddleWidth,
        height: paddleHeight,
        speed: this.config.paddleSpeed,
        velocity: 0,
        acceleration: 0.3,
        targetVelocity: 0
      },
      score: {
        player1: 0,
        player2: 0
      },
      gameStatus: 'waiting',
      lastUpdate: Date.now()
    };
  }

  private setupCanvas(): void {
    this.canvas.width = this.config.width;
    this.canvas.height = this.config.height;

    // Set canvas style for crisp pixel rendering
    this.ctx.imageSmoothingEnabled = false;
    this.canvas.style.imageRendering = 'pixelated';
  }

  private setupInputHandlers(): void {
    // Local game controls
    if (this.config.gameMode === 'local') {
      // Player 1: W/S keys
      this.inputHandler.onKeyDown('KeyW', () => this.setPaddleInput(1, 'up', true));
      this.inputHandler.onKeyDown('KeyS', () => this.setPaddleInput(1, 'down', true));
      this.inputHandler.onKeyUp('KeyW', () => this.setPaddleInput(1, 'up', false));
      this.inputHandler.onKeyUp('KeyS', () => this.setPaddleInput(1, 'down', false));

      // Player 2: Arrow keys
      this.inputHandler.onKeyDown('ArrowUp', () => this.setPaddleInput(2, 'up', true));
      this.inputHandler.onKeyDown('ArrowDown', () => this.setPaddleInput(2, 'down', true));
      this.inputHandler.onKeyUp('ArrowUp', () => this.setPaddleInput(2, 'up', false));
      this.inputHandler.onKeyUp('ArrowDown', () => this.setPaddleInput(2, 'down', false));
    } else if (this.config.gameMode === 'remote') {
      // Remote game: only control local paddle
      this.inputHandler.onKeyDown('ArrowUp', () => this.sendInput('up'));
      this.inputHandler.onKeyDown('ArrowDown', () => this.sendInput('down'));
      this.inputHandler.onKeyUp('ArrowUp', () => this.sendInput('stop'));
      this.inputHandler.onKeyUp('ArrowDown', () => this.sendInput('stop'));

      // Alternative WASD controls for remote
      this.inputHandler.onKeyDown('KeyW', () => this.sendInput('up'));
      this.inputHandler.onKeyDown('KeyS', () => this.sendInput('down'));
      this.inputHandler.onKeyUp('KeyW', () => this.sendInput('stop'));
      this.inputHandler.onKeyUp('KeyS', () => this.sendInput('stop'));
    } else if (this.config.gameMode === 'ai') {
      // AI game: player controls paddle 2 (right), AI controls paddle 1 (left)
      this.inputHandler.onKeyDown('ArrowUp', () => this.setPaddleInput(2, 'up', true));
      this.inputHandler.onKeyDown('ArrowDown', () => this.setPaddleInput(2, 'down', true));
      this.inputHandler.onKeyUp('ArrowUp', () => this.setPaddleInput(2, 'up', false));
      this.inputHandler.onKeyUp('ArrowDown', () => this.setPaddleInput(2, 'down', false));

      // Alternative WASD controls
      this.inputHandler.onKeyDown('KeyW', () => this.setPaddleInput(2, 'up', true));
      this.inputHandler.onKeyDown('KeyS', () => this.setPaddleInput(2, 'down', true));
      this.inputHandler.onKeyUp('KeyW', () => this.setPaddleInput(2, 'up', false));
      this.inputHandler.onKeyUp('KeyS', () => this.setPaddleInput(2, 'down', false));
    }

    // Pause/Resume
    this.inputHandler.onKeyDown('Space', () => this.togglePause());
  }

  public async startGame(roomId?: string): Promise<void> {
    try {
      this.logger.info(`Starting ${this.config.gameMode} game`);

      if (this.config.gameMode === 'remote' && roomId) {
        await this.connectToRoom(roomId);
      }

      // Reset scores to 0 to ensure clean start
      this.state.score.player1 = 0;
      this.state.score.player2 = 0;

      // Notify score change to update UI
      if (this.scoreChangeHandler) {
        this.scoreChangeHandler(this.state.score);
      }

      this.state.gameStatus = 'playing';
      this.startGameLoop();

      this.logger.info('Game started successfully');
    } catch (error) {
      this.logger.error('Failed to start game:', error);
      throw error;
    }
  }

  private async connectToRoom(roomId: string): Promise<void> {
    this.wsService = new WebSocketService();

    this.wsService.onMessage('gameState', (data) => {
      this.handleRemoteGameState(data);
    });

    this.wsService.onMessage('playerJoined', (data) => {
      this.handlePlayerJoined(data);
    });

    this.wsService.onMessage('playerLeft', (data) => {
      this.handlePlayerLeft(data);
    });

    this.wsService.onMessage('matchResult', (data) => {
      this.handleMatchResult(data);
    });

    await this.wsService.connect();
    await this.wsService.joinRoom(roomId);
  }

  private startGameLoop(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }

    const gameLoop = (currentTime: number) => {
      const deltaTime = currentTime - this.lastFrameTime;

      if (deltaTime >= this.frameInterval) {
        this.update(deltaTime);
        this.render();
        this.lastFrameTime = currentTime - (deltaTime % this.frameInterval);
      }

      if (this.state.gameStatus === 'playing') {
        this.animationId = requestAnimationFrame(gameLoop);
      }
    };

    this.animationId = requestAnimationFrame(gameLoop);
  }

  private update(deltaTime: number): void {
    if (this.state.gameStatus !== 'playing') {
      return;
    }

    // Update physics (only for local and AI games)
    if (this.config.gameMode !== 'remote') {
      // Update AI before paddle movement
      this.updateAI(Date.now());

      // Update paddle movement with smooth acceleration
      this.updatePaddleMovement(deltaTime);

      this.physics.updateBall(this.state, deltaTime);
      this.physics.checkCollisions(this.state);

      // Check for scoring
      const scored = this.physics.checkScoring(this.state);
      if (scored) {
        this.handleScore(scored);
      }
    }

    // Update timestamp
    this.state.lastUpdate = Date.now();

    // Notify state change
    if (this.stateChangeHandler) {
      this.stateChangeHandler(this.state);
    }
  }

  private render(): void {
    // Clear canvas
    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(0, 0, this.config.width, this.config.height);

    // Draw center line
    this.ctx.strokeStyle = '#FFFFFF';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([10, 10]);
    this.ctx.beginPath();
    this.ctx.moveTo(this.config.width / 2, 0);
    this.ctx.lineTo(this.config.width / 2, this.config.height);
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    // Draw paddles
    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.fillRect(
      this.state.paddle1.x,
      this.state.paddle1.y,
      this.state.paddle1.width,
      this.state.paddle1.height
    );
    this.ctx.fillRect(
      this.state.paddle2.x,
      this.state.paddle2.y,
      this.state.paddle2.width,
      this.state.paddle2.height
    );

    // Draw ball
    this.ctx.beginPath();
    this.ctx.arc(
      this.state.ball.x,
      this.state.ball.y,
      this.state.ball.radius,
      0,
      Math.PI * 2
    );
    this.ctx.fill();

    // Draw score
    this.ctx.font = '48px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(
      this.state.score.player1.toString(),
      this.config.width / 4,
      60
    );
    this.ctx.fillText(
      this.state.score.player2.toString(),
      (this.config.width * 3) / 4,
      60
    );

    // Draw game status
    if (this.state.gameStatus === 'paused') {
      this.ctx.font = '24px monospace';
      this.ctx.fillText('PAUSED', this.config.width / 2, this.config.height / 2);
    } else if (this.state.gameStatus === 'waiting') {
      this.ctx.font = '18px monospace';
      this.ctx.fillText('Waiting for players...', this.config.width / 2, this.config.height / 2);
    }
  }

  private setPaddleInput(paddleIndex: 1 | 2, direction: 'up' | 'down', pressed: boolean): void {
    const paddleInput = paddleIndex === 1 ? this.paddleInputs.paddle1 : this.paddleInputs.paddle2;
    const paddle = paddleIndex === 1 ? this.state.paddle1 : this.state.paddle2;

    // Update input state
    paddleInput[direction] = pressed;

    // Determine new direction
    let newDirection: 'up' | 'down' | 'none' = 'none';
    if (paddleInput.up && !paddleInput.down) {
      newDirection = 'up';
    } else if (paddleInput.down && !paddleInput.up) {
      newDirection = 'down';
    }

    // If direction changed or stopped, RESET velocity immediately
    if (newDirection !== paddleInput.currentDirection) {
      paddle.velocity = 0;
      paddleInput.currentDirection = newDirection;
    }
  }

  private updatePaddleMovement(deltaTime: number): void {
    this.updateSinglePaddleMovement(this.state.paddle1, this.paddleInputs.paddle1, deltaTime);
    this.updateSinglePaddleMovement(this.state.paddle2, this.paddleInputs.paddle2, deltaTime);
  }

  private updateSinglePaddleMovement(paddle: any, input: { up: boolean; down: boolean; currentDirection: 'up' | 'down' | 'none' }, deltaTime: number): void {
    // If no input, ensure paddle is stopped
    if (input.currentDirection === 'none') {
      paddle.velocity = 0;
      return;
    }

    // Determine target velocity based on current direction
    const targetVelocity = input.currentDirection === 'up' ? -this.MAX_PADDLE_SPEED : this.MAX_PADDLE_SPEED;

    // Progressive acceleration towards target
    const velocityDiff = targetVelocity - paddle.velocity;
    const normalizedDeltaTime = deltaTime / 16.67; // Normalize to 60fps

    if (Math.abs(velocityDiff) > 0.1) {
      const acceleration = Math.sign(velocityDiff) * this.ACCELERATION_RATE * normalizedDeltaTime;
      paddle.velocity += acceleration;

      // Clamp to target if overshot
      if (Math.sign(targetVelocity - paddle.velocity) !== Math.sign(velocityDiff)) {
        paddle.velocity = targetVelocity;
      }
    } else {
      paddle.velocity = targetVelocity;
    }

    // Ensure minimum speed when moving
    if (paddle.velocity !== 0) {
      const minSpeed = Math.sign(paddle.velocity) * this.MIN_PADDLE_SPEED;
      if (Math.abs(paddle.velocity) < this.MIN_PADDLE_SPEED) {
        paddle.velocity = minSpeed;
      }
    }

    // Apply movement with bounds checking
    const newY = paddle.y + paddle.velocity * normalizedDeltaTime;
    if (newY >= 0 && newY + paddle.height <= this.config.height) {
      paddle.y = newY;
    } else {
      // Stop at boundaries and reset velocity
      paddle.velocity = 0;
      input.currentDirection = 'none';
      if (newY < 0) {
        paddle.y = 0;
      } else if (newY + paddle.height > this.config.height) {
        paddle.y = this.config.height - paddle.height;
      }
    }
  }

  private sendInput(action: 'up' | 'down' | 'stop'): void {
    if (this.wsService && this.config.gameMode === 'remote') {
      this.wsService.sendMessage('input', {
        action,
        timestamp: Date.now()
      });
    }
  }

  private togglePause(): void {
    if (this.state.gameStatus === 'playing') {
      this.state.gameStatus = 'paused';
      if (this.animationId) {
        cancelAnimationFrame(this.animationId);
        this.animationId = null;
      }
    } else if (this.state.gameStatus === 'paused') {
      this.state.gameStatus = 'playing';
      this.startGameLoop();
    }
  }

  private handleScore(scorer: 1 | 2): void {
    if (scorer === 1) {
      this.state.score.player1++;
    } else {
      this.state.score.player2++;
    }

    this.logger.info(`Score: ${this.state.score.player1} - ${this.state.score.player2}`);

    // Check for game end
    if (this.state.score.player1 >= this.config.winningScore ||
      this.state.score.player2 >= this.config.winningScore) {
      this.endGame();
    } else {
      // Reset ball position
      this.resetBall();
    }

    // Notify score change
    if (this.scoreChangeHandler) {
      this.scoreChangeHandler(this.state.score);
    }
  }

  private resetBall(): void {
    this.state.ball.x = this.config.width / 2;
    this.state.ball.y = this.config.height / 2;
    this.state.ball.vx = this.config.ballSpeed * (Math.random() > 0.5 ? 1 : -1);
    this.state.ball.vy = this.config.ballSpeed * (Math.random() > 0.5 ? 1 : -1);

    // Reset paddle velocities and input states
    this.state.paddle1.velocity = 0;
    this.state.paddle2.velocity = 0;
    this.paddleInputs.paddle1 = { up: false, down: false, currentDirection: 'none' };
    this.paddleInputs.paddle2 = { up: false, down: false, currentDirection: 'none' };
  }

  private endGame(): void {
    this.state.gameStatus = 'finished';

    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    const winner = this.state.score.player1 >= this.config.winningScore ? 'player1' : 'player2';
    this.logger.info(`Game ended. Winner: ${winner}`);

    if (this.gameEndHandler) {
      this.gameEndHandler(winner);
    }
  }

  // Remote game event handlers
  private handleRemoteGameState(data: any): void {
    if (this.config.gameMode === 'remote') {
      this.state = { ...this.state, ...data.state };
    }
  }

  private handlePlayerJoined(data: any): void {
    this.players.set(data.playerId, data.player);
    this.logger.info(`Player joined: ${data.player.alias}`);
  }

  private handlePlayerLeft(data: any): void {
    this.players.delete(data.playerId);
    this.logger.info(`Player left: ${data.playerId}`);
  }

  private handleMatchResult(data: any): void {
    this.logger.info('Match result received:', data);
    this.endGame();
  }

  // AI Methods (following ft_transcendence subject requirements)
  public enableAI(paddleIndex: 1 | 2 = 1, difficulty: 'easy' | 'medium' | 'hard' = 'medium'): void {
    this.aiEnabled = true;
    this.aiPaddleIndex = paddleIndex;
    this.aiDifficulty = difficulty;
    this.lastAiUpdate = 0;
    this.aiSnapshot = null;
    this.aiTargetY = this.config.height / 2;

    // Reset AI decision state
    this.aiDecisionDelay = 0;
    this.aiLastDecision = 0;
    this.aiHesitating = false;
    this.aiHesitationEnd = 0;
    this.aiCurrentAction = 'stop';

    this.logger.info(`AI enabled for paddle ${paddleIndex} with difficulty: ${difficulty}`);
  }

  public disableAI(): void {
    this.aiEnabled = false;
    this.aiSnapshot = null;

    // Reset AI state
    this.aiDecisionDelay = 0;
    this.aiLastDecision = 0;
    this.aiHesitating = false;
    this.aiHesitationEnd = 0;
    this.aiCurrentAction = 'stop';

    // Stop AI paddle movement
    if (this.aiPaddleIndex === 1) {
      this.paddleInputs.paddle1 = { up: false, down: false, currentDirection: 'none' };
    } else {
      this.paddleInputs.paddle2 = { up: false, down: false, currentDirection: 'none' };
    }
    this.logger.info('AI disabled');
  }

  private updateAI(currentTime: number): void {
    if (!this.aiEnabled || this.state.gameStatus !== 'playing') {
      return;
    }

    // Check if AI is currently hesitating
    if (this.aiHesitating) {
      if (currentTime >= this.aiHesitationEnd) {
        // End hesitation
        this.aiHesitating = false;
        this.simulateAIKeyPress('stop'); // Stop movement after hesitation
      } else {
        // Still hesitating, don't make decisions
        return;
      }
    }

    // AI can only update its view once per second (subject requirement)
    if (currentTime - this.lastAiUpdate >= this.aiUpdateInterval) {
      this.lastAiUpdate = currentTime;
      this.aiSnapshot = this.takeAISnapshot();

      // Add random decision delay based on difficulty
      this.aiDecisionDelay = this.getRandomDecisionDelay();
      this.aiLastDecision = currentTime;
    }

    // Execute AI decision based on last snapshot (with delay)
    if (this.aiSnapshot && currentTime - this.aiLastDecision >= this.aiDecisionDelay) {
      this.executeAIDecision(currentTime);
    }
  }

  private takeAISnapshot(): any {
    const aiPaddle = this.aiPaddleIndex === 1 ? this.state.paddle1 : this.state.paddle2;

    return {
      ballX: this.state.ball.x,
      ballY: this.state.ball.y,
      ballVx: this.state.ball.vx,
      ballVy: this.state.ball.vy,
      paddleY: aiPaddle.y + aiPaddle.height / 2,
      targetY: this.predictBallInterception()
    };
  }

  private predictBallInterception(): number {
    const ball = this.state.ball;
    const aiPaddle = this.aiPaddleIndex === 1 ? this.state.paddle1 : this.state.paddle2;

    // Basic prediction: where will ball be when it reaches AI paddle?
    const paddleX = aiPaddle.x + aiPaddle.width / 2;
    const timeToReach = Math.abs(ball.x - paddleX) / Math.abs(ball.vx);
    let predictedY = ball.y + (ball.vy * timeToReach);

    // Simple bounce handling (only 1 bounce as per balanced AI)
    const gameHeight = this.config.height;
    if (predictedY < 0) {
      predictedY = Math.abs(predictedY);
    } else if (predictedY > gameHeight) {
      predictedY = gameHeight - (predictedY - gameHeight);
    }

    // Add difficulty-based errors
    const difficultySettings = this.getDifficultySettings();

    // Base imperfection based on difficulty
    const baseError = (Math.random() - 0.5) * difficultySettings.baseError;
    predictedY += baseError;

    // Occasional big mistakes based on difficulty
    if (Math.random() < difficultySettings.bigMistakeChance) {
      const bigError = (Math.random() - 0.5) * difficultySettings.bigMistakeSize;
      predictedY += bigError;
    }

    return Math.max(0, Math.min(gameHeight, predictedY));
  }

  private executeAIDecision(currentTime: number): void {
    if (!this.aiSnapshot) return;

    const aiPaddle = this.aiPaddleIndex === 1 ? this.state.paddle1 : this.state.paddle2;
    const paddleCenter = aiPaddle.y + aiPaddle.height / 2;
    const targetY = this.aiSnapshot.targetY;
    const difficultySettings = this.getDifficultySettings();

    // Difficulty-based dead zone
    const deadZone = difficultySettings.deadZoneMin + Math.random() * (difficultySettings.deadZoneMax - difficultySettings.deadZoneMin);
    const difference = targetY - paddleCenter;

    // Check for random hesitation during movement
    if (this.aiCurrentAction !== 'stop' && Math.random() < difficultySettings.hesitationChance) {
      // Start hesitation
      this.aiHesitating = true;
      this.aiHesitationEnd = currentTime + difficultySettings.hesitationDuration;
      this.simulateAIKeyPress('stop');
      return;
    }

    // Determine new action
    let newAction: 'up' | 'down' | 'stop' = 'stop';
    if (Math.abs(difference) > deadZone) {
      if (difference > 0) {
        newAction = 'down';
      } else {
        newAction = 'up';
      }
    }

    // Update current action and simulate input
    this.aiCurrentAction = newAction;
    this.simulateAIKeyPress(newAction);
  }

  private getDifficultySettings() {
    switch (this.aiDifficulty) {
      case 'easy':
        return {
          baseError: 100,           // ±50px base error (era 120)
          bigMistakeChance: 0.20,   // 20% chance of big mistakes (era 0.25)
          bigMistakeSize: 250,      // ±125px big mistakes (era 300)
          deadZoneMin: 35,          // 35-70px dead zone (era 40-80)
          deadZoneMax: 70,
          decisionDelayMin: 80,     // 80-350ms decision delays (era 100-400)
          decisionDelayMax: 350,
          hesitationChance: 0.12,   // 12% chance to hesitate during movement (era 0.15)
          hesitationDuration: 180   // 180ms hesitation duration (era 200)
        };
      case 'medium':
        return {
          baseError: 90,            // ±45px base error (era 80)
          bigMistakeChance: 0.17,   // 17% chance of big mistakes (era 0.15)
          bigMistakeSize: 220,      // ±110px big mistakes (era 200)
          deadZoneMin: 28,          // 28-55px dead zone (era 25-50)
          deadZoneMax: 55,
          decisionDelayMin: 60,     // 60-220ms decision delays (era 50-200)
          decisionDelayMax: 220,
          hesitationChance: 0.10,   // 10% chance to hesitate during movement (era 0.08)
          hesitationDuration: 160   // 160ms hesitation duration (era 150)
        };
      case 'hard':
        return {
          baseError: 50,            // ±25px base error (era 40)
          bigMistakeChance: 0.10,   // 10% chance of big mistakes (era 0.08)
          bigMistakeSize: 140,      // ±70px big mistakes (era 120)
          deadZoneMin: 18,          // 18-35px dead zone (era 15-30)
          deadZoneMax: 35,
          decisionDelayMin: 30,     // 30-120ms decision delays (era 20-100)
          decisionDelayMax: 120,
          hesitationChance: 0.05,   // 5% chance to hesitate during movement (era 0.04)
          hesitationDuration: 110   // 110ms hesitation duration (era 100)
        };
      default:
        return this.getDifficultySettings(); // Default to medium
    }
  }

  private getRandomDecisionDelay(): number {
    const settings = this.getDifficultySettings();
    return settings.decisionDelayMin + Math.random() * (settings.decisionDelayMax - settings.decisionDelayMin);
  }

  private simulateAIKeyPress(action: 'up' | 'down' | 'stop'): void {
    // Simulate keyboard input as required by subject
    const paddleInput = this.aiPaddleIndex === 1 ? this.paddleInputs.paddle1 : this.paddleInputs.paddle2;
    const paddle = this.aiPaddleIndex === 1 ? this.state.paddle1 : this.state.paddle2;

    switch (action) {
      case 'up':
        if (paddleInput.currentDirection !== 'up') {
          paddle.velocity = 0; // Reset velocity on direction change
          paddleInput.up = true;
          paddleInput.down = false;
          paddleInput.currentDirection = 'up';
        }
        break;
      case 'down':
        if (paddleInput.currentDirection !== 'down') {
          paddle.velocity = 0; // Reset velocity on direction change
          paddleInput.up = false;
          paddleInput.down = true;
          paddleInput.currentDirection = 'down';
        }
        break;
      case 'stop':
        if (paddleInput.currentDirection !== 'none') {
          paddle.velocity = 0;
          paddleInput.up = false;
          paddleInput.down = false;
          paddleInput.currentDirection = 'none';
        }
        break;
    }
  }

  // Public API
  public getState(): GameState {
    return { ...this.state };
  }

  public getConfig(): GameConfig {
    return { ...this.config };
  }

  public pause(): void {
    this.state.gameStatus = 'paused';
  }

  public resume(): void {
    if (this.state.gameStatus === 'paused') {
      this.state.gameStatus = 'playing';
      this.startGameLoop();
    }
  }

  public stop(): void {
    this.state.gameStatus = 'finished';
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  public destroy(): void {
    this.stop();
    this.disableAI();
    this.inputHandler.destroy();
    if (this.wsService) {
      this.wsService.disconnect();
    }
  }

  // Event handlers
  public onScore(callback: (score: { player1: number; player2: number }) => void): void {
    this.scoreChangeHandler = callback;
  }

  public onGameEnd(callback: (winner: string) => void): void {
    this.gameEndHandler = callback;
  }

  public onStateChange(callback: (state: GameState) => void): void {
    this.stateChangeHandler = callback;
  }

  public setAIDifficulty(difficulty: 'easy' | 'medium' | 'hard'): void {
    this.aiDifficulty = difficulty;
    this.logger.info(`AI difficulty changed to: ${difficulty}`);
  }

  public getAIDifficulty(): 'easy' | 'medium' | 'hard' {
    return this.aiDifficulty;
  }
}
