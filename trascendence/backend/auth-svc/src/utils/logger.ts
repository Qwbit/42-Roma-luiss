/**
 * Structured Logger - Consistent logging across services
 */

export enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3
}

export interface LogEntry {
  timestamp: string;
  level: string;
  service: string;
  message: string;
  data?: any;
  error?: any;
}

export class Logger {
  private service: string;
  private logLevel: LogLevel;

  constructor(service: string) {
    this.service = service;
    this.logLevel = this.getLogLevel();
  }

  private getLogLevel(): LogLevel {
    const level = process.env.LOG_LEVEL?.toLowerCase() || 'info';
    switch (level) {
      case 'error': return LogLevel.ERROR;
      case 'warn': return LogLevel.WARN;
      case 'info': return LogLevel.INFO;
      case 'debug': return LogLevel.DEBUG;
      default: return LogLevel.INFO;
    }
  }

  private shouldLog(level: LogLevel): boolean {
    return level <= this.logLevel;
  }

  private formatLog(level: string, message: string, data?: any, error?: any): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      service: this.service,
      message,
      ...(data && { data }),
      ...(error && { error: this.serializeError(error) })
    };
  }

  private serializeError(error: any): any {
    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
        stack: error.stack,
        ...(error.cause && { cause: this.serializeError(error.cause) })
      };
    }
    return error;
  }

  private output(logEntry: LogEntry): void {
    if (process.env.NODE_ENV === 'development') {
      // Pretty print for development
      const timestamp = new Date(logEntry.timestamp).toLocaleTimeString();
      const level = logEntry.level.toUpperCase().padEnd(5);
      const service = `[${logEntry.service}]`.padEnd(15);

      console.log(`${timestamp} ${level} ${service} ${logEntry.message}`);

      if (logEntry.data) {
        console.log('  Data:', JSON.stringify(logEntry.data, null, 2));
      }

      if (logEntry.error) {
        console.error('  Error:', logEntry.error);
      }
    } else {
      // JSON output for production (ELK stack)
      console.log(JSON.stringify(logEntry));
    }
  }

  error(message: string, error?: any, data?: any): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      this.output(this.formatLog('error', message, data, error));
    }
  }

  warn(message: string, data?: any): void {
    if (this.shouldLog(LogLevel.WARN)) {
      this.output(this.formatLog('warn', message, data));
    }
  }

  info(message: string, data?: any): void {
    if (this.shouldLog(LogLevel.INFO)) {
      this.output(this.formatLog('info', message, data));
    }
  }

  debug(message: string, data?: any): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      this.output(this.formatLog('debug', message, data));
    }
  }

  // Structured logging methods for specific events
  authEvent(event: string, userId?: number, email?: string, success: boolean = true, details?: any): void {
    this.info(`Auth: ${event}`, {
      event_type: 'authentication',
      user_id: userId,
      email,
      success,
      ...details
    });
  }

  securityEvent(event: string, details: any): void {
    this.warn(`Security: ${event}`, {
      event_type: 'security',
      ...details
    });
  }

  performanceEvent(operation: string, duration: number, details?: any): void {
    this.info(`Performance: ${operation}`, {
      event_type: 'performance',
      operation,
      duration_ms: duration,
      ...details
    });
  }

  databaseEvent(operation: string, table?: string, duration?: number, error?: any): void {
    if (error) {
      this.error(`Database: ${operation} failed`, error, { table, duration_ms: duration });
    } else {
      this.debug(`Database: ${operation}`, { table, duration_ms: duration });
    }
  }

  httpEvent(method: string, path: string, statusCode: number, duration: number, userId?: number): void {
    const level = statusCode >= 400 ? 'warn' : 'info';
    const message = `HTTP: ${method} ${path} ${statusCode}`;

    const logEntry = this.formatLog(level, message, {
      event_type: 'http',
      method,
      path,
      status_code: statusCode,
      duration_ms: duration,
      user_id: userId
    });

    if (level === 'warn' && this.shouldLog(LogLevel.WARN)) {
      this.output(logEntry);
    } else if (level === 'info' && this.shouldLog(LogLevel.INFO)) {
      this.output(logEntry);
    }
  }
}
