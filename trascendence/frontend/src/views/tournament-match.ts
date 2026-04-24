/**
 * Tournament Match View - Local/AI match for tournaments
 */

import { Logger } from '../utils/logger.js';
import type { ViewContext } from '../types/app-context.js';

interface Match {
    id: number;
    tournament_id: number;
    player1_alias: string;
    player2_alias: string;
    player1_score: number;
    player2_score: number;
    match_type: 'local' | 'ai' | 'remote';
    status: string;
}

export class TournamentMatchView {
    private logger: Logger;
    private element: HTMLElement | null = null;
    private context: ViewContext | null = null;
    private matchId: number = 0;
    private matchType: 'local' | 'ai' = 'local';
    private match: Match | null = null;
    private canvas: HTMLCanvasElement | null = null;
    private ctx: CanvasRenderingContext2D | null = null;
    private animationId: number | null = null;

    // Game state
    private ball = { x: 400, y: 200, vx: 5, vy: 3, radius: 8 };
    private paddle1 = { x: 20, y: 150, width: 10, height: 100, vy: 0 };
    private paddle2 = { x: 770, y: 150, width: 10, height: 100, vy: 0 };
    private score1 = 0;
    private score2 = 0;
    private gameRunning = false;
    private gameFinished = false;
    private winningScore = 5;

    // AI state
    private aiLastUpdate = 0;
    private aiUpdateInterval = 1000; // 1 second as per requirements

    constructor() {
        this.logger = new Logger('TournamentMatchView');

        // Parse URL parameters
        const params = new URLSearchParams(window.location.search);
        this.matchId = parseInt(params.get('match') || '0');
        this.matchType = (params.get('type') as 'local' | 'ai') || 'local';
    }

    public setContext(context: ViewContext): void {
        this.context = context;
    }

    public async render(): Promise<HTMLElement> {
        this.element = document.createElement('div');
        this.element.className = 'tournament-match-view';

        // Load match data
        await this.loadMatch();

        if (!this.match) {
            this.element.innerHTML = `
        <div class="error-message">
          <h2>Match not found</h2>
          <button class="btn btn-primary back-btn">Back to Tournament</button>
        </div>
      `;
            return this.element;
        }

        this.element.innerHTML = `
      <div class="match-container">
        <div class="match-header">
          <button class="btn btn-secondary back-btn">← Back</button>
          <h1>🏆 Tournament Match</h1>
          <div class="match-type-badge">${this.matchType === 'local' ? '🎮 Local' : '🤖 vs AI'}</div>
        </div>

        <div class="match-info">
          <div class="player-card player1">
            <h3>${this.escapeHtml(this.match.player1_alias)}</h3>
            <div class="score" id="score1">${this.score1}</div>
          </div>
          <div class="vs">VS</div>
          <div class="player-card player2">
            <h3>${this.escapeHtml(this.match.player2_alias)}</h3>
            <div class="score" id="score2">${this.score2}</div>
          </div>
        </div>

        <div class="canvas-container">
          <canvas id="game-canvas" width="800" height="400"></canvas>
          <div class="game-overlay" id="game-overlay">
            <div class="overlay-content">
              <h2>Ready to Play?</h2>
              <p class="controls-info">
                ${this.matchType === 'local'
                ? 'Player 1: W/S | Player 2: ↑/↓'
                : 'Your Controls: W/S or ↑/↓'}
              </p>
              <button class="btn btn-primary" id="start-btn">Start Match</button>
            </div>
          </div>
        </div>

        <div class="match-controls">
          <button class="btn btn-outline" id="pause-btn" disabled>Pause</button>
          <button class="btn btn-outline" id="reset-btn">Reset</button>
        </div>
      </div>
    `;

        return this.element;
    }

    public async init(): Promise<void> {
        if (!this.element) return;

        this.canvas = this.element.querySelector('#game-canvas') as HTMLCanvasElement;
        this.ctx = this.canvas?.getContext('2d') || null;

        if (!this.ctx) {
            this.logger.error('Failed to get canvas context');
            return;
        }

        this.attachEventListeners();
        this.drawInitialState();
    }

