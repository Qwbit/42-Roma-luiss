/**
 * Game Store - Manages game state and tournament data
 */

import { Logger } from '../utils/logger.js';

export interface GameState {
  ball: {
    x: number;
    y: number;
    vx: number;
    vy: number;
  };
  paddles: {
    left: { y: number; score: number };
    right: { y: number; score: number };
  };
  gameWidth: number;
  gameHeight: number;
  isPlaying: boolean;
  isPaused: boolean;
  gameMode: 'local' | 'remote' | 'ai';
  matchId?: string;
  roomId?: string;
}

export interface Tournament {
  id: string;
  name: string;
  status: 'open' | 'in_progress' | 'completed';
  participants: TournamentParticipant[];
  bracket: BracketMatch[];
  currentMatch?: BracketMatch;
  maxParticipants: number;
}

export interface TournamentParticipant {
  id?: string;
  alias: string;
  isRegistered: boolean;
  seed?: number;
  eliminated?: boolean;
}

export interface BracketMatch {
  id: string;
  player1: string;
  player2: string;
  player1Score: number;
  player2Score: number;
  winner?: string;
  round: number;
  matchNumber: number;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface MatchHistory {
  id: string;
  opponent: string;
  result: 'win' | 'loss' | 'draw';
  score: string;
  date: string;
  duration: number;
  gameMode: string;
}

export interface UserStats {
  totalMatches: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  currentStreak: number;
  longestStreak: number;
  averageScore: number;
  totalPlayTime: number;
}

export class GameStore {
  private logger: Logger;
  private gameState: GameState;
  private currentTournament: Tournament | null = null;
  private matchHistory: MatchHistory[] = [];
  private userStats: UserStats;
  private listeners: Map<string, Set<Function>> = new Map();

  constructor() {
    this.logger = new Logger('GameStore');

    // Initialize default game state
    this.gameState = {
      ball: { x: 400, y: 200, vx: 3, vy: 2 },
      paddles: {
        left: { y: 160, score: 0 },
        right: { y: 160, score: 0 }
      },
      gameWidth: 800,
      gameHeight: 400,
      isPlaying: false,
      isPaused: false,
      gameMode: 'local'
    };

    // Initialize user stats
    this.userStats = {
      totalMatches: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      winRate: 0,
      currentStreak: 0,
      longestStreak: 0,
      averageScore: 0,
      totalPlayTime: 0
    };
  }

  async init(): Promise<void> {
    try {
      this.logger.info('Initializing game store...');

      // Load saved game data from localStorage
      this.loadFromStorage();

      this.logger.info('Game store initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize game store:', error);
      throw error;
    }
  }

  // Game State Management
  getGameState(): GameState {
    return { ...this.gameState };
  }

  updateGameState(updates: Partial<GameState>): void {
    this.gameState = { ...this.gameState, ...updates };
    this.emit('gameStateChanged', this.gameState);
    this.saveToStorage();
  }

  resetGameState(): void {
    this.gameState = {
      ...this.gameState,
      ball: { x: 400, y: 200, vx: 3, vy: 2 },
      paddles: {
        left: { y: 160, score: 0 },
        right: { y: 160, score: 0 }
      },
      isPlaying: false,
      isPaused: false
    };
    this.emit('gameStateChanged', this.gameState);
  }

  // Tournament Management
  getCurrentTournament(): Tournament | null {
    return this.currentTournament;
  }

  setCurrentTournament(tournament: Tournament | null): void {
    this.currentTournament = tournament;
    this.emit('tournamentChanged', tournament);
    this.saveToStorage();
  }

  joinTournament(alias: string): void {
    if (!this.currentTournament) {
      this.logger.error('No active tournament to join');
      return;
    }

    const participant: TournamentParticipant = {
      alias,
      isRegistered: false,
      seed: this.currentTournament.participants.length + 1
    };

    this.currentTournament.participants.push(participant);
    this.emit('tournamentChanged', this.currentTournament);
    this.saveToStorage();
  }

  // Match History
  getMatchHistory(): MatchHistory[] {
    return [...this.matchHistory];
  }

