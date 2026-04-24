/**
 * Pong Physics Engine
 * Authentic 1972 Pong physics with collision detection
 */

import { GameConfig, GameState } from './engine.js';
import { Logger } from '../utils/logger.js';

export class GamePhysics {
  private config: GameConfig;
  private logger: Logger;

  constructor(config: GameConfig) {
    this.config = config;
    this.logger = new Logger('GamePhysics');
  }

  public updateBall(state: GameState, deltaTime: number): void {
    const ball = state.ball;
    const timeMultiplier = deltaTime / 16.67; // Normalize to 60 FPS

    // Update ball position
    ball.x += ball.vx * timeMultiplier;
    ball.y += ball.vy * timeMultiplier;

    // Top and bottom wall collisions
    if (ball.y - ball.radius <= 0) {
      ball.y = ball.radius;
      ball.vy = Math.abs(ball.vy); // Ensure ball bounces down
      this.playBounceSound();
    } else if (ball.y + ball.radius >= this.config.height) {
      ball.y = this.config.height - ball.radius;
      ball.vy = -Math.abs(ball.vy); // Ensure ball bounces up
      this.playBounceSound();
    }
  }

  public updatePaddles(state: GameState, deltaTime: number): void {
    // Paddles are updated by input handlers
    // This method can be used for AI paddle movement or momentum

    // Ensure paddles stay within bounds
    this.constrainPaddle(state.paddle1);
    this.constrainPaddle(state.paddle2);
  }

  private constrainPaddle(paddle: any): void {
    if (paddle.y < 0) {
      paddle.y = 0;
    } else if (paddle.y + paddle.height > this.config.height) {
      paddle.y = this.config.height - paddle.height;
    }
  }

  public checkCollisions(state: GameState): void {
    const ball = state.ball;
    const paddle1 = state.paddle1;
    const paddle2 = state.paddle2;

    // Check collision with paddle 1 (left)
    if (this.ballPaddleCollision(ball, paddle1)) {
      this.handlePaddleCollision(ball, paddle1, 'left');
    }

    // Check collision with paddle 2 (right)
    if (this.ballPaddleCollision(ball, paddle2)) {
      this.handlePaddleCollision(ball, paddle2, 'right');
    }
  }

  private ballPaddleCollision(ball: any, paddle: any): boolean {
    // AABB collision detection with circle
    const closestX = Math.max(paddle.x, Math.min(ball.x, paddle.x + paddle.width));
    const closestY = Math.max(paddle.y, Math.min(ball.y, paddle.y + paddle.height));

    const distanceX = ball.x - closestX;
    const distanceY = ball.y - closestY;
    const distanceSquared = distanceX * distanceX + distanceY * distanceY;

    return distanceSquared < (ball.radius * ball.radius);
  }

  private handlePaddleCollision(ball: any, paddle: any, side: 'left' | 'right'): void {
    // Calculate collision point relative to paddle center
    const paddleCenter = paddle.y + paddle.height / 2;
    const collisionPoint = (ball.y - paddleCenter) / (paddle.height / 2);

    // Clamp collision point to [-1, 1]
    const normalizedCollision = Math.max(-1, Math.min(1, collisionPoint));

    // Calculate new velocity based on collision point
    const maxBounceAngle = Math.PI / 4; // 45 degrees
    const bounceAngle = normalizedCollision * maxBounceAngle;

    // Set new velocity direction
    const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);

    if (side === 'left') {
      ball.vx = Math.abs(speed * Math.cos(bounceAngle));
      ball.x = paddle.x + paddle.width + ball.radius; // Prevent ball from sticking
    } else {
      ball.vx = -Math.abs(speed * Math.cos(bounceAngle));
      ball.x = paddle.x - ball.radius; // Prevent ball from sticking
    }

    ball.vy = speed * Math.sin(bounceAngle);

    // Add slight speed increase for excitement (optional)
    const speedIncrease = 1.02;
    ball.vx *= speedIncrease;
    ball.vy *= speedIncrease;

    // Cap maximum speed
    const maxSpeed = this.config.ballSpeed * 2;
    const currentSpeed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
    if (currentSpeed > maxSpeed) {
      const ratio = maxSpeed / currentSpeed;
      ball.vx *= ratio;
      ball.vy *= ratio;
    }

