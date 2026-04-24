/**
 * API Service for HTTP requests
 * Handles authentication, error handling, and request/response processing
 */

import { Logger } from '../utils/logger.js';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  status?: number;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
  retries?: number;
}

export class ApiService {
  private baseUrl: string;
  private authToken: string | null = null;
  private logger: Logger;
  private defaultTimeout: number = 10000; // 10 seconds
  private defaultRetries: number = 3;

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || import.meta.env.VITE_API_URL || '/api';
    this.logger = new Logger('ApiService');

    if (typeof window !== 'undefined') {
      const storedToken = window.localStorage?.getItem('auth_token');
      if (storedToken) {
        this.authToken = storedToken;
      }
    }
  }

  public setAuthToken(token: string): void {
    this.authToken = token;
    this.logger.debug('Auth token set');
  }

  public clearAuthToken(): void {
    this.authToken = null;
    this.logger.debug('Auth token cleared');
  }

  public async get<T = any>(endpoint: string, options: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  public async post<T = any>(endpoint: string, data?: any, options: Omit<RequestOptions, 'method'> = {}): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'POST', body: data });
  }

  public async put<T = any>(endpoint: string, data?: any, options: Omit<RequestOptions, 'method'> = {}): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'PUT', body: data });
  }

  public async delete<T = any>(endpoint: string, data?: any, options: Omit<RequestOptions, 'method'> = {}): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE', body: data });
  }

  public async patch<T = any>(endpoint: string, data?: any, options: Omit<RequestOptions, 'method'> = {}): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'PATCH', body: data });
  }

  private async request<T = any>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const {
      method = 'GET',
      headers = {},
      body,
      timeout = this.defaultTimeout,
      retries = this.defaultRetries
    } = options;

    const url = this.buildUrl(endpoint);
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        this.logger.debug(`${method} ${url} (attempt ${attempt + 1}/${retries + 1})`);

        const response = await this.fetchWithTimeout(url, {
          method,
          headers: this.buildHeaders(headers),
          body: this.buildBody(body),
        }, timeout);

        const result = await this.processResponse<T>(response);

        if (attempt > 0) {
          this.logger.info(`Request succeeded on attempt ${attempt + 1}`);
        }

        return result;
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(`Request attempt ${attempt + 1} failed:`, error);

        // Don't retry on client errors (4xx) or auth errors
        if (this.isClientError(error) || this.isAuthError(error)) {
          break;
        }

        // Wait before retrying (exponential backoff)
        if (attempt < retries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 5000);
          await this.sleep(delay);
        }
      }
    }

    this.logger.error(`Request failed after ${retries + 1} attempts:`, lastError);
    throw lastError;
  }

  private buildUrl(endpoint: string): string {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return `${this.baseUrl}${cleanEndpoint}`;
  }

  private buildHeaders(customHeaders: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...customHeaders
    };

    if (typeof window !== 'undefined') {
      const storedToken = window.localStorage?.getItem('auth_token');
      if (storedToken !== this.authToken) {
        this.authToken = storedToken;
      }
    }

    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }

    return headers;
  }

  private buildBody(data: any): string | FormData | null {
    if (!data) return null;

    // Handle FormData (for file uploads)
    if (data instanceof FormData) {
      return data;
    }

    // Handle JSON data
    if (typeof data === 'object') {
      return JSON.stringify(data);
    }

    return String(data);
  }

  private async fetchWithTimeout(url: string, options: RequestInit, timeout: number): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`Request timeout after ${timeout}ms`);
      }
      throw error;
    }
  }

  private async processResponse<T>(response: Response): Promise<T> {
    const contentType = response.headers.get('content-type');
    const isJson = contentType?.includes('application/json');

    let data: any;
    try {
      const rawText = await response.text();
      data = (isJson && rawText) ? JSON.parse(rawText) : rawText;
    } catch (error) {
      throw new Error(`Failed to parse response: ${error}`);
    }

    if (!response.ok) {
      const error = new Error(data.message || data.error || `HTTP ${response.status}`);
      (error as any).status = response.status;
      (error as any).data = data;
      throw error;
    }

    return data;
  }

  private isClientError(error: any): boolean {
    return error.status >= 400 && error.status < 500;
  }

  private isAuthError(error: any): boolean {
    return error.status === 401 || error.status === 403;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Convenience methods for common API calls
  public async getCurrentUser(): Promise<any> {
    const response = await this.get('/users/profile');
    // Backend returns { success: true, user: {...} }
    return response;
  }

  public async updateProfile(data: any): Promise<any> {
    return this.put('/users/profile', data);
  }

  public async getUserStats(): Promise<any> {
    return this.get('/users/stats');
  }

  public async getFriends(): Promise<any> {
    return this.get('/users/friends');
  }

  public async getMatchHistory(limit: number = 5): Promise<any> {
    return this.get(`/users/match-history?limit=${limit}`);
  }

  public async uploadAvatar(file: File): Promise<any> {
    const formData = new FormData();
    formData.append('avatar', file);

    return this.request('/users/avatar', {
      method: 'POST',
      body: formData,
      headers: {} // Let browser set Content-Type for FormData
    });
  }

  public async addFriend(displayName: string): Promise<any> {
    return this.post('/auth/friends', { displayName });
  }

  public async searchUsers(query: string): Promise<any> {
    return this.get(`/users/search?q=${encodeURIComponent(query)}`);
  }

  public async sendFriendRequest(displayName: string): Promise<any> {
    return this.post('/auth/friend-request', { displayName });
  }

  public async getPendingRequests(): Promise<any> {
    return this.get('/auth/pending-requests');
  }

  public async respondToFriendRequest(requesterId: number, accept: boolean): Promise<any> {
    return this.post('/auth/respond-friend-request', { requesterId, accept });
  }

  public async setUserStatus(isOnline: boolean): Promise<any> {
    return this.post('/users/status', { isOnline });
  }

  // Admin methods
  public async getAllUsers(page: number = 1, limit: number = 20): Promise<any> {
    return this.get(`/auth/admin/users?page=${page}&limit=${limit}`);
  }

  public async deleteUser(identifier: string): Promise<any> {
    return this.delete(`/auth/admin/users/${identifier}`);
  }

  public async hardDeleteUser(identifier: string): Promise<any> {
    return this.delete(`/auth/admin/users/${identifier}/permanent`);
  }

  public async reactivateUser(identifier: string): Promise<any> {
    return this.put(`/auth/admin/users/${identifier}/reactivate`, {});
  }

  // Friendship management
  public async getAllFriendships(page: number = 1, limit: number = 50): Promise<any> {
    return this.get(`/auth/admin/friendships?page=${page}&limit=${limit}`);
  }

  public async createFriendship(requester: string, addressee: string): Promise<any> {
    return this.post('/auth/admin/friendships', { requester, addressee });
  }

  public async updateFriendshipStatus(requester: string, addressee: string, status: string): Promise<any> {
    return this.patch('/auth/admin/friendships', { requester, addressee, status });
  }

  public async deleteFriendship(requester: string, addressee: string): Promise<any> {
    return this.request('/auth/admin/friendships', {
      method: 'DELETE',
      body: { requester, addressee }
    });
  }

  public async createTournament(name: string, maxParticipants: number, userId: number, gameMode: 'local' | 'ai' | 'remote' = 'local'): Promise<any> {
    return this.post('/tournament/tournaments', { name, maxParticipants, userId, gameMode });
  }

  public async getAllTournaments(limit: number = 20, offset: number = 0): Promise<any> {
    return this.get(`/tournament/tournaments?limit=${limit}&offset=${offset}`);
  }

  public async getTournament(tournamentId: number): Promise<any> {
    return this.get(`/tournament/tournaments/${tournamentId}`);
  }

  public async joinTournamentById(tournamentId: number, userId: number, alias: string): Promise<any> {
    return this.post(`/tournament/tournaments/${tournamentId}/join`, { userId, alias });
  }

  public async leaveTournamentById(tournamentId: number, userId: number): Promise<any> {
    return this.post(`/tournament/tournaments/${tournamentId}/leave`, { userId });
  }

  public async deleteTournament(tournamentId: number, userId: number, userRole?: string): Promise<any> {
    return this.delete(`/tournament/tournaments/${tournamentId}`, { userId, userRole });
  }

  public async startTournament(tournamentId: number): Promise<any> {
    return this.post(`/tournament/tournaments/${tournamentId}/start`, {});
  }

  public async getTournamentMatches(tournamentId: number): Promise<any> {
    return this.get(`/tournament/tournaments/${tournamentId}/matches`);
  }

  public async getMatch(matchId: number): Promise<any> {
    return this.get(`/tournament/matches/${matchId}`);
  }

  public async recordMatchResult(matchId: number, data: {
    winnerId?: number;
    winnerAlias: string;
    player1Score: number;
    player2Score: number;
  }): Promise<any> {
    return this.post(`/tournament/matches/${matchId}/result`, data);
  }

  public async createGameRoom(matchId: number, gameType: string): Promise<any> {
    return this.post('/matchmaking/create-room', { matchId, gameType });
  }

  public async deleteRoom(roomId: string): Promise<any> {
    return this.delete(`/game/rooms/${roomId}`);
  }

  // Chat endpoints
  public async sendChatMessage(receiverId: number, message: string): Promise<any> {
    return this.post('/users/chat/send', { receiverId, message });
  }

  public async getChatMessages(userId: number, limit: number = 50): Promise<any> {
    return this.get(`/users/chat/${userId}?limit=${limit}`);
  }

  public async getUnreadChatCount(): Promise<any> {
    return this.get('/users/chat/unread/count');
  }

  // Health check
  public async healthCheck(): Promise<any> {
    return this.get('/health');
  }
}
