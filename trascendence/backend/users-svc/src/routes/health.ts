import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

export async function healthRoutes(fastify: FastifyInstance) {
  fastify.get('/health', async (request: FastifyRequest, reply: FastifyReply) => {
    return reply.send({
      status: 'healthy',
      service: 'users-svc',
      uptime: process.uptime()
    });
  });

  fastify.get('/ready', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await fastify.db.query('SELECT 1');
      return reply.send({ status: 'ready' });
    } catch (error) {
      return reply.status(503).send({ status: 'not ready' });
    }
  });
}
