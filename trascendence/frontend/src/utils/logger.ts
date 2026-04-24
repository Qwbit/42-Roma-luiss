/**
 * Logger utility for consistent logging across the application
 * Supports different log levels and structured logging
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  component: string;
  message: string;
  data?: any;
}

export class Logger {
  private component: string;
  private static logLevel: LogLevel = 'info';
  private static logs: LogEntry[] = [];
  private static maxLogs: number = 1000;

  constructor(component: string) {
    this.component = component;
  }

  public static setLogLevel(level: LogLevel): void {
    Logger.logLevel = level;
  }

  public static getLogLevel(): LogLevel {
    return Logger.logLevel;
  }

  public static getLogs(): LogEntry[] {
    return [...Logger.logs];
  }

  public static clearLogs(): void {
    Logger.logs = [];
  }

  public debug(message: string, data?: any): void {
    this.log('debug', message, data);
  }

  public info(message: string, data?: any): void {
    this.log('info', message, data);
  }

  public warn(message: string, data?: any): void {
    this.log('warn', message, data);
  }

  public error(message: string, data?: any): void {
    this.log('error', message, data);
  }

  private log(level: LogLevel, message: string, data?: any): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      component: this.component,
      message,
      data
    };

    // Add to internal log storage
    Logger.logs.push(entry);

    // Maintain max log limit
    if (Logger.logs.length > Logger.maxLogs) {
      Logger.logs.shift();
    }

    // Console output
    this.outputToConsole(entry);

    // Send to external logging service in production (disabled for now)
    // if (import.meta.env.PROD && level === 'error') {
    //   this.sendToExternalLogger(entry);
    // }
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: LogLevel[] = ['debug', 'info', 'warn', 'error'];
    const currentLevelIndex = levels.indexOf(Logger.logLevel);
    const messageLevelIndex = levels.indexOf(level);

    return messageLevelIndex >= currentLevelIndex;
  }

  private outputToConsole(entry: LogEntry): void {
    const timestamp = new Date(entry.timestamp).toLocaleTimeString();
    const prefix = `[${timestamp}] [${entry.level.toUpperCase()}] [${entry.component}]`;

    switch (entry.level) {
      case 'debug':
        console.debug(prefix, entry.message, entry.data || '');
        break;
      case 'info':
        console.info(prefix, entry.message, entry.data || '');
        break;
      case 'warn':
        console.warn(prefix, entry.message, entry.data || '');
        break;
      case 'error':
        console.error(prefix, entry.message, entry.data || '');
        break;
    }
  }

  private sendToExternalLogger(entry: LogEntry): void {
    // In a real application, this would send logs to a service like Logstash
    try {
      fetch('/api/logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(entry)
      }).catch(() => {
        // Silently fail - don't want logging to break the app
      });
    } catch (error) {
      // Silently fail
    }
  }

  // Utility methods for common logging patterns
  public logApiCall(method: string, url: string, duration?: number): void {
    this.info(`API ${method} ${url}${duration ? ` (${duration}ms)` : ''}`);
  }

  public logApiError(method: string, url: string, error: any): void {
    this.error(`API ${method} ${url} failed`, error);
  }

  public logUserAction(action: string, data?: any): void {
    this.info(`User action: ${action}`, data);
  }

  public logGameEvent(event: string, data?: any): void {
    this.info(`Game event: ${event}`, data);
  }

  public logPerformance(operation: string, duration: number): void {
    if (duration > 100) {
      this.warn(`Slow operation: ${operation} took ${duration}ms`);
    } else {
      this.debug(`Performance: ${operation} took ${duration}ms`);
    }
  }

  // Static utility methods
  public static createTimer(): () => number {
    const start = performance.now();
    return () => performance.now() - start;
  }

  public static formatError(error: any): string {
    if (error instanceof Error) {
      return `${error.name}: ${error.message}`;
    }
    if (typeof error === 'string') {
      return error;
    }
    return JSON.stringify(error);
  }

  public static exportLogs(): string {
    return JSON.stringify(Logger.logs, null, 2);
  }

  public static importLogs(logsJson: string): void {
    try {
      const logs = JSON.parse(logsJson);
      if (Array.isArray(logs)) {
        Logger.logs = logs;
      }
    } catch (error) {
      console.error('Failed to import logs:', error);
    }
  }
}

// Set initial log level based on environment
if (import.meta.env.DEV) {
  Logger.setLogLevel('debug');
} else {
  Logger.setLogLevel('warn');
}

// Global error logging
window.addEventListener('error', (event) => {
  const logger = new Logger('Global');
  logger.error('Uncaught error:', {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    error: event.error
  });
});

window.addEventListener('unhandledrejection', (event) => {
  const logger = new Logger('Global');
  logger.error('Unhandled promise rejection:', event.reason);
});
