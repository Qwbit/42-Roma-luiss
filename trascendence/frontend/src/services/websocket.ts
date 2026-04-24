/**
 * WebSocket Service for real-time communication
 * Handles game rooms, reconnection, and message routing
 */

import { Logger } from '../utils/logger.js';

export interface WebSocketMessage {
  type: string;
  data?: any;
  timestamp?: number;
  id?: string;
}

export interface ConnectionOptions {
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
  heartbeatInterval?: number;
  connectionTimeout?: number;
}

export type MessageHandler = (data: any) => void;
export type ConnectionHandler = () => void;
export type ErrorHandler = (error: Error) => void;

export class WebSocketService {
  private ws: WebSocket | null = null;
  private url: string;
  private logger: Logger;
  private messageHandlers: Map<string, MessageHandler[]> = new Map();
  private connectionHandlers: ConnectionHandler[] = [];
  private disconnectionHandlers: ConnectionHandler[] = [];
  private errorHandlers: ErrorHandler[] = [];

  // Connection state
  private connected = false;
  private connecting = false;
  private shouldReconnect = true;
  private reconnectAttempts: number = 0;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;

  // Configuration
  private options: Required<ConnectionOptions>;

  // Room state
  private currentRoom: string | null = null;
  private playerId: string | null = null;

  constructor(url?: string, options: ConnectionOptions = {}) {
    // If URL is provided, use it directly (for game rooms)
    // Otherwise use default WebSocket URL
    if (url) {
      this.url = url;
    } else {
      // Construct WebSocket URL from environment or current location
      let wsUrl = import.meta.env.VITE_WS_URL;
      if (!wsUrl) {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        wsUrl = `${protocol}//${host}/ws`;
      }
      this.url = wsUrl;
    }
    this.logger = new Logger('WebSocketService');

    this.options = {
      reconnectInterval: 2000,
      maxReconnectAttempts: 3, // Limit reconnection attempts
      heartbeatInterval: 30000,
      connectionTimeout: 10000,
      ...options
    };
  }

