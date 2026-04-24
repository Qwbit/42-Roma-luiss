/**
 * ft_transcendence Frontend Entry Point
 * Bootstraps the SPA router, global stores and layout shell
 */

import './styles/main.css';
import './styles/admin.css';
import './styles/profile.css';
import './styles/tournament.css';
import './styles/tournament-winner.css';

import { Router } from './router/router.js';
import { AuthStore } from './store/auth.js';
import { ApiService } from './services/api.js';
import { NotificationService } from './services/notification.js';
import { Logger } from './utils/logger.js';
import { ChatWidget } from './components/chat-widget.js';

declare global {
  interface Window {
    router?: Router;
    chatWidget?: ChatWidget;
    notificationService?: NotificationService;
  }
}

const logger = new Logger('Main');

async function bootstrap(): Promise<void> {
  try {
    const root = document.getElementById('app');
    if (!root) {
      throw new Error('Application root element "#app" was not found');
    }

    const authStore = new AuthStore();
    await authStore.init();

    // Handle OAuth callback parameters
    handleOAuthCallback(authStore);

    const apiService = new ApiService();

    renderAppShell(root, authStore);

    const router = new Router(authStore, apiService, 'view-root');
    window.router = router;

    setupNavigation(router);
    setupAuthActions(authStore, router);
    setupOnlineStatusTracking(authStore, apiService);
    setupGlobalChat(authStore, apiService);
    
    // Setup notification service for friend requests
    const notificationService = new NotificationService(apiService);
    window.notificationService = notificationService;
    setupNotifications(authStore, notificationService);

    // Listen for auth changes to update navigation
    authStore.onAuthChange(() => {
      updateAuthHeader(authStore);
      updateGlobalChat(authStore, apiService);
      updateNotifications(authStore, notificationService);
    });

    await router.init();

    document.body.classList.add('app-ready');
    logger.info('Frontend bootstrapped successfully');
  } catch (error) {
    logger.error('Failed to bootstrap frontend application', error);
    renderFatalError(error as Error);
  }
}

function renderAppShell(root: HTMLElement, authStore: AuthStore): void {
  // Generate navigation links based on user permissions
  const navLinks = [
    '<a href="/" data-route="/" class="app-nav__link">Home</a>',
    '<a href="/tournament" data-route="/tournament" class="app-nav__link">Tournament</a>',
    '<a href="/play" data-route="/play" class="app-nav__link">Play</a>',
    '<a href="/profile" data-route="/profile" class="app-nav__link">Profile</a>'
  ];

  // SECURITY: Add Admin link ONLY for authenticated admin users
  const isAuthenticated = authStore.isAuthenticated();
  const isAdmin = authStore.isAdmin();
  const user = authStore.getUser();

  console.log('renderAppShell - Security check:', { isAuthenticated, isAdmin, userRole: user?.role });

  if (isAuthenticated && isAdmin && user?.role === 'admin') {
    navLinks.push('<a href="/admin" data-route="/admin" class="app-nav__link">Admin</a>');
    console.log('Admin link added to initial navigation');
  } else {
    console.log('Admin link NOT added to initial navigation - insufficient privileges');
  }

  root.innerHTML = `
    <div class="app-shell">
      <header class="app-header" role="banner">
        <div class="app-header__brand" data-route="/">
          <span class="brand-icon" aria-hidden="true">🏓</span>
          <span class="brand-text">ft_transcendence</span>
        </div>
        <nav class="app-nav" aria-label="Main navigation">
          ${navLinks.join('\n          ')}
        </nav>
        <div class="app-header__actions" id="auth-actions"></div>
      </header>
      <main id="view-root" class="view-root" role="main" tabindex="-1"></main>
      <footer class="app-footer" role="contentinfo">
        <p>© ${new Date().getFullYear()} ft_transcendence · Mighty Pong Contest</p>
        <div class="footer-links">
          <a href="/privacy" data-route="/privacy">Privacy Policy</a>
          <span class="footer-separator">·</span>
          <a href="/terms" data-route="/terms">Terms of Service</a>
        </div>
      </footer>
    </div>
  `;

  updateAuthHeader(authStore);
}

function setupNavigation(router: Router): void {
  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const clickable = target.closest('[data-route], a[href]') as HTMLElement | null;

    if (!clickable) {
      return;
    }

    const datasetRoute = clickable.getAttribute('data-route');
    const anchorHref = clickable instanceof HTMLAnchorElement ? clickable.getAttribute('href') : null;
    const path = datasetRoute || anchorHref;

    if (!path || path.startsWith('http') || path.startsWith('mailto:') || path.startsWith('#') || path.startsWith('javascript:')) {
      return;
    }

    if (clickable instanceof HTMLAnchorElement) {
      if (clickable.target === '_blank' || clickable.hasAttribute('download') || clickable.getAttribute('rel') === 'external') {
        return;
      }
    }

    // SECURITY: Block admin navigation attempts for non-admin users
    if (path === '/admin') {
      const authStore = (router as any).authStore; // Access authStore from router
      if (!authStore || !authStore.isAuthenticated() || !authStore.isAdmin()) {
        event.preventDefault();
        console.error('SECURITY: Blocked admin navigation attempt by non-admin user');
        alert('Access Denied: Administrator privileges required');
        return;
      }
    }

    event.preventDefault();
    router.navigate(path).catch((error) => {
      logger.error('Navigation failed', error);
    });
  });
}

