/**
 * Game Service - WebSocket rooms and Pong physics
 * Server-authoritative multiplayer game
 */

import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import cors from '@fastify/cors';
import { elkLogger } from './utils/elk-logger.js';

const server = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
    transport: process.env.NODE_ENV === 'development' ? {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname'
      }
    } : undefined
  }
});

const PORT = parseInt(process.env.PORT || '3004', 10);

// Game room management
interface Player {
  id: string;
  name: string;
  connection: any;
  index: 1 | 2;
  ready: boolean;
  disconnected: boolean;
  disconnectedAt?: Date;
  userId?: string | null; // Actual database user ID for stats
}

interface GameRoom {
  id: string;
  name: string;
  host: string;
  players: Map<string, Player>;
  maxPlayers: number;
  status: 'waiting' | 'playing' | 'paused' | 'finished';
  createdAt: Date;
  game: PongGame | null;
  pausedAt?: Date;
  reconnectTimeout?: NodeJS.Timeout;
}

const rooms = new Map<string, GameRoom>();

// Pong game physics (server-authoritative)
class PongGame {
  private roomId: string;
  private state: any;
  private players: Map<string, Player>;
  private gameLoop: NodeJS.Timeout | null = null;
  private readonly FPS = 60;
  private readonly FRAME_TIME = 1000 / this.FPS;
  private lastUpdate: number = Date.now();

  // Paddle control state
  private paddleInputs: Map<string, { action: 'up' | 'down' | 'stop'; lastUpdate: number }> = new Map();

  constructor(roomId: string, players: Map<string, Player>) {
    this.roomId = roomId;
    this.players = players;

    this.state = {
      ball: {
        x: 400,
        y: 200,
        vx: 3 * (Math.random() > 0.5 ? 1 : -1),
        vy: 2 * (Math.random() > 0.5 ? 1 : -1),
        radius: 8
      },
      paddle1: {
        x: 20,
        y: 160,
        width: 10,
        height: 80,
        velocity: 0
      },
      paddle2: {
        x: 770,
        y: 160,
        width: 10,
        height: 80,
        velocity: 0
      },
      score1: 0,
      score2: 0,
      gameStatus: 'playing',
      width: 800,
      height: 400
    };
  }

  start(): void {
    this.state.gameStatus = 'playing';
    this.lastUpdate = Date.now();

    this.gameLoop = setInterval(() => {
      this.update();
    }, this.FRAME_TIME);

    server.log.info('Game started in room ' + this.roomId);
  }

  pause(): void {
    if (this.gameLoop) {
      clearInterval(this.gameLoop);
      this.gameLoop = null;
    }
    this.state.gameStatus = 'paused';
    server.log.info('Game paused in room ' + this.roomId);
  }

  resume(): void {
    if (this.gameLoop) {
      return; // Already running
    }
    this.state.gameStatus = 'playing';
    this.lastUpdate = Date.now();
    this.gameLoop = setInterval(() => {
      this.update();
    }, this.FRAME_TIME);
    server.log.info('Game resumed in room ' + this.roomId);
  }

  stop(): void {
    if (this.gameLoop) {
      clearInterval(this.gameLoop);
      this.gameLoop = null;
    }
    this.state.gameStatus = 'finished';
    server.log.info('Game stopped in room ' + this.roomId);
  }

  handleInput(playerId: string, action: 'up' | 'down' | 'stop'): void {
    this.paddleInputs.set(playerId, {
      action,
      lastUpdate: Date.now()
    });
  }

  private update(): void {
    const now = Date.now();
    const deltaTime = now - this.lastUpdate;
    this.lastUpdate = now;

    this.updatePaddles(deltaTime);
    this.updateBall(deltaTime);
    this.checkCollisions();
    this.checkScoring();

    this.broadcast({
      type: 'gameState',
      data: {
        state: this.state
      }
    });
  }

