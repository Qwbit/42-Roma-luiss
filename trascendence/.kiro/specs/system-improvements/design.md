# System Improvements Design Document

## Overview

This design addresses critical system improvements for the ft-transcendence project by implementing robust logging infrastructure, fixing Kibana connectivity issues, adding comprehensive error management, implementing tournament winner pages, and creating detailed system documentation.

## Architecture

### Current Issues Analysis

1. **Kibana Connectivity Problems**
   - Docker network isolation preventing Kibana from reaching Elasticsearch
   - Missing environment variables and configuration
   - Incorrect service dependencies and startup order

2. **Poor Logging and Error Management**
   - Inconsistent log formats across services
   - Missing structured logging
   - No centralized error handling
   - Poor user-facing error messages

3. **Missing Tournament Features**
   - No winner announcement page
   - No tournament review/summary
   - Missing post-tournament statistics

4. **Lack of Documentation**
   - No comprehensive system overview
   - Missing component interaction diagrams
   - No operational procedures

## Components and Interfaces

### 1. Enhanced ELK Stack Configuration

#### Elasticsearch Configuration
```yaml
# docker-compose.yml enhancement
elasticsearch:
  image: docker.elastic.co/elasticsearch/elasticsearch:8.11.0
  environment:
    - discovery.type=single-node
    - xpack.security.enabled=false
    - "ES_JAVA_OPTS=-Xms512m -Xmx512m"
  networks:
    - elk-net
  volumes:
    - elasticsearch-data:/usr/share/elasticsearch/data
  healthcheck:
    test: ["CMD-SHELL", "curl -f http://localhost:9200/_cluster/health || exit 1"]
    interval: 30s
    timeout: 10s
    retries: 5
```

#### Kibana Configuration
```yaml
kibana:
  image: docker.elastic.co/kibana/kibana:8.11.0
  environment:
    - ELASTICSEARCH_HOSTS=http://elasticsearch:9200
    - SERVER_NAME=kibana
    - SERVER_HOST=0.0.0.0
  networks:
    - elk-net
    - frontend-net
  depends_on:
    elasticsearch:
      condition: service_healthy
  healthcheck:
    test: ["CMD-SHELL", "curl -f http://localhost:5601/api/status || exit 1"]
    interval: 30s
    timeout: 10s
    retries: 5
```

#### Logstash Pipeline Configuration
```ruby
# logstash/pipeline/ft-transcendence.conf
input {
  http {
    port => 8080
    codec => json
  }
  beats {
    port => 5044
  }
}

filter {
  # Parse JSON logs
  if [message] {
    json {
      source => "message"
      target => "parsed"
    }
  }

  # Add service identification
  if [parsed][service] {
    mutate {
      add_field => { "service_name" => "%{[parsed][service]}" }
    }
  }

  # Parse timestamp
  if [parsed][timestamp] {
    date {
      match => [ "[parsed][timestamp]", "ISO8601" ]
    }
  }

  # Extract error information
  if [parsed][level] == "error" {
    mutate {
      add_field => { "error_category" => "%{[parsed][error_category]}" }
      add_field => { "error_code" => "%{[parsed][error_code]}" }
    }
  }
}

output {
  elasticsearch {
    hosts => ["elasticsearch:9200"]
    index => "ft-transcendence-%{+YYYY.MM.dd}"
    template_name => "ft-transcendence"
    template_pattern => "ft-transcendence-*"
    template => "/usr/share/logstash/templates/ft-transcendence.json"
  }
}
```

### 2. Centralized Logging System

#### Logger Interface
```typescript
// shared/logger.ts
export interface LogEntry {
  timestamp: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  service: string;
  userId?: number;
  sessionId?: string;
  requestId?: string;
  event: string;
  message: string;
  metadata?: Record<string, any>;
  error?: {
    name: string;
    message: string;
    stack: string;
    code?: string;
    category?: string;
  };
  performance?: {
    duration: number;
    memory: number;
  };
}

export class Logger {
  constructor(private serviceName: string) {}

  private createLogEntry(
    level: LogEntry['level'],
    event: string,
    message: string,
    metadata?: Record<string, any>,
    error?: Error
  ): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      service: this.serviceName,
      event,
      message,
      metadata,
      error: error ? {
        name: error.name,
        message: error.message,
        stack: error.stack || '',
        code: (error as any).code,
        category: (error as any).category
      } : undefined
    };
  }

  info(event: string, message: string, metadata?: Record<string, any>) {
    const entry = this.createLogEntry('info', event, message, metadata);
    console.log(JSON.stringify(entry));
    this.sendToLogstash(entry);
  }

  error(event: string, message: string, error?: Error, metadata?: Record<string, any>) {
    const entry = this.createLogEntry('error', event, message, metadata, error);
    console.error(JSON.stringify(entry));
    this.sendToLogstash(entry);
  }

  private async sendToLogstash(entry: LogEntry) {
    try {
      await fetch('http://logstash:8080', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry)
      });
    } catch (err) {
      // Fallback to console if Logstash is unavailable
      console.error('Failed to send log to Logstash:', err);
    }
  }
}
```

