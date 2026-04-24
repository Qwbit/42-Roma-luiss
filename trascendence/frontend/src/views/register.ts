/**
 * Register View
 */

import { Logger } from '../utils/logger.js';
import type { ViewContext } from '../types/app-context.js';

export class RegisterView {
  private logger: Logger;
  private element: HTMLElement | null = null;
  private context: ViewContext | null = null;

  constructor() {
    this.logger = new Logger('RegisterView');
  }

  public setContext(context: ViewContext): void {
    this.context = context;
  }

  public async render(): Promise<HTMLElement> {
    this.element = document.createElement('div');
    this.element.className = 'register-view';

    this.element.innerHTML = `
      <div class="auth-container">
        <div class="auth-card">
          <h1>🏓 Join the Contest</h1>
          <p>Create your account to compete in tournaments</p>

          <form id="register-form" class="auth-form">
            <div class="form-group">
              <label for="email">Email:</label>
              <input type="email" id="email" name="email" required>
            </div>

            <div class="form-group">
              <label for="displayName">Display Name:</label>
              <input type="text" id="displayName" name="displayName"
                     pattern="[A-Za-z0-9_//-]{3,30}"
                     title="3-30 characters: letters, numbers, hyphens, and underscores only (no spaces)" required>
            </div>

            <div class="form-group">
              <label for="password">Password:</label>
              <input type="password" id="password" name="password"
                     minlength="8" required>
              <small>At least 8 characters with uppercase, lowercase, number, and special character</small>
            </div>

            <div class="form-group">
              <label for="confirmPassword">Confirm Password:</label>
              <input type="password" id="confirmPassword" name="confirmPassword" required>
            </div>

            <button type="submit" class="btn btn-primary">Create Account</button>
          </form>

          <div class="oauth-section">
            <p>Or sign up with:</p>
            <div class="oauth-buttons">
              <button id="github-register" class="btn btn-secondary">
                GitHub
              </button>
              <button id="google-register" class="btn btn-secondary">
                Google
              </button>
            </div>
          </div>

          <div class="auth-links">
            <p>Already have an account? <a href="/login" data-route="/login">Sign in</a></p>
          </div>
        </div>
      </div>
    `;

    return this.element;
  }

  public async init(): Promise<void> {
    if (!this.element) return;

    const form = this.element.querySelector('#register-form') as HTMLFormElement;
    const githubBtn = this.element.querySelector('#github-register') as HTMLButtonElement;
    const googleBtn = this.element.querySelector('#google-register') as HTMLButtonElement;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!this.context) {
        this.showError('Registration service is not available.');
        return;
      }

      const formData = new FormData(form);
      const email = String(formData.get('email') || '').trim();
      const displayName = String(formData.get('displayName') || '').trim();
      const password = String(formData.get('password') || '');
      const confirmPassword = String(formData.get('confirmPassword') || '');

      if (!email || !displayName || !password) {
        this.showError('All fields are required.');
        return;
      }

      if (password !== confirmPassword) {
        this.showError('Passwords do not match');
        return;
      }

      if (displayName.length < 3 || displayName.length > 30) {
        this.showError('Display name must be between 3 and 30 characters.');
        return;
      }

      const submitButton = form.querySelector('button[type="submit"]') as HTMLButtonElement | null;

      try {
        if (submitButton) {
          submitButton.disabled = true;
          submitButton.textContent = 'Creating Account...';
        }

        await this.context.authStore.register({ email, password, displayName });

        await this.context.router.navigate('/');
      } catch (error) {
        this.logger.error('Registration failed:', error);
        const fallback = 'Registration failed. Please try again.';
        const message = error instanceof Error && error.message ? error.message : fallback;
        this.showError(message);
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = 'Create Account';
        }
      }
    });

    githubBtn.addEventListener('click', () => this.handleOAuth('github'));
    googleBtn.addEventListener('click', () => this.handleOAuth('google'));
  }

  private async handleOAuth(provider: string): Promise<void> {
    if (!this.context) {
      this.showError(`${provider} registration is not available right now.`);
      return;
    }

    try {
      await this.context.authStore.loginWithOAuth(provider);
    } catch (error) {
      this.logger.error(`${provider} registration failed:`, error);
      this.showError(`${provider} registration failed`);
    }
  }

  private showError(message: string): void {
    const existing = this.element?.querySelector('.error-message');
    if (existing) existing.remove();

    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;

    const form = this.element?.querySelector('#register-form');
    if (form) {
      form.appendChild(errorDiv);
    }
  }

  public destroy(): void {
    this.element = null;
    this.context = null;
  }
}
