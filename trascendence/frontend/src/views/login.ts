/**
 * Login View
 */

import { Logger } from '../utils/logger.js';
import type { ViewContext } from '../types/app-context.js';

export class LoginView {
  private logger: Logger;
  private element: HTMLElement | null = null;
  private context: ViewContext | null = null;

  constructor() {
    this.logger = new Logger('LoginView');
  }

  public setContext(context: ViewContext): void {
    this.context = context;
  }

  public async render(): Promise<HTMLElement> {
    this.element = document.createElement('div');
    this.element.className = 'login-view';

    this.element.innerHTML = `
      <div class="auth-container">
        <div class="auth-card">
          <h1>🏓 Welcome Back</h1>
          <p>Sign in to join the mighty Pong contest</p>

          <form id="login-form" class="auth-form">
            <div class="form-group">
              <label for="email">Email:</label>
              <input type="email" id="email" name="email" required>
            </div>

            <div class="form-group">
              <label for="password">Password:</label>
              <input type="password" id="password" name="password" required>
            </div>

            <button type="submit" class="btn btn-primary">Sign In</button>
          </form>

          <div class="oauth-section">
            <p>Or sign in with:</p>
            <div class="oauth-buttons">
              <button id="github-login" class="btn btn-secondary">
                GitHub
              </button>
              <button id="google-login" class="btn btn-secondary">
                Google
              </button>
            </div>
          </div>

          <div class="auth-links">
            <p>Don't have an account? <a href="/register" data-route="/register">Sign up</a></p>
          </div>
        </div>
      </div>
    `;

    return this.element;
  }

  public async init(): Promise<void> {
    if (!this.element) return;

    const form = this.element.querySelector('#login-form') as HTMLFormElement;
    const githubBtn = this.element.querySelector('#github-login') as HTMLButtonElement;
    const googleBtn = this.element.querySelector('#google-login') as HTMLButtonElement;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!this.context) {
        this.showError('Authentication service is not available.');
        return;
      }

      const formData = new FormData(form);
      const email = String(formData.get('email') || '').trim();
      const password = String(formData.get('password') || '');

      if (!email || !password) {
        this.showError('Please provide both email and password.');
        return;
      }

      const submitButton = form.querySelector('button[type="submit"]') as HTMLButtonElement | null;

      try {
        if (submitButton) {
          submitButton.disabled = true;
          submitButton.textContent = 'Signing In...';
        }

        await this.context.authStore.login({ email, password });

        await this.context.router.navigate('/');
      } catch (error) {
        this.logger.error('Login failed:', error);
        const fallback = 'Login failed. Please check your credentials and try again.';
        const message = error instanceof Error && error.message ? error.message : fallback;
        this.showError(message);
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = 'Sign In';
        }
      }
    });

    githubBtn.addEventListener('click', () => this.handleOAuth('github'));
    googleBtn.addEventListener('click', () => this.handleOAuth('google'));
  }

  private async handleOAuth(provider: string): Promise<void> {
    if (!this.context) {
      this.showError(`${provider} login is not available at the moment.`);
      return;
    }

    try {
      await this.context.authStore.loginWithOAuth(provider);
    } catch (error) {
      this.logger.error(`${provider} login failed:`, error);
      this.showError(`${provider} login failed. Please try again.`);
    }
  }

  private showError(message: string): void {
    // Simple error display
    const existing = this.element?.querySelector('.error-message');
    if (existing) existing.remove();

    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;

    const form = this.element?.querySelector('#login-form');
    if (form) {
      form.appendChild(errorDiv);
    }
  }

  public destroy(): void {
    this.element = null;
    this.context = null;
  }
}
