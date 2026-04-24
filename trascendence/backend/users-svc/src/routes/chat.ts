/**
 * Chat Routes - Simple 1-to-1 messaging
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { Logger } from '../utils/logger.js';

const logger = new Logger('ChatRoutes');

export async function chatRoutes(fastify: FastifyInstance) {
  
  // Send message
  fastify.post('/send', async (request: FastifyRequest<{
    Body: { receiverId: number; message: string }
  }>, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
      const senderId = (request.user as any).userId;
      const { receiverId, message } = request.body;

      if (!receiverId || !message || message.trim().length === 0) {
        return reply.status(400).send({ error: 'receiverId and message required' });
      }

      if (message.length > 1000) {
        return reply.status(400).send({ error: 'Message too long (max 1000 chars)' });
      }

      const result = await fastify.db.query(
        `INSERT INTO chat_messages (sender_id, receiver_id, message)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [senderId, receiverId, message.trim()]
      );

      logger.info(`Message sent: ${senderId} -> ${receiverId}`);
      return reply.send({ success: true, message: result.rows[0] });
    } catch (error: any) {
      logger.error('Send message error:', error);
      return reply.status(500).send({ error: 'Failed to send message' });
    }
  });

  // Get messages with a user
  fastify.get('/:userId', async (request: FastifyRequest<{
    Params: { userId: string };
    Querystring: { limit?: string; offset?: string }
  }>, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
      const currentUserId = (request.user as any).userId;
      const otherUserId = parseInt(request.params.userId);
      const limit = parseInt(request.query.limit || '50');

      const result = await fastify.db.query(
        `SELECT cm.*, 
                sender.display_name as sender_name,
                receiver.display_name as receiver_name
         FROM chat_messages cm
         JOIN users sender ON cm.sender_id = sender.id
         JOIN users receiver ON cm.receiver_id = receiver.id
         WHERE (cm.sender_id = $1 AND cm.receiver_id = $2)
            OR (cm.sender_id = $2 AND cm.receiver_id = $1)
         ORDER BY cm.created_at DESC
         LIMIT $3`,
        [currentUserId, otherUserId, limit]
      );

      // Mark as read
      await fastify.db.query(
        `UPDATE chat_messages SET is_read = true
         WHERE sender_id = $1 AND receiver_id = $2 AND is_read = false`,
        [otherUserId, currentUserId]
      );

      return reply.send({ 
        success: true, 
        messages: result.rows.reverse() 
      });
    } catch (error: any) {
      logger.error('Get messages error:', error);
      return reply.status(500).send({ error: 'Failed to get messages' });
    }
  });

  // Get unread count
  fastify.get('/unread/count', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
      const userId = (request.user as any).userId;

      const result = await fastify.db.query(
        'SELECT COUNT(*) as count FROM chat_messages WHERE receiver_id = $1 AND is_read = false',
        [userId]
      );

      return reply.send({ 
        success: true, 
        unreadCount: parseInt(result.rows[0].count || '0') 
      });
    } catch (error: any) {
      logger.error('Unread count error:', error);
      return reply.status(500).send({ error: 'Failed to get unread count' });
    }
  });
}