  public async connect(): Promise<void> {
    if (this.connected || this.connecting) {
      this.logger.warn('Already connected or connecting');
      return;
    }

    // Add connection attempt counter for better debugging
    const attemptId = Date.now();
    this.logger.info(`Starting connection attempt ${attemptId} to: ${this.url}`);

    return new Promise((resolve, reject) => {
      try {
        this.connecting = true;
        this.logger.info(`Connecting to WebSocket: ${this.url}`);

        this.ws = new WebSocket(this.url);

        const connectionTimeout = setTimeout(() => {
          if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
            this.logger.error(`Connection timeout after ${this.options.connectionTimeout}ms for attempt ${attemptId}`);
            this.ws.close();
            reject(new Error(`Connection timeout after ${this.options.connectionTimeout}ms`));
          }
        }, this.options.connectionTimeout);

        this.ws.onopen = () => {
          clearTimeout(connectionTimeout);
          this.logger.info(`WebSocket onopen event fired for attempt ${attemptId}`);
          this.handleOpen();

          // Validate connection is actually working by sending a test message
          setTimeout(() => {
            if (this.connected && this.ws?.readyState === WebSocket.OPEN) {
              this.logger.info(`Connection ${attemptId} validated successfully`);
              resolve();
            } else {
              this.logger.error(`Connection ${attemptId} validation failed`);
              reject(new Error('Connection validation failed'));
            }
          }, 100);
        };

        this.ws.onmessage = (event) => {
          this.handleMessage(event);
        };

        this.ws.onclose = (event) => {
          clearTimeout(connectionTimeout);
          this.logger.warn(`WebSocket onclose event: code=${event.code}, reason="${event.reason}", wasClean=${event.wasClean}`);
          this.handleClose(event);
          if (this.connecting) {
            reject(new Error(`Connection failed: code=${event.code}, reason="${event.reason || 'Unknown reason'}"`));
          }
        };

        this.ws.onerror = (event) => {
          clearTimeout(connectionTimeout);
          this.logger.error('WebSocket onerror event:', event);
          this.handleError(new Error('WebSocket error'));
          if (this.connecting) {
            reject(new Error('Connection failed due to WebSocket error'));
          }
        };

      } catch (error) {
        this.connecting = false;
        reject(error);
      }
    });
  }

  public disconnect(): void {
    this.logger.info('Disconnecting WebSocket');

    this.shouldReconnect = false;
    this.clearReconnectTimer();
    this.clearHeartbeatTimer();

    if (this.ws) {
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }

    this.connected = false;
    this.connecting = false;
    this.currentRoom = null;
  }

  public sendMessage(type: string, data?: any): void {
    if (!this.connected || !this.ws) {
      this.logger.warn(`Cannot send message: not connected (type: ${type})`);
      return;
    }

    const message: WebSocketMessage = {
      type,
      data,
      timestamp: Date.now(),
      id: this.generateMessageId()
    };

    try {
      this.ws.send(JSON.stringify(message));
      this.logger.debug(`Sent message: ${type}`, data);
    } catch (error) {
      this.logger.error('Failed to send message:', error);
      this.handleError(error as Error);
    }
  }

  public async joinRoom(roomId: string, playerAlias?: string): Promise<void> {
    if (!this.connected) {
      throw new Error('Not connected to WebSocket');
    }

    this.currentRoom = roomId;
    this.sendMessage('join', {
      roomId,
      playerId: this.playerId,
      playerAlias
    });

    this.logger.info(`Joining room: ${roomId}`);
  }

  public leaveRoom(): void {
    if (this.currentRoom) {
      this.sendMessage('leave', {
        roomId: this.currentRoom,
        playerId: this.playerId
      });

      this.logger.info(`Leaving room: ${this.currentRoom}`);
      this.currentRoom = null;
    }
  }

  public sendInput(action: string, data?: any): void {
    if (!this.currentRoom) {
      this.logger.warn('Cannot send input: not in a room');
      return;
    }

    this.sendMessage('input', {
      action,
      timestamp: Date.now(),
      ...data
    });
  }

  public sendPing(): void {
    this.sendMessage('ping', { timestamp: Date.now() });
  }

  // Event handlers
  public onMessage(type: string, handler: MessageHandler): () => void {
    if (!this.messageHandlers.has(type)) {
      this.messageHandlers.set(type, []);
    }

    this.messageHandlers.get(type)!.push(handler);

    // Return unsubscribe function
    return () => {
      const handlers = this.messageHandlers.get(type);
      if (handlers) {
        const index = handlers.indexOf(handler);
        if (index !== -1) {
          handlers.splice(index, 1);
        }
      }
    };
  }

  public onConnect(handler: ConnectionHandler): () => void {
    this.connectionHandlers.push(handler);

    return () => {
      const index = this.connectionHandlers.indexOf(handler);
      if (index !== -1) {
        this.connectionHandlers.splice(index, 1);
      }
    };
  }

  public onDisconnect(handler: ConnectionHandler): () => void {
    this.disconnectionHandlers.push(handler);

    return () => {
      const index = this.disconnectionHandlers.indexOf(handler);
      if (index !== -1) {
        this.disconnectionHandlers.splice(index, 1);
      }
    };
  }

  public onError(handler: ErrorHandler): () => void {
    this.errorHandlers.push(handler);

    return () => {
      const index = this.errorHandlers.indexOf(handler);
      if (index !== -1) {
        this.errorHandlers.splice(index, 1);
      }
    };
  }

  // Internal event handlers
  private handleOpen(): void {
    this.logger.info('WebSocket connected successfully');

    this.connected = true;
    this.connecting = false;
    this.reconnectAttempts = 0;
    this.shouldReconnect = true;

    // Log connection state
    this.logger.info(`WebSocket readyState: ${this.ws?.readyState} (OPEN=${WebSocket.OPEN})`);

    this.startHeartbeat();
    this.notifyConnectionHandlers();

    // Send a ping to ensure the connection is working
    setTimeout(() => {
      if (this.connected && this.ws?.readyState === WebSocket.OPEN) {
        this.logger.info('Sending initial ping to verify connection');
        this.sendPing();
      }
    }, 1000);
  }

  private handleMessage(event: MessageEvent): void {
    try {
      // Ignore non-string messages (like ping/pong frames)
      if (typeof event.data !== 'string') {
        return;
      }

      const message: WebSocketMessage = JSON.parse(event.data);

      // Log all messages except gameState (too frequent)
      if (message.type !== 'gameState') {
        this.logger.info('WS Message:', message.type, message);
      }

      // Handle system messages
      if (message.type === 'pong') {
        this.handlePong(message);
        return;
      }

      if (message.type === 'error') {
        this.handleServerError(message);
        return;
      }

      // Route message to handlers
      const handlers = this.messageHandlers.get(message.type);
      if (handlers && handlers.length > 0) {
        handlers.forEach(handler => {
          try {
            // Debug log for problematic messages
            if (message.type === 'playerAssignment' || message.type === 'playerJoined') {
              this.logger.info(`Calling handler for ${message.type} with data:`, message.data);
            }
            handler(message.data);
          } catch (error) {
            this.logger.error(`Error in message handler for ${message.type}:`, error);
            this.logger.error('Message was:', message);
            this.logger.error('Data was:', message.data);
          }
        });
      } else {
        this.logger.warn(`No handler registered for message type: ${message.type}`);
      }

    } catch (error) {
      this.logger.error('Failed to parse WebSocket message:', error);
      this.logger.error('Raw message:', event.data);
      this.logger.error('Message type:', typeof event.data);
      this.logger.error('First 100 chars:', String(event.data).substring(0, 100));
    }
  }

  private handleClose(event: CloseEvent): void {
    this.logger.warn(`WebSocket closed: code=${event.code}, reason="${event.reason}", wasClean=${event.wasClean}`);

    // Log common close codes for debugging
    const closeReasons: { [key: number]: string } = {
      1000: 'Normal closure',
      1001: 'Going away',
      1002: 'Protocol error',
      1003: 'Unsupported data',
      1005: 'No status received',
      1006: 'Abnormal closure',
      1007: 'Invalid frame payload data',
      1008: 'Policy violation',
      1009: 'Message too big',
      1010: 'Mandatory extension',
      1011: 'Internal server error',
      1015: 'TLS handshake'
    };

    this.connected = false;
    this.connecting = false;
    this.clearHeartbeatTimer();

    this.notifyDisconnectionHandlers();

    // Don't reconnect for normal closures or policy violations
    const shouldNotReconnect = [1000, 1001, 1008].includes(event.code);

    if (this.shouldReconnect && !shouldNotReconnect) {
      this.attemptReconnect();
    }
  }

  private handleError(error: Error): void {
    this.logger.error('WebSocket error:', error);

    // Dispatch custom event for global error handling
    window.dispatchEvent(new CustomEvent('websocket-error', { detail: error }));

    this.notifyErrorHandlers(error);
  }

  private handlePong(message: WebSocketMessage): void {
    const latency = Date.now() - (message.data?.timestamp || 0);
    this.logger.debug(`Pong received, latency: ${latency}ms`);
  }

  private handleServerError(message: WebSocketMessage): void {
    const error = new Error(message.data?.message || 'Server error');
    this.logger.error('Server error:', error);

    // If room not found, stop trying to reconnect
    if (message.data?.message === 'Room not found') {
      this.shouldReconnect = false;
      this.logger.info('Room not found - stopping reconnection attempts');
    }

    this.handleError(error);
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.options.maxReconnectAttempts) {
      this.logger.error('Max reconnection attempts reached');
      this.shouldReconnect = false;
      return;
    }

    this.reconnectAttempts++;
    const delay = this.options.reconnectInterval * this.reconnectAttempts;

    this.logger.info(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.options.maxReconnectAttempts})`);

    this.reconnectTimer = window.setTimeout(async () => {
      try {
        this.logger.info(`Starting reconnection attempt ${this.reconnectAttempts}`);
        await this.connect();

        // Rejoin room if we were in one
        if (this.currentRoom) {
          this.logger.info(`Rejoining room: ${this.currentRoom}`);
          await this.joinRoom(this.currentRoom);
        }

        this.logger.info(`Reconnection attempt ${this.reconnectAttempts} successful`);

      } catch (error) {
        this.logger.error(`Reconnection attempt ${this.reconnectAttempts} failed:`, error);
        this.attemptReconnect();
      }
    }, delay);
  }

  private startHeartbeat(): void {
    this.clearHeartbeatTimer();

    this.heartbeatTimer = window.setInterval(() => {
      if (this.connected) {
        this.sendPing();
      }
    }, this.options.heartbeatInterval);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private clearHeartbeatTimer(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private generateMessageId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private notifyConnectionHandlers(): void {
    this.connectionHandlers.forEach(handler => {
      try {
        handler();
      } catch (error) {
        this.logger.error('Error in connection handler:', error);
      }
    });
  }

  private notifyDisconnectionHandlers(): void {
    this.disconnectionHandlers.forEach(handler => {
      try {
        handler();
      } catch (error) {
        this.logger.error('Error in disconnection handler:', error);
      }
    });
  }

  private notifyErrorHandlers(error: Error): void {
    this.errorHandlers.forEach(handler => {
      try {
        handler(error);
      } catch (handlerError) {
        this.logger.error('Error in error handler:', handlerError);
      }
    });
  }

  // Public getters
  public isConnected(): boolean {
    return this.connected;
  }

  public getCurrentRoom(): string | null {
    return this.currentRoom;
  }

  public getPlayerId(): string | null {
    return this.playerId;
  }

  public setPlayerId(id: string): void {
    this.playerId = id;
  }

  public getConnectionState(): string {
    if (!this.ws) return 'disconnected';

    switch (this.ws.readyState) {
      case WebSocket.CONNECTING: return 'connecting';
      case WebSocket.OPEN: return 'connected';
      case WebSocket.CLOSING: return 'closing';
      case WebSocket.CLOSED: return 'closed';
      default: return 'unknown';
    }
  }

  public getReconnectAttempts(): number {
    return this.reconnectAttempts;
  }

  public getLatency(): number {
    // This would need to be implemented with ping/pong timing
    return 0;
  }

  public getUrl(): string {
    return this.url;
  }
}