    this.playBounceSound();
    this.logger.debug(`Paddle collision: angle=${bounceAngle.toFixed(2)}, speed=${currentSpeed.toFixed(2)}`);
  }

  public checkScoring(state: GameState): 1 | 2 | null {
    const ball = state.ball;

    // Check if ball went past left paddle (player 2 scores)
    if (ball.x + ball.radius < 0) {
      this.logger.info('Player 2 scores!');
      this.playScoreSound();
      this.resetBallPosition(state);
      return 2;
    }

    // Check if ball went past right paddle (player 1 scores)
    if (ball.x - ball.radius > this.config.width) {
      this.logger.info('Player 1 scores!');
      this.playScoreSound();
      this.resetBallPosition(state);
      return 1;
    }

    return null;
  }

  private resetBallPosition(state: GameState): void {
    const ball = state.ball;

    // Reset to center
    ball.x = this.config.width / 2;
    ball.y = this.config.height / 2;

    // Random direction but ensure minimum angle
    const minAngle = Math.PI / 6; // 30 degrees
    const maxAngle = Math.PI / 3; // 60 degrees
    const angle = minAngle + Math.random() * (maxAngle - minAngle);

    // Random side
    const direction = Math.random() > 0.5 ? 1 : -1;
    const verticalDirection = Math.random() > 0.5 ? 1 : -1;

    ball.vx = this.config.ballSpeed * Math.cos(angle) * direction;
    ball.vy = this.config.ballSpeed * Math.sin(angle) * verticalDirection;
  }

  // AI Physics Helpers
  public predictBallPosition(state: GameState, timeAhead: number): { x: number; y: number } {
    const ball = state.ball;
    let x = ball.x;
    let y = ball.y;
    let vx = ball.vx;
    let vy = ball.vy;

    const steps = Math.ceil(timeAhead / 16.67); // Simulate at 60 FPS
    const stepTime = timeAhead / steps;

    for (let i = 0; i < steps; i++) {
      x += vx * stepTime;
      y += vy * stepTime;

      // Handle wall bounces
      if (y <= 0 || y >= this.config.height) {
        vy = -vy;
        y = Math.max(0, Math.min(this.config.height, y));
      }

      // Stop prediction if ball would hit a paddle
      if (x <= 30 || x >= this.config.width - 30) {
        break;
      }
    }

    return { x, y };
  }

  public calculateOptimalPaddlePosition(state: GameState, paddleIndex: 1 | 2): number {
    const paddle = paddleIndex === 1 ? state.paddle1 : state.paddle2;
    const ball = state.ball;

    // Predict where the ball will be when it reaches the paddle
    const paddleX = paddle.x + paddle.width / 2;
    const timeToReachPaddle = Math.abs(ball.x - paddleX) / Math.abs(ball.vx);

    const prediction = this.predictBallPosition(state, timeToReachPaddle);

    // Calculate optimal paddle center position
    const optimalY = prediction.y - paddle.height / 2;

    // Constrain to game bounds
    return Math.max(0, Math.min(this.config.height - paddle.height, optimalY));
  }

  // Sound effects (placeholder - implement with Web Audio API if needed)
  private playBounceSound(): void {
    // Implement bounce sound effect
    if (this.config.gameMode !== 'remote') {
      // Only play sounds for local games to avoid audio conflicts
      this.createBeep(200, 0.1);
    }
  }

  private playScoreSound(): void {
    // Implement score sound effect
    if (this.config.gameMode !== 'remote') {
      this.createBeep(400, 0.3);
    }
  }

  private createBeep(frequency: number, duration: number): void {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = frequency;
      oscillator.type = 'square';

      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + duration);
    } catch (error) {
      // Audio not supported or blocked
      this.logger.debug('Audio not available:', error);
    }
  }

  // Utility methods for game analysis
  public getBallSpeed(state: GameState): number {
    const ball = state.ball;
    return Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
  }

  public getBallAngle(state: GameState): number {
    const ball = state.ball;
    return Math.atan2(ball.vy, ball.vx);
  }

  public getTimeToReachPaddle(state: GameState, paddleIndex: 1 | 2): number {
    const paddle = paddleIndex === 1 ? state.paddle1 : state.paddle2;
    const ball = state.ball;

    const paddleX = paddle.x + paddle.width / 2;
    const distance = Math.abs(ball.x - paddleX);

    return distance / Math.abs(ball.vx);
  }

  // Collision detection utilities
  public isPointInPaddle(x: number, y: number, paddle: any): boolean {
    return x >= paddle.x &&
           x <= paddle.x + paddle.width &&
           y >= paddle.y &&
           y <= paddle.y + paddle.height;
  }

  public getDistanceToPaddle(ball: any, paddle: any): number {
    const closestX = Math.max(paddle.x, Math.min(ball.x, paddle.x + paddle.width));
    const closestY = Math.max(paddle.y, Math.min(ball.y, paddle.y + paddle.height));

    const distanceX = ball.x - closestX;
    const distanceY = ball.y - closestY;

    return Math.sqrt(distanceX * distanceX + distanceY * distanceY);
  }
}
