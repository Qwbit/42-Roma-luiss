/**
 * Client-side Router with History API support
 * Supports Back/Forward browser buttons
 */

import { AuthStore } from '../store/auth.js';
import { ApiService } from '../services/api.js';
import { Logger } from '../utils/logger.js';
import { HomeView } from '../views/home.js';
import { LoginView } from '../views/login.js';
import { RegisterView } from '../views/register.js';
import { TournamentView } from '../views/tournament.js';
import { TournamentBracketView } from '../views/tournament-bracket.js';
import { TournamentMatchView } from '../views/tournament-match.js';
import { TournamentWinnerView } from '../views/tournament-winner.js';
import { PlayView } from '../views/play.js';
import { ProfileView } from '../views/profile.js';
import { AdminView } from '../views/admin.js';
import { LobbyView } from '../views/lobby.js';
import { GameRoomView } from '../views/game-room.js';
import { NotFoundView } from '../views/not-found.js';
import { PrivacyView } from '../views/privacy.js';
import { TermsView } from '../views/terms.js';
import type { ViewConstructor, ViewLifecycle } from '../types/app-context.js';

export interface Route {
  path: string;
  component: ViewConstructor;
  requiresAuth?: boolean;
  requiresAdmin?: boolean;
  title?: string;
}

export class Router {
  private routes: Route[] = [];
  private currentView: any = null;
  private logger: Logger;
  private authStore: AuthStore;
  private apiService: ApiService;
  private viewContainer: HTMLElement;

  constructor(authStore: AuthStore, apiService: ApiService, containerId: string = 'app') {
    this.logger = new Logger('Router');
    this.authStore = authStore;
    this.apiService = apiService;

    const container = document.getElementById(containerId);
    if (!container) {
      throw new Error(`Router container with id "${containerId}" not found`);
    }

    this.viewContainer = container;
    this.setupRoutes();
  }

  private setupRoutes(): void {
    this.routes = [
      {
        path: '/',
        component: HomeView,
        title: 'ft_transcendence - Mighty Pong Contest'
      },
      {
        path: '/login',
        component: LoginView,
        title: 'Login - ft_transcendence'
      },
      {
        path: '/register',
        component: RegisterView,
        title: 'Register - ft_transcendence'
      },
      {
        path: '/tournament',
        component: TournamentView,
        title: 'Tournament - ft_transcendence'
      },
      {
        path: '/tournament/:id',
        component: TournamentBracketView,
        title: 'Tournament Bracket - ft_transcendence'
      },
      {
        path: '/tournament-match',
        component: TournamentMatchView,
        title: 'Tournament Match - ft_transcendence'
      },
      {
        path: '/tournament-winner',
        component: TournamentWinnerView,
        title: 'Tournament Winner - ft_transcendence'
      },
      {
        path: '/play',
        component: PlayView,
        title: 'Play Pong - ft_transcendence'
      },
      {
        path: '/lobby',
        component: LobbyView,
        requiresAuth: true,
        title: 'Multiplayer Lobby - ft_transcendence'
      },
      {
        path: '/game/:roomId',
        component: GameRoomView,
        requiresAuth: true,
        title: 'Game Room - ft_transcendence'
      },
      {
        path: '/game-room',
        component: GameRoomView,
        requiresAuth: true,
        title: 'Game Room - ft_transcendence'
      },
      {
        path: '/profile',
        component: ProfileView,
        requiresAuth: true,
        title: 'Profile - ft_transcendence'
      },
      {
        path: '/admin',
        component: AdminView,
        requiresAuth: true,
        requiresAdmin: true,
        title: 'Admin Panel - ft_transcendence'
      },
      {
        path: '/privacy',
        component: PrivacyView,
        title: 'Privacy Policy - ft_transcendence'
      },
      {
        path: '/terms',
        component: TermsView,
        title: 'Terms of Service - ft_transcendence'
      }
    ];
  }

  public async init(): Promise<void> {
    // Handle browser back/forward buttons
    window.addEventListener('popstate', () => {
      // SECURITY: Check admin access on back/forward navigation
      const path = window.location.pathname;
      if (path === '/admin') {
        if (!this.authStore.isAuthenticated() || !this.authStore.isAdmin()) {
          console.error('SECURITY: Blocked admin access via browser navigation');
          window.history.replaceState({}, '', '/');
          this.handleRoute('/', false, '');
          return;
        }
      }
      this.handleRoute(path, false, window.location.search);
    });

    // SECURITY: Check initial route for admin access
    const initialPath = window.location.pathname;
    if (initialPath === '/admin') {
      console.log('SECURITY: Initial route is admin, checking permissions...');
      if (!this.authStore.isAuthenticated() || !this.authStore.isAdmin()) {
        console.error('SECURITY: Blocked direct admin URL access');
        // Force redirect to home instead of loading admin
        window.history.replaceState({}, '', '/');
        await this.handleRoute('/', false, '');
        return;
      }
    }

    // Handle initial route
    await this.handleRoute(initialPath, false, window.location.search);

    // SECURITY: Monitor URL changes (for manual URL editing)
    let lastUrl = window.location.href;
    setInterval(() => {
      const currentUrl = window.location.href;
      if (currentUrl !== lastUrl) {
        lastUrl = currentUrl;
        const currentPath = window.location.pathname;
        if (currentPath === '/admin') {
          if (!this.authStore.isAuthenticated() || !this.authStore.isAdmin()) {
            console.error('SECURITY: Blocked manual admin URL access');
            window.history.replaceState({}, '', '/');
            this.handleRoute('/', false, '');
          }
        }
      }
    }, 100); // Check every 100ms
  }

