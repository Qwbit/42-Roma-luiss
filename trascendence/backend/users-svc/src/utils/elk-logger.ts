/**
 * ELK Logger - Sends structured logs to Logstash
 */

import { Logger } from './logger.js';

export interface LogEntry {
  timestamp: string;
  level: string;
  service: string;
  component?: string;
  message: string;
  userId?: number;
  requestId?: string;
  method?: string;
  url?: string;
  statusCode?: number;
  duration?: number;
  error?: any;
  metadata?: Record<string, any>;
}

export class ELKLogger {
  private logger: Logger;
  private logstashUrl: string;
  private serviceName: string;
  private enabled: boolean;

  constructor(serviceName: string, logstashUrl?: string) {
    this.logger = new Logger('ELKLogger');
    this.serviceName = serviceName;
    this.logstashUrl = logstashUrl || process.env.LOGSTASH_URL || 'http://logstash:8080';
    this.enabled = process.env.NODE_ENV !== 'test' && process.env.ELK_LOGGING !== 'false';
  }

  public async logEvent(entry: Partial<LogEntry>): Promise<void> {
    if (!this.enabled) return;

    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: entry.level || 'info',
      service: this.serviceName,
      message: entry.message || '',
      ...entry
    };

    try {
      // Send to Logstash via HTTP
      await this.sendToLogstash(logEntry);
    } catch (error) {
      // Don't let logging errors break the application
      this.logger.warn('Failed to send log to ELK:', error);
    }
  }

  public async logHttpRequest(
    method: string,
    url: string,
    statusCode: number,
    duration: number,
    userId?: number,
    requestId?: string
  ): Promise<void> {
    await this.logEvent({
      level: statusCode >= 400 ? 'error' : 'info',
      component: 'http',
      message: `${method} ${url} ${statusCode} ${duration}ms`,
      method,
      url,
      statusCode,
      duration,
      userId,
      requestId
    });
  }

  public async logError(
    message: string,
    error: any,
    component?: string,
    userId?: number,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.logEvent({
      level: 'error',
      component,
      message,
      error: {
        name: error?.name,
        message: error?.message,
        stack: error?.stack
      },
      userId,
      metadata
    });
  }

  public async logInfo(
    message: string,
    component?: string,
    userId?: number,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.logEvent({
      level: 'info',
      component,
      message,
      userId,
      metadata
    });
  }

  public async logWarning(
    message: string,
    component?: string,
    userId?: number,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.logEvent({
      level: 'warn',
      component,
      message,
      userId,
      metadata
    });
  }

  public async logDebug(
    message: string,
    component?: string,
    userId?: number,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.logEvent({
      level: 'debug',
      component,
      message,
      userId,
      metadata
    });
  }

  private async sendToLogstash(entry: LogEntry): Promise<void> {
    try {
      const response = await fetch(this.logstashUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(entry),
        signal: AbortSignal.timeout(2000) // 2 second timeout
      });

      if (!response.ok) {
        throw new Error(`Logstash responded with ${response.status}`);
      }
    } catch (error) {
      // Fallback to console logging if Logstash is unavailable
      console.log(`[ELK-FALLBACK] ${JSON.stringify(entry)}`);
      // Don't re-throw to avoid breaking the application
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }
}

// Global ELK logger instances
export const elkLogger = new ELKLogger('users-svc');
