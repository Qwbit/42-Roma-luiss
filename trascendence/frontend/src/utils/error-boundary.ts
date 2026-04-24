/**
 * Error Boundary for handling and displaying errors gracefully
 * Prevents the entire application from crashing due to component errors
 */

import { Logger } from './logger.js';

export interface ErrorInfo {
  error: Error;
  errorInfo?: string;
  componentStack?: string;
  timestamp: Date;
  userAgent: string;
  url: string;
}

export class ErrorBoundary {
  private logger: Logger;
  private errorContainer: HTMLElement | null = null;
  private errors: ErrorInfo[] = [];
  private maxErrors: number = 10;

  constructor() {
    this.logger = new Logger('ErrorBoundary');
    this.createErrorContainer();
  }

  public handleError(error: Error, errorInfo?: string): void {
    const errorData: ErrorInfo = {
      error,
      errorInfo,
      timestamp: new Date(),
      userAgent: navigator.userAgent,
      url: window.location.href
    };

    this.errors.push(errorData);

    // Maintain max error limit
    if (this.errors.length > this.maxErrors) {
      this.errors.shift();
    }

    this.logger.error('Error caught by boundary:', {
      message: error.message,
      stack: error.stack,
      errorInfo,
      url: window.location.href
    });

    this.displayError(errorData);
    this.reportError(errorData);
  }