#### Service-Specific Logger Implementation
```typescript
// backend/auth-svc/src/utils/logger.ts
import { Logger } from '../../../shared/logger';

export const authLogger = new Logger('auth-svc');

// Usage examples
export function logAuthAttempt(email: string, success: boolean, ip: string) {
  authLogger.info('auth_attempt', `Login attempt for ${email}`, {
    email,
    success,
    ip,
    timestamp: new Date().toISOString()
  });
}

export function logAuthError(error: Error, context: Record<string, any>) {
  authLogger.error('auth_error', 'Authentication error occurred', error, context);
}
```

### 3. Enhanced Error Management System

#### Error Categories and Codes
```typescript
// shared/errors.ts
export enum ErrorCategory {
  AUTHENTICATION = 'authentication',
  AUTHORIZATION = 'authorization',
  VALIDATION = 'validation',
  NETWORK = 'network',
  DATABASE = 'database',
  GAME_ENGINE = 'game_engine',
  TOURNAMENT = 'tournament',
  SYSTEM = 'system'
}

export enum ErrorCode {
  // Authentication errors
  INVALID_CREDENTIALS = 'AUTH_001',
  TOKEN_EXPIRED = 'AUTH_002',
  OAUTH_FAILED = 'AUTH_003',

  // Validation errors
  INVALID_INPUT = 'VAL_001',
  DUPLICATE_ENTRY = 'VAL_002',
  MISSING_REQUIRED = 'VAL_003',

  // Network errors
  CONNECTION_FAILED = 'NET_001',
  TIMEOUT = 'NET_002',
  WEBSOCKET_ERROR = 'NET_003',

  // Game errors
  GAME_STATE_INVALID = 'GAME_001',
  PLAYER_DISCONNECTED = 'GAME_002',
  MATCH_NOT_FOUND = 'GAME_003',

  // Tournament errors
  TOURNAMENT_FULL = 'TOUR_001',
  TOURNAMENT_STARTED = 'TOUR_002',
  INVALID_BRACKET = 'TOUR_003'
}

export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    public category: ErrorCategory,
    message: string,
    public userMessage: string,
    public statusCode: number = 500,
    public metadata?: Record<string, any>
  ) {
    super(message);
    this.name = 'AppError';
  }
}
```

#### Global Error Handler
```typescript
// shared/error-handler.ts
import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from './errors';
import { Logger } from './logger';

export function createErrorHandler(logger: Logger) {
  return async (error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
    // Log the error
    logger.error('request_error', 'Request failed', error, {
      url: request.url,
      method: request.method,
      headers: request.headers,
      body: request.body,
      userId: (request as any).user?.userId
    });

    // Handle different error types
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        success: false,
        error: {
          code: error.code,
          category: error.category,
          message: error.userMessage,
          timestamp: new Date().toISOString()
        }
      });
    }

    // Handle validation errors
    if (error.validation) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'VAL_001',
          category: 'validation',
          message: 'Invalid input data',
          details: error.validation,
          timestamp: new Date().toISOString()
        }
      });
    }

    // Generic server error
    return reply.status(500).send({
      success: false,
      error: {
        code: 'SYS_001',
        category: 'system',
        message: 'An unexpected error occurred. Please try again.',
        timestamp: new Date().toISOString()
      }
    });
  };
}
```

### 4. Tournament Winner and Review System