  public async navigate(path: string): Promise<void> {
    const url = this.normalizeUrl(path);
    if (url.pathname === window.location.pathname && url.search === window.location.search) {
      return; // Already on this route
    }

    await this.handleRoute(url.pathname, true, url.search);
  }

  private async handleRoute(path: string, pushState: boolean = true, search: string = ''): Promise<void> {
    try {
      this.logger.info(`Navigating to: ${path}`);

      const route = this.findRoute(path);
      if (!route) {
        this.logger.warn(`Route not found: ${path}`);
        await this.renderNotFound();
        return;
      }

      // CRITICAL SECURITY CHECK: Block admin route access IMMEDIATELY
      if (route.requiresAdmin) {
        const isAuthenticated = this.authStore.isAuthenticated();
        const isAdmin = this.authStore.isAdmin();

        console.log('ADMIN ROUTE SECURITY CHECK:', {
          path,
          isAuthenticated,
          isAdmin,
          user: this.authStore.getUser(),
          userRole: this.authStore.getUser()?.role
        });

        if (!isAuthenticated) {
          this.logger.warn('Admin route accessed without authentication - redirecting to login');
          await this.navigate('/login');
          return;
        }

        if (!isAdmin) {
          this.logger.warn('Admin route accessed without admin privileges - access denied');
          await this.renderAccessDenied();
          return;
        }
      }

      // Check general authentication requirements
      if (route.requiresAuth && !this.authStore.isAuthenticated()) {
        this.logger.info('Route requires authentication, redirecting to login');
        await this.navigate('/login');
        return;
      }

      // Update browser history
      const fullPath = `${path}${search}`;

      if (pushState) {
        window.history.pushState({ path: fullPath }, route.title || '', fullPath);
      }

      // Update document title
      document.title = route.title || 'ft_transcendence';

      // Render the component
      await this.renderComponent(route.component);

    } catch (error) {
      this.logger.error('Error handling route:', error);
      await this.renderError(error);
    }
  }

  private findRoute(path: string): Route | null {
    // Exact match first
    let route = this.routes.find(r => r.path === path);

    if (!route) {
      // Try pattern matching for dynamic routes
      route = this.routes.find(r => {
        const pattern = r.path.replace(/:\w+/g, '([^/]+)');
        const regex = new RegExp(`^${pattern}$`);
        return regex.test(path);
      });
    }

    return route || null;
  }

  private async renderComponent(ComponentClass: ViewConstructor): Promise<void> {
    try {
      // Cleanup previous view
      if (this.currentView && typeof this.currentView.destroy === 'function') {
        this.currentView.destroy();
      }

      // Create and render new view
      const viewInstance: ViewLifecycle = new ComponentClass();

      if (typeof viewInstance.setContext === 'function') {
        viewInstance.setContext({
          authStore: this.authStore,
          router: this,
          apiService: this.apiService
        });
      }

      this.currentView = viewInstance;

      // Clear container
      this.viewContainer.innerHTML = '';

      // Render new component
      if (typeof this.currentView.render !== 'function') {
        throw new Error('Component must have a render method');
      }

      const element = await this.currentView.render();

      if (!(element instanceof HTMLElement)) {
        throw new Error('Component render method must return an HTMLElement');
      }

      this.viewContainer.appendChild(element);

      // Initialize component if it has an init method
      if (typeof this.currentView.init === 'function') {
        await this.currentView.init();
      }

    } catch (error) {
      this.logger.error('Error rendering component:', error);
      throw error;
    }
  }

  private async renderNotFound(): Promise<void> {
    await this.renderComponent(NotFoundView);
  }

  private async renderAccessDenied(): Promise<void> {
    if (this.viewContainer) {
      const user = this.authStore.getUser();
      this.viewContainer.innerHTML = `
        <div class="error-view access-denied">
          <h1>🚫 ADMIN ACCESS DENIED</h1>
          <p><strong>Administrator privileges required to access this page.</strong></p>
          <p>Current user: ${user?.email || 'Not logged in'}</p>
          <p>Current role: ${user?.role || 'No role assigned'}</p>
          <div class="access-denied-actions">
            <button class="btn btn-primary" onclick="window.router.goHome()">Go Home</button>
            ${!this.authStore.isAuthenticated() ? '<button class="btn btn-secondary" onclick="window.router.goToLogin()">Login</button>' : ''}
          </div>
        </div>
      `;
    }
  }

  private async renderError(error: any): Promise<void> {
    if (this.viewContainer) {
      this.viewContainer.innerHTML = `
        <div class="error-view">
          <h1>⚠️ Navigation Error</h1>
          <p>Failed to load the requested page.</p>
          <p class="error-details">${error.message}</p>
          <button onclick="window.location.reload()">Reload Page</button>
          <button onclick="window.history.back()">Go Back</button>
        </div>
      `;
    }
  }

  // Public API for navigation
  public goHome(): Promise<void> {
    return this.navigate('/');
  }

  public goToLogin(): Promise<void> {
    return this.navigate('/login');
  }

  public goToRegister(): Promise<void> {
    return this.navigate('/register');
  }

  public goToTournament(): Promise<void> {
    return this.navigate('/tournament');
  }

  public goToPlay(): Promise<void> {
    return this.navigate('/play');
  }

  public goToProfile(): Promise<void> {
    return this.navigate('/profile');
  }

  public goToAdmin(): Promise<void> {
    return this.navigate('/admin');
  }

  public goBack(): void {
    window.history.back();
  }

  public goForward(): void {
    window.history.forward();
  }

  public getCurrentPath(): string {
    return window.location.pathname;
  }

  private normalizeUrl(path: string): URL {
    try {
      return new URL(path, window.location.origin);
    } catch (error) {
      this.logger.error('Failed to normalize URL for navigation', error);
      return new URL(window.location.href);
    }
  }
}