  private updatePaddles(deltaTime: number): void {
    const ACCELERATION = 0.4;
    const MAX_VELOCITY = 8;
    const normalizedDelta = deltaTime / 16.67;

    this.players.forEach((player, playerId) => {
      const paddle = player.index === 1 ? this.state.paddle1 : this.state.paddle2;
      const input = this.paddleInputs.get(playerId);

      if (!input) {
        paddle.velocity *= 0.9;
        if (Math.abs(paddle.velocity) < 0.1) {
          paddle.velocity = 0;
        }
        return;
      }

      switch (input.action) {
        case 'up':
          paddle.velocity -= ACCELERATION * normalizedDelta;
          paddle.velocity = Math.max(paddle.velocity, -MAX_VELOCITY);
          break;
        case 'down':
          paddle.velocity += ACCELERATION * normalizedDelta;
          paddle.velocity = Math.min(paddle.velocity, MAX_VELOCITY);
          break;
        case 'stop':
          paddle.velocity *= 0.9;
          if (Math.abs(paddle.velocity) < 0.1) {
            paddle.velocity = 0;
          }
          break;
      }

      const newY = paddle.y + paddle.velocity * normalizedDelta;

      if (newY >= 0 && newY + paddle.height <= this.state.height) {
        paddle.y = newY;
      } else {
        paddle.velocity = 0;
        paddle.y = Math.max(0, Math.min(this.state.height - paddle.height, paddle.y));
      }
    });
  }

  private updateBall(deltaTime: number): void {
    const normalizedDelta = deltaTime / 16.67;

    this.state.ball.x += this.state.ball.vx * normalizedDelta;
    this.state.ball.y += this.state.ball.vy * normalizedDelta;
  }

  private checkCollisions(): void {
    const ball = this.state.ball;
    const paddle1 = this.state.paddle1;
    const paddle2 = this.state.paddle2;

    if (ball.y - ball.radius <= 0 || ball.y + ball.radius >= this.state.height) {
      ball.vy = -ball.vy;
      ball.y = Math.max(ball.radius, Math.min(this.state.height - ball.radius, ball.y));
    }

    if (ball.x - ball.radius <= paddle1.x + paddle1.width &&
      ball.x + ball.radius >= paddle1.x &&
      ball.y >= paddle1.y &&
      ball.y <= paddle1.y + paddle1.height &&
      ball.vx < 0) {

      ball.vx = -ball.vx * 1.05;
      ball.x = paddle1.x + paddle1.width + ball.radius;

      const relativeY = (ball.y - (paddle1.y + paddle1.height / 2)) / (paddle1.height / 2);
      ball.vy += relativeY * 2 + paddle1.velocity * 0.1;
    }

    if (ball.x + ball.radius >= paddle2.x &&
      ball.x - ball.radius <= paddle2.x + paddle2.width &&
      ball.y >= paddle2.y &&
      ball.y <= paddle2.y + paddle2.height &&
      ball.vx > 0) {

      ball.vx = -ball.vx * 1.05;
      ball.x = paddle2.x - ball.radius;

      const relativeY = (ball.y - (paddle2.y + paddle2.height / 2)) / (paddle2.height / 2);
      ball.vy += relativeY * 2 + paddle2.velocity * 0.1;
    }

    const maxSpeed = 10;
    const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
    if (speed > maxSpeed) {
      ball.vx = (ball.vx / speed) * maxSpeed;
      ball.vy = (ball.vy / speed) * maxSpeed;
    }
  }

  private checkScoring(): void {
    const ball = this.state.ball;

    if (ball.x - ball.radius < 0) {
      this.state.score2++;
      this.resetBall();
      this.checkWinCondition();
    }

    if (ball.x + ball.radius > this.state.width) {
      this.state.score1++;
      this.resetBall();
      this.checkWinCondition();
    }
  }

  private resetBall(): void {
    this.state.ball.x = this.state.width / 2;
    this.state.ball.y = this.state.height / 2;
    this.state.ball.vx = 3 * (Math.random() > 0.5 ? 1 : -1);
    this.state.ball.vy = 2 * (Math.random() > 0.5 ? 1 : -1);

    this.state.paddle1.velocity = 0;
    this.state.paddle2.velocity = 0;
  }

  private checkWinCondition(): void {
    const WINNING_SCORE = 11;

    if (this.state.score1 >= WINNING_SCORE || this.state.score2 >= WINNING_SCORE) {
      const winner = this.state.score1 >= WINNING_SCORE ? 'Player 1' : 'Player 2';

      this.broadcast({
        type: 'matchResult',
        data: {
          winner,
          finalScore: {
            player1: this.state.score1,
            player2: this.state.score2
          },
          matchId: this.roomId
        }
      });

      this.stop();

      // Mark room as finished but don't delete it yet
      // Room will be deleted only if empty for 1 minute (handled in player disconnect)
      const room = rooms.get(this.roomId);
      if (room) {
        room.status = 'finished';
        server.log.info(`Game finished in room ${this.roomId}. Room will be cleaned up if empty for 1 minute.`);

        // Save match results to database
        this.saveMatchResults(room, winner, this.state.score1, this.state.score2);
      }
    }
  }