  addMatchToHistory(match: MatchHistory): void {
    this.matchHistory.unshift(match);

    // Keep only last 100 matches
    if (this.matchHistory.length > 100) {
      this.matchHistory = this.matchHistory.slice(0, 100);
    }

    this.updateUserStats(match);
    this.emit('matchHistoryChanged', this.matchHistory);
    this.saveToStorage();
  }

  // User Statistics
  getUserStats(): UserStats {
    return { ...this.userStats };
  }

  private updateUserStats(match: MatchHistory): void {
    this.userStats.totalMatches++;

    if (match.result === 'win') {
      this.userStats.wins++;
      this.userStats.currentStreak++;
      this.userStats.longestStreak = Math.max(
        this.userStats.longestStreak,
        this.userStats.currentStreak
      );
    } else if (match.result === 'loss') {
      this.userStats.losses++;
      this.userStats.currentStreak = 0;
    } else {
      this.userStats.draws++;
    }

    this.userStats.winRate = this.userStats.totalMatches > 0
      ? (this.userStats.wins / this.userStats.totalMatches) * 100
      : 0;

    this.userStats.totalPlayTime += match.duration;

    this.emit('userStatsChanged', this.userStats);
  }

  // Event System
  on(event: string, callback: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  off(event: string, callback: Function): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(callback);
    }
  }

  private emit(event: string, data: any): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          this.logger.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  // Persistence
  private saveToStorage(): void {
    try {
      const data = {
        currentTournament: this.currentTournament,
        matchHistory: this.matchHistory,
        userStats: this.userStats,
        gameState: {
          gameWidth: this.gameState.gameWidth,
          gameHeight: this.gameState.gameHeight
        }
      };

      localStorage.setItem('ft_transcendence_game_data', JSON.stringify(data));
    } catch (error) {
      this.logger.warn('Failed to save game data to storage:', error);
    }
  }

  private loadFromStorage(): void {
    try {
      const data = localStorage.getItem('ft_transcendence_game_data');
      if (data) {
        const parsed = JSON.parse(data);

        if (parsed.currentTournament) {
          this.currentTournament = parsed.currentTournament;
        }

        if (parsed.matchHistory) {
          this.matchHistory = parsed.matchHistory;
        }

        if (parsed.userStats) {
          this.userStats = { ...this.userStats, ...parsed.userStats };
        }

        if (parsed.gameState) {
          this.gameState = { ...this.gameState, ...parsed.gameState };
        }
      }
    } catch (error) {
      this.logger.warn('Failed to load game data from storage:', error);
    }
  }

  // Utility Methods
  clearAllData(): void {
    this.currentTournament = null;
    this.matchHistory = [];
    this.userStats = {
      totalMatches: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      winRate: 0,
      currentStreak: 0,
      longestStreak: 0,
      averageScore: 0,
      totalPlayTime: 0
    };

    localStorage.removeItem('ft_transcendence_game_data');

    this.emit('tournamentChanged', null);
    this.emit('matchHistoryChanged', []);
    this.emit('userStatsChanged', this.userStats);
  }

  // Game Mode Helpers
  isLocalGame(): boolean {
    return this.gameState.gameMode === 'local';
  }

  isRemoteGame(): boolean {
    return this.gameState.gameMode === 'remote';
  }

  isAIGame(): boolean {
    return this.gameState.gameMode === 'ai';
  }

  // Tournament Helpers
  canJoinTournament(): boolean {
    return this.currentTournament?.status === 'open' &&
           this.currentTournament.participants.length < this.currentTournament.maxParticipants;
  }

  isTournamentInProgress(): boolean {
    return this.currentTournament?.status === 'in_progress';
  }

  getTournamentProgress(): number {
    if (!this.currentTournament) return 0;

    const totalMatches = this.currentTournament.bracket.length;
    const completedMatches = this.currentTournament.bracket.filter(
      match => match.status === 'completed'
    ).length;

    return totalMatches > 0 ? (completedMatches / totalMatches) * 100 : 0;
  }
}