  private createErrorContainer(): void {
    this.errorContainer = document.createElement('div');
    this.errorContainer.id = 'error-boundary';
    this.errorContainer.className = 'error-boundary';
    this.errorContainer.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      background: #ff4444;
      color: white;
      padding: 10px;
      z-index: 10000;
      font-family: monospace;
      font-size: 14px;
      display: none;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3);
    `;

    document.body.appendChild(this.errorContainer);
  }

  private displayError(errorInfo: ErrorInfo): void {
    if (!this.errorContainer) return;

    const isDevelopment = import.meta.env.DEV;

    const errorElement = document.createElement('div');
    errorElement.className = 'error-item';
    errorElement.style.cssText = `
      margin-bottom: 10px;
      padding: 10px;
      background: rgba(0,0,0,0.2);
      border-radius: 4px;
      border-left: 4px solid #fff;
    `;

    const timestamp = errorInfo.timestamp.toLocaleTimeString();
    const message = this.sanitizeErrorMessage(errorInfo.error.message);

    let content = `
      <div style="font-weight: bold; margin-bottom: 5px;">
        ⚠️ Error at ${timestamp}
      </div>
      <div style="margin-bottom: 5px;">
        ${message}
      </div>
    `;

    if (isDevelopment && errorInfo.error.stack) {
      content += `
        <details style="margin-top: 10px;">
          <summary style="cursor: pointer; font-weight: bold;">Stack Trace</summary>
          <pre style="margin: 10px 0; padding: 10px; background: rgba(0,0,0,0.3); border-radius: 4px; overflow-x: auto; font-size: 12px;">${this.sanitizeErrorMessage(errorInfo.error.stack)}</pre>
        </details>
      `;
    }

    content += `
      <div style="margin-top: 10px;">
        <button onclick="this.parentElement.parentElement.remove()" style="background: #fff; color: #ff4444; border: none; padding: 5px 10px; border-radius: 3px; cursor: pointer; margin-right: 10px;">
          Dismiss
        </button>
        <button onclick="window.location.reload()" style="background: rgba(255,255,255,0.2); color: #fff; border: 1px solid #fff; padding: 5px 10px; border-radius: 3px; cursor: pointer;">
          Reload Page
        </button>
      </div>
    `;

    errorElement.innerHTML = content;
    this.errorContainer.appendChild(errorElement);
    this.errorContainer.style.display = 'block';

    // Auto-hide after 10 seconds in production
    if (!isDevelopment) {
      setTimeout(() => {
        if (errorElement.parentNode) {
          errorElement.remove();
          if (this.errorContainer && this.errorContainer.children.length === 0) {
            this.errorContainer.style.display = 'none';
          }
        }
      }, 10000);
    }
  }

  private sanitizeErrorMessage(message: string): string {
    // Remove potentially sensitive information and escape HTML
    return message
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }

  private async reportError(errorInfo: ErrorInfo): Promise<void> {
    // Only report errors in production
    if (!import.meta.env.PROD) {
      return;
    }

    try {
      const reportData = {
        message: errorInfo.error.message,
        stack: errorInfo.error.stack,
        url: errorInfo.url,
        userAgent: errorInfo.userAgent,
        timestamp: errorInfo.timestamp.toISOString(),
        errorInfo: errorInfo.errorInfo
      };

      // Send to error reporting service
      await fetch('/api/errors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(reportData)
      });

    } catch (reportingError) {
      this.logger.error('Failed to report error:', reportingError);
    }
  }

  public clearErrors(): void {
    this.errors = [];
    if (this.errorContainer) {
      this.errorContainer.innerHTML = '';
      this.errorContainer.style.display = 'none';
    }
  }

  public getErrors(): ErrorInfo[] {
    return [...this.errors];
  }

  public getErrorCount(): number {
    return this.errors.length;
  }

  public hasErrors(): boolean {
    return this.errors.length > 0;
  }

  // Component wrapper for error boundaries
  public wrapComponent<T extends HTMLElement>(
    element: T,
    componentName: string
  ): T {
    const originalAddEventListener = element.addEventListener;

    element.addEventListener = function(type: string, listener: any, options?: any) {
      const wrappedListener = (event: Event) => {
        try {
          if (typeof listener === 'function') {
            listener(event);
          } else if (listener && typeof listener.handleEvent === 'function') {
            listener.handleEvent(event);
          }
        } catch (error) {
          const errorBoundary = new ErrorBoundary();
          errorBoundary.handleError(
            error as Error,
            `Error in ${componentName} event listener (${type})`
          );
        }
      };

      originalAddEventListener.call(this, type, wrappedListener, options);
    };

    return element;
  }

  // Async operation wrapper
  public async wrapAsync<T>(
    operation: () => Promise<T>,
    operationName: string
  ): Promise<T | null> {
    try {
      return await operation();
    } catch (error) {
      this.handleError(
        error as Error,
        `Error in async operation: ${operationName}`
      );
      return null;
    }
  }

  // Function wrapper
  public wrapFunction<T extends (...args: any[]) => any>(
    fn: T,
    functionName: string
  ): T {
    return ((...args: any[]) => {
      try {
        return fn(...args);
      } catch (error) {
        this.handleError(
          error as Error,
          `Error in function: ${functionName}`
        );
        return null;
      }
    }) as T;
  }

  // Recovery utilities
  public createRecoveryButton(
    text: string,
    recoveryAction: () => void
  ): HTMLButtonElement {
    const button = document.createElement('button');
    button.textContent = text;
    button.style.cssText = `
      background: #4CAF50;
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      margin: 10px 5px;
    `;

    button.addEventListener('click', () => {
      try {
        recoveryAction();
        this.clearErrors();
      } catch (error) {
        this.handleError(error as Error, 'Error in recovery action');
      }
    });

    return button;
  }

  public createErrorReport(): string {
    const report = {
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent,
      errors: this.errors.map(error => ({
        message: error.error.message,
        stack: error.error.stack,
        timestamp: error.timestamp.toISOString(),
        errorInfo: error.errorInfo
      }))
    };

    return JSON.stringify(report, null, 2);
  }

  public downloadErrorReport(): void {
    const report = this.createErrorReport();
    const blob = new Blob([report], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `error-report-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    URL.revokeObjectURL(url);
  }

  public destroy(): void {
    if (this.errorContainer && this.errorContainer.parentNode) {
      this.errorContainer.parentNode.removeChild(this.errorContainer);
    }
    this.errors = [];
  }
}
