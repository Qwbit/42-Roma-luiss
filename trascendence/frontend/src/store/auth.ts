/**
 * Authentication Store
 * Manages user authentication state and tokens
 */

import { ApiService } from '../services/api.js';
import { Logger } from '../utils/logger.js';

export interface User {
  id: number;
  email: string;
  displayName: string;
  avatarUrl?: string;
  isOnline: boolean;
  role: string;
  stats: UserStats;
}

export interface UserStats {
  totalMatches: number;
  wins: number;
  losses: number;
  winRate: number;
  tournamentsPlayed: number;
  tournamentsWon: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  displayName: string;
}

export class AuthStore {
  private user: User | null = null;
  private token: string | null = null;
  private logger: Logger;
  private apiService: ApiService;
  private listeners: Set<(user: User | null) => void> = new Set();

  constructor() {
    this.logger = new Logger('AuthStore');
    this.apiService = new ApiService();
  }

  public async init(): Promise<void> {
    try {
      // Try to restore session from localStorage
      const storedToken = localStorage.getItem('auth_token');
      const storedUser = localStorage.getItem('auth_user');

      if (storedToken && storedUser) {
        this.token = storedToken;
        this.user = JSON.parse(storedUser);
        this.apiService.setAuthToken(storedToken);

        // Verify token is still valid
        try {
          const response = await this.apiService.getCurrentUser();
          if (response.user) {
            this.setUser(response.user);
            this.saveSession(); // Save the updated user with role
          }
        } catch (error) {
          this.logger.warn('Stored token is invalid, clearing session');
          this.clearSession();
        }
      }
    } catch (error) {
      this.logger.error('Error initializing auth store:', error);
      this.clearSession();
    }
  }

  public async login(credentials: LoginCredentials): Promise<User> {
    try {
      this.logger.info('Attempting login for:', credentials.email);

      const response = await this.apiService.post('/auth/login', credentials);

      if (!response.success) {
        throw new Error(response.message || 'Login failed');
      }

      this.setToken(response.token);
      this.setUser(response.user);
      this.saveSession();

      this.logger.info('Login successful');
      return response.user;
    } catch (error) {
      this.logger.error('Login failed:', error);
      throw error;
    }
  }

  public async register(data: RegisterData): Promise<User> {
    try {
      this.logger.info('Attempting registration for:', data.email);

      // Convert camelCase to snake_case for backend compatibility
      const backendData = {
        email: data.email,
        password: data.password,
        display_name: data.displayName
      };

      const response = await this.apiService.post('/auth/register', backendData);

      if (!response.success) {
        throw new Error(response.error || response.message || 'Registration failed');
      }

      if (response.token) {
        this.setToken(response.token);
        this.setUser(response.user);
        this.saveSession();
      }

      this.logger.info('Registration successful');
      return response.user;
    } catch (error) {
      this.logger.error('Registration failed:', error);

      // Extract detailed error message
      let errorMessage = 'Registration failed. Please try again.';

      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (error && typeof error === 'object') {
        if ((error as any).data?.error) {
          errorMessage = (error as any).data.error;
        } else if ((error as any).data?.message) {
          errorMessage = (error as any).data.message;
        } else if ((error as any).message) {
          errorMessage = (error as any).message;
        }
      }

      throw new Error(errorMessage);
    }
  }

  public async loginWithOAuth(provider: string): Promise<void> {
    try {
      this.logger.info(`Starting OAuth login with ${provider} - v2`);

      // Get OAuth URL
      const response = await this.apiService.get(`/auth/oauth/url/${provider}`);

      if (!response.url) {
        throw new Error('Failed to get OAuth URL');
      }

      // Store current location for redirect after OAuth
      sessionStorage.setItem('oauth_redirect', window.location.pathname);

      // Redirect to OAuth provider
      window.location.href = response.url;
    } catch (error) {
      this.logger.error('OAuth login failed:', error);
      throw error;
    }
  }

  public async handleOAuthCallback(code: string, state: string): Promise<User> {
    try {
      this.logger.info('Handling OAuth callback');

      const response = await this.apiService.get(`/auth/oauth/callback?code=${code}&state=${state}`);

      if (!response.success) {
        throw new Error(response.message || 'OAuth callback failed');
      }

      this.setToken(response.token);
      this.setUser(response.user);
      this.saveSession();

      this.logger.info('OAuth login successful');
      return response.user;
    } catch (error) {
      this.logger.error('OAuth callback failed:', error);
      throw error;
    }
  }

  public async logout(): Promise<void> {
    try {
      this.logger.info('Logging out');

      // Set user status to offline before logout
      if (this.token) {
        try {
          await this.apiService.setUserStatus(false);
        } catch (error) {
          this.logger.warn('Failed to set offline status:', error);
        }
      }

      // Call logout endpoint if authenticated
      if (this.token) {
        try {
          await this.apiService.post('/auth/logout', {});
        } catch (error) {
          this.logger.warn('Logout endpoint failed:', error);
        }
      }

      this.clearSession();
      this.logger.info('Logout successful');
    } catch (error) {
      this.logger.error('Logout failed:', error);
      throw error;
    }
  }

  public async refreshUser(): Promise<User | null> {
    if (!this.token) {
      return null;
    }

    try {
      const response = await this.apiService.getCurrentUser();
      if (response.user) {
        this.setUser(response.user);
        this.saveSession();
        return response.user;
      }
      return null;
    } catch (error) {
      this.logger.error('Failed to refresh user:', error);
      // Don't clear session on network errors, only on auth errors
      if (error && (error as any).status === 401) {
        this.clearSession();
      }
      return null;
    }
  }

  private setToken(token: string): void {
    this.token = token;
    this.apiService.setAuthToken(token);
  }

  private setUser(user: User): void {
    this.user = user;
    this.notifyListeners();
  }

  private saveSession(): void {
    if (this.token && this.user) {
      localStorage.setItem('auth_token', this.token);
      localStorage.setItem('auth_user', JSON.stringify(this.user));
    }
  }

  private clearSession(): void {
    this.token = null;
    this.user = null;
    this.apiService.clearAuthToken();
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    this.notifyListeners();
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener(this.user);
      } catch (error) {
        this.logger.error('Error in auth listener:', error);
      }
    });
  }

  // Public getters
  public getUser(): User | null {
    return this.user;
  }

  public getToken(): string | null {
    return this.token;
  }

  public isAuthenticated(): boolean {
    return this.token !== null && this.user !== null;
  }

  public isOnline(): boolean {
    return this.user?.isOnline || false;
  }

  public isAdmin(): boolean {
    const isAdmin = this.user?.role === 'admin';
    console.log('isAdmin check:', { user: this.user, role: this.user?.role, isAdmin });
    return isAdmin;
  }

  // Set auth data directly (for OAuth callback)
  public setAuthData(token: string, user: User): void {
    this.setToken(token);
    this.setUser(user);
    this.saveSession();
    this.logger.info('Auth data set for user:', user.email);
  }

  // Event listeners
  public onAuthChange(listener: (user: User | null) => void): () => void {
    this.listeners.add(listener);

    // Return unsubscribe function
    return () => {
      this.listeners.delete(listener);
    };
  }


}