#### Tournament Results Data Model
```typescript
// backend/matchmaking-svc/src/models/tournament-results.ts
export interface TournamentResults {
  tournamentId: number;
  name: string;
  status: 'completed';
  startedAt: Date;
  completedAt: Date;
  totalParticipants: number;
  totalMatches: number;
  winner: {
    id?: number;
    alias: string;
    displayName?: string;
    avatarUrl?: string;
  };
  finalMatch: {
    id: number;
    player1: ParticipantSummary;
    player2: ParticipantSummary;
    finalScore: { player1: number; player2: number };
    duration: number;
  };
  rankings: ParticipantRanking[];
  statistics: TournamentStatistics;
}

export interface ParticipantRanking {
  position: number;
  participant: ParticipantSummary;
  matchesPlayed: number;
  matchesWon: number;
  totalScore: number;
  averageScore: number;
  eliminatedInRound?: number;
}

export interface TournamentStatistics {
  averageMatchDuration: number;
  longestMatch: { duration: number; participants: string[] };
  shortestMatch: { duration: number; participants: string[] };
  totalPlayTime: number;
  disconnectionRate: number;
}
```

#### Winner Page API Endpoints
```typescript
// backend/matchmaking-svc/src/routes/tournament-results.ts
import { FastifyInstance } from 'fastify';
import { TournamentResults } from '../models/tournament-results';

export async function tournamentResultsRoutes(fastify: FastifyInstance) {
  // Get tournament results
  fastify.get<{
    Params: { tournamentId: string }
  }>('/tournament/:tournamentId/results', async (request, reply) => {
    const { tournamentId } = request.params;

    const results = await getTournamentResults(parseInt(tournamentId));

    if (!results) {
      throw new AppError(
        ErrorCode.TOURNAMENT_NOT_FOUND,
        ErrorCategory.TOURNAMENT,
        `Tournament ${tournamentId} not found`,
        'Tournament not found',
        404
      );
    }

    return { success: true, data: results };
  });

  // Get tournament history for user
  fastify.get('/tournaments/history', async (request, reply) => {
    const userId = (request as any).user?.userId;

    const history = await getUserTournamentHistory(userId);

    return { success: true, data: history };
  });
}

async function getTournamentResults(tournamentId: number): Promise<TournamentResults | null> {
  // Implementation to fetch complete tournament results
  // Including winner, rankings, statistics, and match details
}
```