function setupAuthActions(authStore: AuthStore, router: Router): void {
  authStore.onAuthChange(() => {
    updateAuthHeader(authStore);
    updateNavigation(authStore);
  });

  const actions = document.getElementById('auth-actions');
  if (!actions) {
    return;
  }

  actions.addEventListener('click', async (event) => {
    const button = (event.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
    if (!button) {
      return;
    }

    const action = button.dataset.action;
    if (action === 'logout') {
      event.preventDefault();
      try {
        await authStore.logout();
        await router.navigate('/');
      } catch (error) {
        logger.error('Logout failed', error);
      }
    }

    if (action === 'login' || action === 'register') {
      event.preventDefault();
      router.navigate(`/${action}`).catch((error) => logger.error('Navigation failed', error));
    }
  });
}

function updateAuthHeader(authStore: AuthStore): void {
  const actions = document.getElementById('auth-actions');
  if (!actions) {
    return;
  }

  if (authStore.isAuthenticated()) {
    const user = authStore.getUser();
    actions.innerHTML = `
      <div class="user-menu">
        <button class="btn btn-small btn-outline" data-route="/profile">
          ${user?.displayName ?? 'Player'}
        </button>
        <button class="btn btn-small btn-secondary" data-action="logout">Logout</button>
      </div>
    `;
  } else {
    actions.innerHTML = `
      <div class="auth-buttons">
        <button class="btn btn-small btn-outline" data-action="login">Login</button>
        <button class="btn btn-small btn-primary" data-action="register">Register</button>
      </div>
    `;
  }
}

function updateNavigation(authStore: AuthStore): void {
  const nav = document.querySelector('.app-nav');
  if (!nav) {
    return;
  }

  // Generate navigation links based on user permissions
  const navLinks = [
    '<a href="/" data-route="/" class="app-nav__link">Home</a>',
    '<a href="/tournament" data-route="/tournament" class="app-nav__link">Tournament</a>',
    '<a href="/play" data-route="/play" class="app-nav__link">Play</a>',
    '<a href="/profile" data-route="/profile" class="app-nav__link">Profile</a>'
  ];

  // SECURITY: Add Admin link ONLY for authenticated admin users
  const isAuthenticated = authStore.isAuthenticated();
  const isAdmin = authStore.isAdmin();
  const user = authStore.getUser();

  console.log('updateNavigation - Security check:', { isAuthenticated, isAdmin, userRole: user?.role });

  if (isAuthenticated && isAdmin && user?.role === 'admin') {
    navLinks.push('<a href="/admin" data-route="/admin" class="app-nav__link">Admin</a>');
    console.log('Admin link added to navigation');
  } else {
    console.log('Admin link NOT added - insufficient privileges');
  }

  nav.innerHTML = navLinks.join('\n          ');
}

function handleOAuthCallback(authStore: AuthStore): void {
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');
  const userJson = urlParams.get('user');
  const error = urlParams.get('error');

  logger.info('OAuth callback check - URL params:', {
    hasToken: !!token,
    hasUser: !!userJson,
    hasError: !!error,
    fullURL: window.location.href
  });

  // Handle OAuth errors
  if (error) {
    logger.error('OAuth error received:', error);
    console.error('OAuth authentication failed:', error);

    // Show user-friendly error message
    const errorMessages: Record<string, string> = {
      'oauth_failed': 'OAuth authentication failed. Please try again.',
      'oauth_exception': 'An error occurred during authentication. Please try again.',
      'missing_oauth_params': 'Invalid OAuth response. Please try again.',
      'state_not_found': 'OAuth session expired. Please try again.'
    };

    const message = errorMessages[error] || 'Authentication failed. Please try again.';
    alert(message);

    // Clean URL
    window.history.replaceState({}, document.title, window.location.pathname);
    return;
  }

  // Handle successful OAuth callback
  if (token && userJson) {
    try {
      const user = JSON.parse(decodeURIComponent(userJson));
      logger.info('OAuth callback received, logging in user:', user.email);

      // Update auth store
      authStore.setAuthData(token, user);

      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);

      logger.info('OAuth login successful');

      // Force update the UI
      updateAuthHeader(authStore);
      updateNavigation(authStore);

      // Show success message
      console.log('Successfully logged in via OAuth:', user.display_name);

    } catch (error) {
      logger.error('Failed to process OAuth callback:', error);
      console.error('Failed to process OAuth callback:', error);
      alert('Failed to complete authentication. Please try again.');

      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }
}

function renderFatalError(error: Error): void {
  const root = document.getElementById('app');
  if (!root) {
    console.error('Fatal error and application root missing', error);
    return;
  }

  root.innerHTML = `
    <div class="error-view fatal">
      <h1>🚨 Application Error</h1>
      <p>We could not start the ft_transcendence frontend.</p>
      <p class="error-details">${error.message}</p>
      <button class="btn btn-primary" onclick="window.location.reload()">Reload</button>
    </div>
  `;
}

// Setup online/offline status tracking
function setupOnlineStatusTracking(authStore: AuthStore, apiService: ApiService): void {
  let lastStatusUpdate = 0;
  const STATUS_UPDATE_THROTTLE = 5000; // 5 seconds

  const updateStatus = (isOnline: boolean) => {
    const now = Date.now();
    if (now - lastStatusUpdate < STATUS_UPDATE_THROTTLE) {
      return; // Throttle rapid updates
    }
    lastStatusUpdate = now;

    apiService.setUserStatus(isOnline).catch(err => {
      logger.warn(`Failed to set ${isOnline ? 'online' : 'offline'} status:`, err);
    });
  };

  // Set online when page loads
  if (authStore.isAuthenticated()) {
    updateStatus(true);
  }

  // Set offline when page unloads
  window.addEventListener('beforeunload', () => {
    if (authStore.isAuthenticated()) {
      const token = authStore.getToken();
      if (token) {
        // Use synchronous XHR for reliable delivery with auth header
        try {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', '/api/users/status', false); // false = synchronous
          xhr.setRequestHeader('Content-Type', 'application/json');
          xhr.setRequestHeader('Authorization', `Bearer ${token}`);
          xhr.send(JSON.stringify({ isOnline: false }));
        } catch (err) {
          // Ignore errors during page unload
          console.warn('Failed to set offline status on unload:', err);
        }
      }
    }
  });

  // Handle visibility change (tab switching)
  document.addEventListener('visibilitychange', () => {
    if (authStore.isAuthenticated()) {
      const isOnline = !document.hidden;
      updateStatus(isOnline);
    }
  });

  // Listen for auth changes to set status
  authStore.onAuthChange((user) => {
    if (user) {
      // User logged in, set online
      updateStatus(true);
    }
  });
}

function setupGlobalChat(authStore: AuthStore, apiService: ApiService): void {
  const user = authStore.getUser();
  if (!user?.id) return;

  // Create chat container at body level
  let chatContainer = document.querySelector('#chat-container') as HTMLElement;
  if (!chatContainer) {
    chatContainer = document.createElement('div');
    chatContainer.id = 'chat-container';
    document.body.appendChild(chatContainer);
  }

  // Initialize global chat widget
  const chatWidget = new ChatWidget(chatContainer, apiService, user.id);
  chatWidget.render();
  window.chatWidget = chatWidget;
}

function updateGlobalChat(authStore: AuthStore, apiService: ApiService): void {
  const user = authStore.getUser();
  
  if (user?.id && !window.chatWidget) {
    // User logged in, create chat
    setupGlobalChat(authStore, apiService);
  } else if (!user && window.chatWidget) {
    // User logged out, destroy chat
    window.chatWidget.destroy();
    window.chatWidget = undefined;
    
    const chatContainer = document.querySelector('#chat-container');
    if (chatContainer) {
      chatContainer.remove();
    }
  }
}

function setupNotifications(authStore: AuthStore, notificationService: NotificationService): void {
  if (!authStore.isAuthenticated()) return;

  // Subscribe to notification changes and update badge
  notificationService.subscribe((count) => {
    updateNotificationBadge(count);
  });

  // Start checking for notifications
  notificationService.start();
}

function updateNotifications(authStore: AuthStore, notificationService: NotificationService): void {
  if (authStore.isAuthenticated()) {
    // User logged in, start notifications
    notificationService.start();
  } else {
    // User logged out, stop notifications
    notificationService.stop();
    updateNotificationBadge(0);
  }
}

function updateNotificationBadge(count: number): void {
  const profileLink = document.querySelector('a[data-route="/profile"]');
  if (!profileLink) return;

  // Remove existing badge
  const existingBadge = profileLink.querySelector('.notification-badge');
  if (existingBadge) {
    existingBadge.remove();
  }

  // Add new badge if count > 0
  if (count > 0) {
    const badge = document.createElement('span');
    badge.className = 'notification-badge';
    badge.textContent = count > 9 ? '9+' : count.toString();
    badge.setAttribute('aria-label', `${count} pending friend request${count !== 1 ? 's' : ''}`);
    profileLink.appendChild(badge);
  }
}

void bootstrap();
