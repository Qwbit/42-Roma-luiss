/**
 * WebSocket Proxy Service - Proxies WebSocket connections to game service
 */

import { WebSocket } from 'ws';
import { Logger } from '../utils/logger.js';

export class WebSocketProxy {
  private gameServiceUrl: string;
  private logger: Logger;
  private connections: Map<string, {
    client: any;
    server: WebSocket;
    userId?: number;
  }> = new Map();

  constructor(gameServiceUrl: string) {
    this.gameServiceUrl = gameServiceUrl.replace('http://', 'ws://').replace('https://', 'wss://');
    this.logger = new Logger('WebSocketProxy');
  }

  async handleConnection(connection: any, request: any): Promise<void> {
    const connectionId = this.generateConnectionId();

    try {
      // Extract user info from JWT token if available
      let userId: number | undefined;

      try {
        const token = this.extractTokenFromRequest(request);
        if (token) {
          // Note: In a real implementation, you'd verify the JWT here
          // For now, we'll extract the userId from the token payload
          const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
          userId = payload.userId;
        }
      } catch (error) {
        this.logger.warn('Failed to extract user from token:', error);
      }

      // Create connection to game service
      const gameServiceWsUrl = `${this.gameServiceUrl}/ws`;
      const serverConnection = new WebSocket(gameServiceWsUrl);

      // Store connection info
      this.connections.set(connectionId, {
        client: connection,
        server: serverConnection,
        userId
      });

      // Handle server connection open
      serverConnection.on('open', () => {
        this.logger.info(`WebSocket proxy established: ${connectionId}`, { userId });

        // Send user authentication to game service if available
        if (userId) {
          serverConnection.send(JSON.stringify({
            type: 'auth',
            userId
          }));
        }
      });

      // Handle messages from client to server
      connection.on('message', (message: Buffer) => {
        try {
          const data = JSON.parse(message.toString());

          // Add user ID to message if available
          if (userId && !data.userId) {
            data.userId = userId;
          }

          this.logger.debug(`Client -> Server: ${connectionId}`, { type: data.type, userId });

          if (serverConnection.readyState === WebSocket.OPEN) {
            serverConnection.send(JSON.stringify(data));
          }
        } catch (error) {
          this.logger.error('Error processing client message:', error);
        }
      });

      // Handle messages from server to client
      serverConnection.on('message', (message: Buffer) => {
        try {
          const data = JSON.parse(message.toString());

          this.logger.debug(`Server -> Client: ${connectionId}`, { type: data.type, userId });

          if (connection.readyState === 1) { // WebSocket.OPEN
            connection.send(JSON.stringify(data));
          }
        } catch (error) {
          this.logger.error('Error processing server message:', error);
        }
      });

      // Handle client disconnection
      connection.on('close', (code: number, reason: Buffer) => {
        this.logger.info(`Client disconnected: ${connectionId}`, {
          code,
          reason: reason.toString(),
          userId
        });

        if (serverConnection.readyState === WebSocket.OPEN) {
          serverConnection.close();
        }

        this.connections.delete(connectionId);
      });

      // Handle server disconnection
      serverConnection.on('close', (code: number, reason: Buffer) => {
        this.logger.info(`Server disconnected: ${connectionId}`, {
          code,
          reason: reason.toString(),
          userId
        });

        if (connection.readyState === 1) { // WebSocket.OPEN
          connection.close(1011, 'Game service unavailable');
        }

        this.connections.delete(connectionId);
      });

      // Handle errors
      connection.on('error', (error: Error) => {
        this.logger.error(`Client connection error: ${connectionId}`, error);
        this.cleanupConnection(connectionId);
      });

      serverConnection.on('error', (error: Error) => {
        this.logger.error(`Server connection error: ${connectionId}`, error);
        this.cleanupConnection(connectionId);
      });

      // Handle server connection timeout
      const connectionTimeout = setTimeout(() => {
        if (serverConnection.readyState === WebSocket.CONNECTING) {
          this.logger.warn(`Server connection timeout: ${connectionId}`);
          serverConnection.close();
          connection.close(1011, 'Connection timeout');
        }
      }, 10000); // 10 second timeout

      serverConnection.on('open', () => {
        clearTimeout(connectionTimeout);
      });

    } catch (error) {
      this.logger.error('Error setting up WebSocket proxy:', error);
      connection.close(1011, 'Proxy setup failed');
    }
  }

  private extractTokenFromRequest(request: any): string | null {
    // Try to extract JWT token from various sources

    // 1. Authorization header
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    // 2. Query parameter
    const url = new URL(request.url, 'http://localhost');
    const tokenParam = url.searchParams.get('token');
    if (tokenParam) {
      return tokenParam;
    }

    // 3. Cookie (if using cookie-based auth)
    const cookieHeader = request.headers.cookie;
    if (cookieHeader) {
      const cookies = cookieHeader.split(';').reduce((acc: any, cookie: string) => {
        const [key, value] = cookie.trim().split('=');
        acc[key] = value;
        return acc;
      }, {});

      if (cookies.token) {
        return cookies.token;
      }
    }

    return null;
  }

  private generateConnectionId(): string {
    return `ws_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private cleanupConnection(connectionId: string): void {
    const connection = this.connections.get(connectionId);
    if (connection) {
      try {
        if (connection.client.readyState === 1) {
          connection.client.close();
        }
        if (connection.server.readyState === WebSocket.OPEN) {
          connection.server.close();
        }
      } catch (error) {
        this.logger.error('Error cleaning up connection:', error);
      }

      this.connections.delete(connectionId);
    }
  }

  getConnectionCount(): number {
    return this.connections.size;
  }

  getConnections(): Array<{
    id: string;
    userId?: number;
    connected: boolean;
  }> {
    const result: Array<{
      id: string;
      userId?: number;
      connected: boolean;
    }> = [];

    this.connections.forEach((connection, id) => {
      result.push({
        id,
        userId: connection.userId,
        connected: connection.client.readyState === 1 && connection.server.readyState === WebSocket.OPEN
      });
    });

    return result;
  }

  // Broadcast message to all connected clients
  broadcast(message: any, excludeUserId?: number): void {
    const messageStr = JSON.stringify(message);

    this.connections.forEach((connection) => {
      if (excludeUserId && connection.userId === excludeUserId) {
        return;
      }

      if (connection.client.readyState === 1) {
        try {
          connection.client.send(messageStr);
        } catch (error) {
          this.logger.error('Error broadcasting message:', error);
        }
      }
    });
  }

  // Send message to specific user
  sendToUser(userId: number, message: any): boolean {
    const messageStr = JSON.stringify(message);

    for (const [connectionId, connection] of this.connections) {
      if (connection.userId === userId && connection.client.readyState === 1) {
        try {
          connection.client.send(messageStr);
          return true;
        } catch (error) {
          this.logger.error('Error sending message to user:', error);
          return false;
        }
      }
    }

    return false;
  }

  // Cleanup inactive connections
  cleanup(): void {
    const toRemove: string[] = [];

    this.connections.forEach((connection, id) => {
      const clientClosed = connection.client.readyState !== 1;
      const serverClosed = connection.server.readyState !== WebSocket.OPEN;

      if (clientClosed || serverClosed) {
        toRemove.push(id);
      }
    });

    toRemove.forEach(id => {
      this.cleanupConnection(id);
    });

    if (toRemove.length > 0) {
      this.logger.info(`Cleaned up ${toRemove.length} inactive connections`);
    }
  }
}

// Periodic cleanup
setInterval(() => {
  // This would be called on the instance, but we need to export it for the main server
}, 30000); // 30 seconds