#### Frontend Winner Page Component
```typescript
// frontend/src/views/tournament-winner.ts
export class TournamentWinnerView {
  private tournamentId: number;
  private results: TournamentResults | null = null;

  constructor(tournamentId: number) {
    this.tournamentId = tournamentId;
  }

  async render(): Promise<string> {
    await this.loadResults();

    if (!this.results) {
      return this.renderError('Tournament results not found');
    }

    return `
      <div class="tournament-winner-page">
        ${this.renderWinnerAnnouncement()}
        ${this.renderFinalMatch()}
        ${this.renderRankings()}
        ${this.renderStatistics()}
        ${this.renderActions()}
      </div>
    `;
  }

  private renderWinnerAnnouncement(): string {
    const winner = this.results!.winner;
    return `
      <div class="winner-announcement">
        <div class="trophy-icon">🏆</div>
        <h1>Tournament Winner!</h1>
        <div class="winner-info">
          ${winner.avatarUrl ? `<img src="${winner.avatarUrl}" alt="Winner Avatar">` : ''}
          <h2>${winner.displayName || winner.alias}</h2>
        </div>
        <div class="tournament-info">
          <p>Tournament: ${this.results!.name}</p>
          <p>Participants: ${this.results!.totalParticipants}</p>
          <p>Duration: ${this.formatDuration(this.results!.completedAt.getTime() - this.results!.startedAt.getTime())}</p>
        </div>
      </div>
    `;
  }

  private renderRankings(): string {
    return `
      <div class="tournament-rankings">
        <h3>Final Rankings</h3>
        <div class="rankings-list">
          ${this.results!.rankings.map(ranking => `
            <div class="ranking-item ${ranking.position <= 3 ? 'podium' : ''}">
              <span class="position">${ranking.position}</span>
              <span class="participant">${ranking.participant.displayName || ranking.participant.alias}</span>
              <span class="stats">${ranking.matchesWon}/${ranking.matchesPlayed} wins</span>
              <span class="score">${ranking.averageScore.toFixed(1)} avg</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  private renderActions(): string {
    return `
      <div class="tournament-actions">
        <button onclick="window.router.navigate('/tournament')" class="btn btn-primary">
          Join New Tournament
        </button>
        <button onclick="window.router.navigate('/profile')" class="btn btn-secondary">
          View Profile
        </button>
        <button onclick="this.shareResults()" class="btn btn-secondary">
          Share Results
        </button>
      </div>
    `;
  }

  private async loadResults(): Promise<void> {
    try {
      const response = await fetch(`/api/tournament/${this.tournamentId}/results`);
      const data = await response.json();

      if (data.success) {
        this.results = data.data;
      }
    } catch (error) {
      console.error('Failed to load tournament results:', error);
    }
  }
}
```

### 5. Frontend Error Management

#### Error Boundary Implementation
```typescript
// frontend/src/utils/error-boundary.ts
export class ErrorBoundary {
  private static instance: ErrorBoundary;
  private errorHandlers: Map<string, (error: Error) => void> = new Map();

  static getInstance(): ErrorBoundary {
    if (!ErrorBoundary.instance) {
      ErrorBoundary.instance = new ErrorBoundary();
    }
    return ErrorBoundary.instance;
  }

  init() {
    // Global error handler
    window.addEventListener('error', (event) => {
      this.handleError(event.error, 'global');
    });

    // Unhandled promise rejection handler
    window.addEventListener('unhandledrejection', (event) => {
      this.handleError(new Error(event.reason), 'promise');
    });
  }

  handleError(error: Error, context: string) {
    console.error(`Error in ${context}:`, error);

    // Log to backend
    this.logError(error, context);

    // Show user-friendly message
    this.showErrorMessage(error);

    // Call registered handlers
    const handler = this.errorHandlers.get(context);
    if (handler) {
      handler(error);
    }
  }

  private async logError(error: Error, context: string) {
    try {
      await fetch('/api/logs/error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          error: {
            name: error.name,
            message: error.message,
            stack: error.stack
          },
          context,
          url: window.location.href,
          userAgent: navigator.userAgent,
          timestamp: new Date().toISOString()
        })
      });
    } catch (logError) {
      console.error('Failed to log error:', logError);
    }
  }

  private showErrorMessage(error: Error) {
    const errorMessage = this.getUserFriendlyMessage(error);

    // Create error notification
    const notification = document.createElement('div');
    notification.className = 'error-notification';
    notification.innerHTML = `
      <div class="error-content">
        <span class="error-icon">⚠️</span>
        <span class="error-text">${errorMessage}</span>
        <button class="error-close" onclick="this.parentElement.parentElement.remove()">×</button>
      </div>
    `;

    document.body.appendChild(notification);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (notification.parentElement) {
        notification.remove();
      }
    }, 5000);
  }

  private getUserFriendlyMessage(error: Error): string {
    // Map technical errors to user-friendly messages
    if (error.message.includes('fetch')) {
      return 'Connection problem. Please check your internet connection and try again.';
    }

    if (error.message.includes('WebSocket')) {
      return 'Connection to game server lost. Attempting to reconnect...';
    }

    if (error.name === 'ValidationError') {
      return 'Please check your input and try again.';
    }

    return 'Something went wrong. Please try again or contact support if the problem persists.';
  }
}
```

## Data Models

### Enhanced Log Schema
```json
{
  "mappings": {
    "properties": {
      "timestamp": { "type": "date" },
      "level": { "type": "keyword" },
      "service": { "type": "keyword" },
      "event": { "type": "keyword" },
      "message": { "type": "text" },
      "userId": { "type": "integer" },
      "sessionId": { "type": "keyword" },
      "requestId": { "type": "keyword" },
      "error": {
        "properties": {
          "name": { "type": "keyword" },
          "message": { "type": "text" },
          "code": { "type": "keyword" },
          "category": { "type": "keyword" },
          "stack": { "type": "text" }
        }
      },
      "metadata": { "type": "object" },
      "performance": {
        "properties": {
          "duration": { "type": "integer" },
          "memory": { "type": "integer" }
        }
      }
    }
  }
}
```

## Error Handling

### Comprehensive Error Recovery
1. **Network Errors**: Automatic retry with exponential backoff
2. **WebSocket Disconnections**: Automatic reconnection with state restoration
3. **Validation Errors**: Field-specific error highlighting
4. **Server Errors**: Graceful degradation with offline capabilities
5. **Game Errors**: State recovery and match resumption

## Testing Strategy

### Logging System Testing
- Unit tests for logger functionality
- Integration tests for ELK stack connectivity
- Load testing for log ingestion performance
- Error simulation for error handling paths

### Tournament System Testing
- End-to-end tournament completion tests
- Winner page rendering tests
- Statistics calculation accuracy tests
- Multi-user tournament scenarios

### Error Management Testing
- Error boundary functionality tests
- User-friendly message display tests
- Error logging and reporting tests
- Recovery mechanism tests