    private attachEventListeners(): void {
        if (!this.element) return;

        // Back button
        const backBtn = this.element.querySelector('.back-btn');
        if (backBtn) {
            backBtn.addEventListener('click', () => this.handleBack());
        }

        // Start button
        const startBtn = this.element.querySelector('#start-btn');
        if (startBtn) {
            startBtn.addEventListener('click', () => this.startGame());
        }

        // Pause button
        const pauseBtn = this.element.querySelector('#pause-btn');
        if (pauseBtn) {
            pauseBtn.addEventListener('click', () => this.togglePause());
        }

        // Reset button
        const resetBtn = this.element.querySelector('#reset-btn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => this.resetGame());
        }

        // Keyboard controls
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));
    }

    private handleKeyDown(event: KeyboardEvent): void {
        // Ignore if typing in input
        const target = event.target as HTMLElement;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
            return;
        }

        if (!this.gameRunning || this.gameFinished) return;

        let keyHandled = false;

        // Player 1 controls (W/S)
        if (event.code === 'KeyW') {
            this.paddle1.vy = -6;
            keyHandled = true;
        } else if (event.code === 'KeyS') {
            this.paddle1.vy = 6;
            keyHandled = true;
        }

        // Player 2 controls (Arrow keys) - only for local mode
        if (this.matchType === 'local') {
            if (event.code === 'ArrowUp') {
                this.paddle2.vy = -6;
                keyHandled = true;
            } else if (event.code === 'ArrowDown') {
                this.paddle2.vy = 6;
                keyHandled = true;
            }
        } else {
            // AI mode: player can use arrows too
            if (event.code === 'ArrowUp') {
                this.paddle1.vy = -6;
                keyHandled = true;
            } else if (event.code === 'ArrowDown') {
                this.paddle1.vy = 6;
                keyHandled = true;
            }
        }

        // Prevent default browser behavior for game keys
        if (keyHandled) {
            event.preventDefault();
            event.stopPropagation();
        }
    }

    private handleKeyUp(event: KeyboardEvent): void {
        const target = event.target as HTMLElement;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
            return;
        }

        if (!this.gameRunning) return;

        let keyHandled = false;

        // Player 1
        if (event.code === 'KeyW' || event.code === 'KeyS') {
            this.paddle1.vy = 0;
            keyHandled = true;
        }

        // Player 2 (local mode only)
        if (this.matchType === 'local') {
            if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
                this.paddle2.vy = 0;
                keyHandled = true;
            }
        } else {
            if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
                this.paddle1.vy = 0;
                keyHandled = true;
            }
        }

        // Prevent default browser behavior for game keys
        if (keyHandled) {
            event.preventDefault();
            event.stopPropagation();
        }
    }

    private async loadMatch(): Promise<void> {
        if (!this.context || !this.matchId) return;

        try {
            const response = await this.context.apiService.getMatch(this.matchId);
            this.match = response.match;
            this.logger.info('Match loaded:', this.match);
        } catch (error) {
            this.logger.error('Failed to load match:', error);
        }
    }

    private startGame(): void {
        const overlay = this.element?.querySelector('#game-overlay') as HTMLElement;
        if (overlay) {
            overlay.style.display = 'none';
        }

        const pauseBtn = this.element?.querySelector('#pause-btn') as HTMLButtonElement;
        if (pauseBtn) {
            pauseBtn.disabled = false;
        }

        this.gameRunning = true;
        this.gameLoop();
    }

    private togglePause(): void {
        this.gameRunning = !this.gameRunning;
        const pauseBtn = this.element?.querySelector('#pause-btn') as HTMLButtonElement;
        if (pauseBtn) {
            pauseBtn.textContent = this.gameRunning ? 'Pause' : 'Resume';
        }

        if (this.gameRunning) {
            this.gameLoop();
        }
    }

    private resetGame(): void {
        this.score1 = 0;
        this.score2 = 0;
        this.gameFinished = false;
        this.resetBall();
        this.paddle1.y = 150;
        this.paddle2.y = 150;
        this.updateScores();

        const overlay = this.element?.querySelector('#game-overlay') as HTMLElement;
        if (overlay) {
            overlay.style.display = 'flex';
            const content = overlay.querySelector('.overlay-content h2');
            if (content) {
                content.textContent = 'Ready to Play?';
            }
        }
    }

    private gameLoop(): void {
        if (!this.gameRunning || this.gameFinished) return;

        this.update();
        this.draw();

        this.animationId = requestAnimationFrame(() => this.gameLoop());
    }

    private update(): void {
        // Update paddles
        this.paddle1.y += this.paddle1.vy;
        this.paddle2.y += this.paddle2.vy;

        // Keep paddles in bounds
        this.paddle1.y = Math.max(0, Math.min(400 - this.paddle1.height, this.paddle1.y));
        this.paddle2.y = Math.max(0, Math.min(400 - this.paddle2.height, this.paddle2.y));

        // AI logic (1 second refresh)
        if (this.matchType === 'ai') {
            const now = Date.now();
            if (now - this.aiLastUpdate >= this.aiUpdateInterval) {
                this.updateAI();
                this.aiLastUpdate = now;
            }
        }

        // Update ball
        this.ball.x += this.ball.vx;
        this.ball.y += this.ball.vy;

        // Ball collision with top/bottom
        if (this.ball.y - this.ball.radius <= 0 || this.ball.y + this.ball.radius >= 400) {
            this.ball.vy *= -1;
        }

        // Ball collision with paddles
        if (this.checkPaddleCollision(this.paddle1) || this.checkPaddleCollision(this.paddle2)) {
            this.ball.vx *= -1.05; // Slight speed increase
            this.ball.vy += (Math.random() - 0.5) * 2; // Add randomness
        }

        // Scoring
        if (this.ball.x - this.ball.radius <= 0) {
            this.score2++;
            this.updateScores();
            this.resetBall();
            this.checkWin();
        } else if (this.ball.x + this.ball.radius >= 800) {
            this.score1++;
            this.updateScores();
            this.resetBall();
            this.checkWin();
        }
    }

    private updateAI(): void {
        // Simple AI: move towards ball Y position
        const paddleCenter = this.paddle2.y + this.paddle2.height / 2;
        const diff = this.ball.y - paddleCenter;

        if (Math.abs(diff) > 10) {
            this.paddle2.vy = diff > 0 ? 6 : -6;
        } else {
            this.paddle2.vy = 0;
        }
    }

    private checkPaddleCollision(paddle: typeof this.paddle1): boolean {
        return (
            this.ball.x - this.ball.radius <= paddle.x + paddle.width &&
            this.ball.x + this.ball.radius >= paddle.x &&
            this.ball.y + this.ball.radius >= paddle.y &&
            this.ball.y - this.ball.radius <= paddle.y + paddle.height
        );
    }

    private resetBall(): void {
        this.ball.x = 400;
        this.ball.y = 200;
        this.ball.vx = (Math.random() > 0.5 ? 1 : -1) * 5;
        this.ball.vy = (Math.random() - 0.5) * 6;
    }

    private updateScores(): void {
        const score1El = this.element?.querySelector('#score1');
        const score2El = this.element?.querySelector('#score2');
        if (score1El) score1El.textContent = String(this.score1);
        if (score2El) score2El.textContent = String(this.score2);
    }

    private async checkWin(): Promise<void> {
        if (this.score1 >= this.winningScore || this.score2 >= this.winningScore) {
            this.gameFinished = true;
            this.gameRunning = false;

            const winner = this.score1 >= this.winningScore ? this.match!.player1_alias : this.match!.player2_alias;

            // Show winner overlay
            const overlay = this.element?.querySelector('#game-overlay') as HTMLElement;
            if (overlay) {
                overlay.style.display = 'flex';
                overlay.innerHTML = `
          <div class="overlay-content">
            <h2>🏆 ${this.escapeHtml(winner)} Wins!</h2>
            <p class="final-score">${this.score1} - ${this.score2}</p>
            <div class="winner-actions">
              <button class="btn btn-primary" id="save-result-btn">Save Result & Continue</button>
              <button class="btn btn-outline" id="play-again-btn">Play Again</button>
            </div>
          </div>
        `;

                const saveBtn = overlay.querySelector('#save-result-btn');
                const playAgainBtn = overlay.querySelector('#play-again-btn');

                if (saveBtn) {
                    saveBtn.addEventListener('click', () => this.saveResult());
                }
                if (playAgainBtn) {
                    playAgainBtn.addEventListener('click', () => this.resetGame());
                }
            }
        }
    }

    private async saveResult(): Promise<void> {
        if (!this.context || !this.match) return;

        try {
            const winnerAlias = this.score1 >= this.winningScore
                ? this.match.player1_alias
                : this.match.player2_alias;

            await this.context.apiService.recordMatchResult(this.matchId, {
                winnerAlias,
                player1Score: this.score1,
                player2Score: this.score2
            });

            this.showSuccess('Result saved! Loading next match...');

            // Get next pending match in the same tournament
            const nextMatch = await this.getNextPendingMatch();

            setTimeout(() => {
                if (this.context?.router && this.match) {
                    if (nextMatch) {
                        // Navigate to next match
                        this.logger.info('Navigating to next match:', nextMatch.id);
                        this.context.router.navigate(`/tournament-match?match=${nextMatch.id}&type=${this.matchType}`);
                    } else {
                        // No more matches, return to bracket
                        this.logger.info('No more pending matches, returning to bracket');
                        this.context.router.navigate(`/tournament/${this.match.tournament_id}`);
                    }
                }
            }, 1500);

        } catch (error: any) {
            this.logger.error('Failed to save result:', error);
            this.showError(error.message || 'Failed to save result');
        }
    }

    private async getNextPendingMatch(): Promise<any | null> {
        if (!this.context || !this.match) return null;

        try {
            const response = await this.context.apiService.getTournamentMatches(this.match.tournament_id);
            const matches = response.matches || [];

            // Find next pending match in the same round or next round
            const currentRound = this.match.round_number;

            // First, try to find pending matches in current round
            let nextMatch = matches.find((m: any) =>
                m.status === 'pending' &&
                m.round_number === currentRound &&
                m.id !== this.matchId
            );

            // If no matches in current round, try next round
            if (!nextMatch) {
                nextMatch = matches.find((m: any) =>
                    m.status === 'pending' &&
                    m.round_number > currentRound
                );
            }

            return nextMatch || null;
        } catch (error) {
            this.logger.error('Failed to get next match:', error);
            return null;
        }
    }

    private drawInitialState(): void {
        if (!this.ctx) return;
        this.draw();
    }

    private draw(): void {
        if (!this.ctx || !this.canvas) return;

        // Clear canvas
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, 800, 400);

        // Draw center line
        this.ctx.strokeStyle = '#444';
        this.ctx.setLineDash([10, 10]);
        this.ctx.beginPath();
        this.ctx.moveTo(400, 0);
        this.ctx.lineTo(400, 400);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        // Draw paddles
        this.ctx.fillStyle = '#fff';
        this.ctx.fillRect(this.paddle1.x, this.paddle1.y, this.paddle1.width, this.paddle1.height);
        this.ctx.fillRect(this.paddle2.x, this.paddle2.y, this.paddle2.width, this.paddle2.height);

        // Draw ball
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
        this.ctx.fill();
    }

    private handleBack(): void {
        if (this.context?.router && this.match) {
            this.context.router.navigate(`/tournament/${this.match.tournament_id}`);
        }
    }

    private showSuccess(message: string): void {
        const notification = document.createElement('div');
        notification.className = 'notification notification-success';
        notification.textContent = message;
        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 3000);
    }

    private showError(message: string): void {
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
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        this.element = null;
        this.context = null;
    }
}