  private async saveMatchResults(room: GameRoom, winner: string, score1: number, score2: number): Promise<void> {
    try {
      const playersArray = Array.from(room.players.values());
      if (playersArray.length !== 2) {
        server.log.warn('Cannot save match results: not exactly 2 players');
        return;
      }

      const player1 = playersArray[0];
      const player2 = playersArray[1];

      // Check if both players have user IDs (registered users)
      if (!player1.userId || !player2.userId) {
        server.log.info('Skipping match result save: one or both players are not registered users');
        server.log.info(`Player 1 userId: ${player1.userId}, Player 2 userId: ${player2.userId}`);
        return;
      }

      // Determine winner and loser
      const winnerUserId = winner === 'Player 1' ? player1.userId : player2.userId;
      const loserUserId = winner === 'Player 1' ? player2.userId : player1.userId;
      const winnerScore = winner === 'Player 1' ? score1 : score2;
      const loserScore = winner === 'Player 1' ? score2 : score1;
      const winnerName = winner === 'Player 1' ? player1.name : player2.name;
      const loserName = winner === 'Player 1' ? player2.name : player1.name;

      server.log.info(`Saving match result: Winner=${winnerName}(${winnerUserId}), Loser=${loserName}(${loserUserId}), Score=${winnerScore}-${loserScore}`);

      // Call users service to save match results for both players
      const usersServiceUrl = process.env.USERS_SERVICE_URL || 'http://users-svc:3002';

      // Save for winner
      const winnerResponse = await fetch(`${usersServiceUrl}/users/matches`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: winnerUserId,
          opponentId: loserUserId,
          opponentType: 'human',
          opponentAlias: loserName,
          userScore: winnerScore,
          opponentScore: loserScore,
          result: 'win',
          duration: 0, // We don't track duration yet
          tournamentId: null
        })
      });

      if (!winnerResponse.ok) {
        const errorText = await winnerResponse.text();
        server.log.error(`Failed to save winner stats: ${winnerResponse.status} - ${errorText}`);
      }

      // Save for loser
      const loserResponse = await fetch(`${usersServiceUrl}/users/matches`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: loserUserId,
          opponentId: winnerUserId,
          opponentType: 'human',
          opponentAlias: winnerName,
          userScore: loserScore,
          opponentScore: winnerScore,
          result: 'loss',
          duration: 0,
          tournamentId: null
        })
      });

      if (!loserResponse.ok) {
        const errorText = await loserResponse.text();
        server.log.error(`Failed to save loser stats: ${loserResponse.status} - ${errorText}`);
      }

      server.log.info('Match results saved successfully for both players');
    } catch (error) {
      server.log.error('Failed to save match results:', error);
    }
  }

  private broadcast(message: any): void {
    this.players.forEach(player => {
      try {
        if (player.connection && player.connection.socket.readyState === 1) {
          player.connection.socket.send(JSON.stringify(message));
        }
      } catch (error) {
        server.log.error('Error broadcasting to player:', error);
      }
    });
  }
}

function generateRoomId(): string {
  return 'room_' + Date.now() + '_' + Math.random().toString(36).substring(2, 11);
}

function createRoom(name: string, hostId: string, hostName: string): GameRoom {
  const roomId = generateRoomId();

  const room: GameRoom = {
    id: roomId,
    name,
    host: hostName,
    players: new Map(),
    maxPlayers: 2,
    status: 'waiting',
    createdAt: new Date(),
    game: null
  };

  rooms.set(roomId, room);
  server.log.info(`Room created: ${roomId} by ${hostName}. Total rooms: ${rooms.size}`);

  return room;
}

function getRoomsList() {
  return Array.from(rooms.values()).map(room => ({
    id: room.id,
    name: room.name,
    host: room.host,
    players: Array.from(room.players.values()).filter(p => !p.disconnected).length,
    maxPlayers: room.maxPlayers,
    status: room.status,
    createdAt: room.createdAt.toISOString()
  }));
}

