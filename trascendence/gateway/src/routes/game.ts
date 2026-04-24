/**
 * Game Service Routes
 * Proxy for game room management and WebSocket connections
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

const GAME_SERVICE_URL = process.env.GAME_SERVICE_URL || 'http://game-svc:3004';

export async function gameRoutes(server: FastifyInstance) {
  // Get all game rooms
  server.get('/game/rooms', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const response = await fetch(`${GAME_SERVICE_URL}/rooms`);
      const data = await response.json();
      return reply.send(data);
    } catch (error) {
      server.log.error('Error fetching rooms:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to fetch game rooms'
      });
    }
  });

  // Create a new game room
  server.post('/game/rooms', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      // Add user info to headers for room creation
      const user = (request as any).user;

      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };

      if (user) {
        headers['x-user-id'] = user.id?.toString() || 'anonymous';
        headers['x-user-name'] = user.display_name || user.username || 'Anonymous';
      }

      const response = await fetch(`${GAME_SERVICE_URL}/rooms`, {
        method: 'POST',
        headers,
        body: JSON.stringify(request.body)
      });

      const data = await response.json();
      return reply.send(data);
    } catch (error) {
      server.log.error('Error creating room:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to create game room'
      });
    }
  });

  // Delete a game room
  server.delete('/game/rooms/:roomId', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { roomId } = request.params as { roomId: string };

      const response = await fetch(`${GAME_SERVICE_URL}/rooms/${roomId}`, {
        method: 'DELETE'
      });

      const data = await response.json();
      return reply.send(data);
    } catch (error) {
      server.log.error('Error deleting room:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to delete game room'
      });
    }
  });

  // WebSocket game connection is handled in main gateway index
}