async function start() {
  try {
    await server.register(cors, {
      origin: true,
      credentials: true
    });

    await server.register(websocket);



    server.get('/health', async () => ({
      status: 'healthy',
      service: 'game-svc',
      timestamp: new Date().toISOString(),
      activeRooms: rooms.size
    }));

    server.get('/rooms', async () => {
      const roomsList = getRoomsList();
      server.log.info(`GET /rooms - Total rooms in memory: ${rooms.size}, Rooms in list: ${roomsList.length}`);
      return {
        success: true,
        data: {
          rooms: roomsList
        }
      };
    });

    server.post('/rooms', async (request, reply) => {
      const { name } = request.body as any;

      if (!name || typeof name !== 'string') {
        return reply.code(400).send({
          success: false,
          error: 'Room name is required'
        });
      }

      const userId = (request.headers['x-user-id'] as string) || 'anonymous';
      const userName = (request.headers['x-user-name'] as string) || 'Anonymous';

      const room = createRoom(name, userId, userName);

      return {
        success: true,
        data: {
          roomId: room.id,
          room: {
            id: room.id,
            name: room.name,
            host: room.host,
            players: 0,
            maxPlayers: room.maxPlayers,
            status: room.status
          }
        }
      };
    });

    server.delete('/rooms/:roomId', async (request, reply) => {
      const { roomId } = request.params as { roomId: string };

      const room = rooms.get(roomId);
      if (!room) {
        return reply.code(404).send({
          success: false,
          error: 'Room not found'
        });
      }

      // Stop game if running
      if (room.game) {
        room.game.stop();
        room.game = null;
      }

      // Clear reconnect timeout if exists
      if (room.reconnectTimeout) {
        clearTimeout(room.reconnectTimeout);
      }

      // Notify all players that room is being deleted
      room.players.forEach(player => {
        if (player.connection && player.connection.socket.readyState === 1) {
          player.connection.socket.send(JSON.stringify({
            type: 'roomDeleted',
            data: {
              message: 'Room has been deleted by admin'
            }
          }));
          player.connection.socket.close(1000, 'Room deleted');
        }
      });

      // Delete the room
      rooms.delete(roomId);
      server.log.info(`Room ${roomId} deleted by admin. Total rooms: ${rooms.size}`);

      return {
        success: true,
        data: {
          message: 'Room deleted successfully'
        }
      };
    });

    server.register(async function (fastify) {
      fastify.get('/game/:roomId', { websocket: true }, (connection, request) => {
        const { roomId } = request.params as { roomId: string };
        let playerId = (request.query as any).playerId || `player_${Date.now()}`;
        let playerName = (request.query as any).playerName || null;

        // Get actual user ID from headers (set by gateway from JWT)
        const actualUserId = (request.headers['x-user-id'] as string) || null;

        // Make playerId unique if it's "anonymous"
        if (playerId === 'anonymous') {
          playerId = `anonymous_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        }

        let room = rooms.get(roomId);

        // Auto-create room for tournament matches
        if (!room && roomId.startsWith('tournament-match-')) {
          server.log.info('Auto-creating tournament room: ' + roomId);
          room = {
            id: roomId,
            name: `Tournament Match ${roomId.split('-').pop()}`,
            host: playerId,
            players: new Map(),
            maxPlayers: 2,
            status: 'waiting',
            createdAt: new Date(),
            game: null
          };
          rooms.set(roomId, room);
        }

        if (!room) {
          connection.socket.send(JSON.stringify({
            type: 'error',
            data: { message: 'Room not found' }
          }));
          connection.socket.close(1008, 'Room not found');
          return;
        }

        // Check if player is reconnecting
        const existingPlayer = room.players.get(playerId);
        let player: Player;
        let playerIndex: 1 | 2;
        let isReconnect = false;

        if (existingPlayer && existingPlayer.disconnected) {
          // Player is reconnecting
          isReconnect = true;
          player = existingPlayer;
          player.connection = connection;
          player.disconnected = false;
          player.disconnectedAt = undefined;
          playerIndex = player.index;

          // Clear reconnect timeout
          if (room.reconnectTimeout) {
            clearTimeout(room.reconnectTimeout);
            room.reconnectTimeout = undefined;
          }

          server.log.info('Player ' + playerId + ' reconnected to room ' + roomId);

          // Resume game if all players are connected
          const allConnected = Array.from(room.players.values()).every(p => !p.disconnected);
          if (allConnected && room.game && room.status === 'paused') {
            room.game.resume();
            room.status = 'playing';
            room.pausedAt = undefined;

            // Notify all players that game resumed
            room.players.forEach(p => {
              if (p.connection && p.connection.socket.readyState === 1) {
                p.connection.socket.send(JSON.stringify({
                  type: 'gameResumed',
                  data: {
                    message: 'All players reconnected. Game resumed!'
                  }
                }));
              }
            });
          }
        } else if (room.players.size >= room.maxPlayers) {
          // Room is full and player is not reconnecting
          connection.socket.send(JSON.stringify({
            type: 'error',
            data: { message: 'Room is full' }
          }));
          connection.socket.close(1008, 'Room is full');
          return;
        } else {
          // New player joining
          playerIndex = (room.players.size + 1) as 1 | 2;
          player = {
            id: playerId,
            name: playerName || `Player ${playerIndex}`,
            connection,
            index: playerIndex,
            ready: false, // Start as not ready
            disconnected: false,
            userId: actualUserId // Store actual user ID for stats
          };

          room.players.set(playerId, player);
          server.log.info('Player ' + playerId + ' (' + player.name + ') joined room ' + roomId + ' as Player ' + playerIndex + ', userId: ' + actualUserId);


        }

        const assignmentMessage = {
          type: 'playerAssignment',
          data: {
            playerIndex,
            playerId,
            playerName: player.name
          }
        };
        server.log.info('Sending playerAssignment:', assignmentMessage);
        connection.socket.send(JSON.stringify(assignmentMessage));

        // Send existing players to the new player
        room.players.forEach(p => {
          if (p.id !== playerId && p.connection && p.connection.socket.readyState === 1) {
            connection.socket.send(JSON.stringify({
              type: 'playerJoined',
              data: {
                playerIndex: p.index,
                playerName: p.name,
                playerId: p.id
              }
            }));
            server.log.info(`Sent existing player ${p.name} to new player ${player.name}`);
          }
        });

        // Notify OTHER players about the new player (not the player themselves)
        room.players.forEach(p => {
          if (p.id !== playerId && p.connection && p.connection.socket.readyState === 1) {
            p.connection.socket.send(JSON.stringify({
              type: 'playerJoined',
              data: {
                playerIndex,
                playerName: player.name,
                playerId
              }
            }));
            server.log.info(`Notified ${p.name} about new player ${player.name}`);
          }
        });

        // Don't auto-start game - wait for both players to be ready
        // Game will start when both players send 'playerReady' message

        connection.socket.on('message', (message: Buffer) => {
          try {
            const data = JSON.parse(message.toString());
            server.log.info(`Received message from player ${playerId}:`, data);

            if (data.type === 'input' && room.game) {
              room.game.handleInput(playerId, data.data.action);
            } else if (data.type === 'playerReady') {
              // Mark player as ready
              player.ready = true;
              server.log.info('Player ' + playerId + ' is ready');

              // Notify all players
              room.players.forEach(p => {
                if (p.connection && p.connection.socket.readyState === 1) {
                  p.connection.socket.send(JSON.stringify({
                    type: 'playerReady',
                    data: {
                      playerIndex,
                      playerName: player.name,
                      playerId
                    }
                  }));
                }
              });

              // Check if all players are ready
              const allReady = Array.from(room.players.values()).every(p => p.ready);
              if (allReady && room.players.size === 2 && !room.game) {
                // Start the game
                room.status = 'playing';
                room.game = new PongGame(roomId, room.players);
                room.game.start();
                server.log.info('Game started in room ' + roomId + ' - all players ready');


              }
            } else if (data.type === 'ping') {
              // Respond to ping with pong
              connection.socket.send(JSON.stringify({
                type: 'pong',
                data: { timestamp: data.data?.timestamp || Date.now() }
              }));
            } else if (data.type === 'leave') {
              // Player is intentionally leaving the room
              server.log.info(`Player ${playerId} is leaving room ${roomId}`);
              server.log.info(`Room players before leave: ${room.players.size}`);

              // Remove player immediately
              room.players.delete(playerId);
              server.log.info(`Room players after leave: ${room.players.size}`);

              // Stop game if it was playing
              if (room.game) {
                room.game.stop();
                room.game = null;
              }

              // Reset room status to waiting for new players
              room.status = 'waiting';

              // Reset ready status for remaining players
              room.players.forEach(p => {
                p.ready = false;
              });

              // Notify remaining players
              room.players.forEach(p => {
                if (p.connection && p.connection.socket.readyState === 1) {
                  p.connection.socket.send(JSON.stringify({
                    type: 'playerLeft',
                    data: {
                      playerIndex,
                      playerName: player.name,
                      playerId,
                      message: `${player.name} left the game. Waiting for new player...`
                    }
                  }));
                }
              });

              server.log.info(`Room ${roomId} reset to waiting status with ${room.players.size} player(s) remaining`);
              server.log.info(`Total rooms in memory after leave: ${rooms.size}`);

              // If room is empty and game was finished, schedule deletion after 1 minute
              if (room.players.size === 0 && room.status === 'finished') {
                server.log.info(`Room ${roomId} is empty after game finished. Scheduling deletion in 1 minute.`);
                setTimeout(() => {
                  const currentRoom = rooms.get(roomId);
                  if (currentRoom && currentRoom.players.size === 0) {
                    rooms.delete(roomId);
                    server.log.info(`Room ${roomId} deleted after being empty for 1 minute`);
                  }
                }, 60000); // 1 minute
              }

              // Close the connection cleanly
              connection.socket.close(1000, 'Player left');
            }
          } catch (error) {
            server.log.error('Error parsing message from player ' + playerId + ':', error);
            server.log.error('Raw message:', message.toString());
          }
        });

        connection.socket.on('error', (error: Error) => {
          server.log.error(`WebSocket error for player ${playerId} in room ${roomId}:`, error);
        });

        connection.socket.on('close', (code: number, reason: Buffer) => {
          server.log.info(`Player ${playerId} disconnected from room ${roomId}: code=${code}, reason="${reason.toString()}"`);
          server.log.info(`Current room players before handling disconnect: ${room.players.size}`);
          server.log.info(`Room status: ${room.status}`);
          server.log.info(`Total rooms in memory: ${rooms.size}`);

          // If player already left intentionally (code 1000 with reason "Player left"), don't process disconnect
          if (code === 1000 && reason.toString() === 'Player left') {
            server.log.info(`Player ${playerId} already processed leave, skipping disconnect handler`);
            return;
          }

          // Mark player as disconnected instead of removing
          player.disconnected = true;
          player.disconnectedAt = new Date();

          elkLogger.logInfo(
            `Player ${player.name} disconnected from room ${roomId}`,
            'gameplay',
            undefined,
            {
              roomId,
              playerId,
              playerName: player.name,
              disconnectCode: code,
              reason: reason.toString()
            }
          ).catch(() => {}); // Don't block on logging errors

          // Pause the game if it's playing
          if (room.game && room.status === 'playing') {
            room.game.pause();
            room.status = 'paused';
            room.pausedAt = new Date();
          }

          // Notify other players
          room.players.forEach(p => {
            if (p.id !== playerId && p.connection && p.connection.socket.readyState === 1) {
              p.connection.socket.send(JSON.stringify({
                type: 'playerDisconnected',
                data: {
                  playerIndex,
                  playerName: player.name,
                  playerId,
                  message: 'Player disconnected. Waiting for reconnection...'
                }
              }));
            }
          });

          // Set timeout to close room if player doesn't reconnect (2 minutes)
          room.reconnectTimeout = setTimeout(() => {
            server.log.info('Reconnect timeout for room ' + roomId);

            // Check if player is still disconnected
            const disconnectedPlayer = room.players.get(playerId);
            if (disconnectedPlayer && disconnectedPlayer.disconnected) {
              // Remove disconnected player
              room.players.delete(playerId);

              // Stop game and reset room
              if (room.game) {
                room.game.stop();
                room.game = null;
              }

              // Reset ready status for remaining players
              room.players.forEach(p => {
                p.ready = false;
              });

              // Notify remaining players
              room.players.forEach(p => {
                if (p.connection && p.connection.socket.readyState === 1) {
                  p.connection.socket.send(JSON.stringify({
                    type: 'playerLeft',
                    data: {
                      playerIndex,
                      playerName: player.name,
                      playerId,
                      message: 'Player failed to reconnect. Waiting for new player...'
                    }
                  }));
                }
              });

              // If room is empty and game was finished, schedule deletion after 1 minute
              if (room.players.size === 0 && room.status === 'finished') {
                server.log.info(`Room ${roomId} is empty after game finished. Scheduling deletion in 1 minute.`);
                setTimeout(() => {
                  const currentRoom = rooms.get(roomId);
                  if (currentRoom && currentRoom.players.size === 0) {
                    rooms.delete(roomId);
                    server.log.info(`Room ${roomId} deleted after being empty for 1 minute`);
                  }
                }, 60000); // 1 minute
              } else if (room.players.size > 0) {
                // Room has players, reset to waiting
                room.status = 'waiting';
                server.log.info(`Room ${roomId} reset to waiting status with ${room.players.size} player(s) remaining`);
              }
            }
          }, 120000); // 2 minutes
        });
      });
    });

    await server.listen({ port: PORT, host: '0.0.0.0' });
    server.log.info('Game service started on port ' + PORT);

  } catch (error) {
    server.log.error('Failed to start game service:', error);
    process.exit(1);
  }
}

start();
