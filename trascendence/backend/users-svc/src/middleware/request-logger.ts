import { FastifyRequest, FastifyReply } from 'fastify';
import { Logger } from '../utils/logger.js';

const logger = new Logger('RequestLogger');

export async function requestLogger(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const startTime = process.hrtime.bigint();

  reply.addHook('onSend', async (request, reply, payload) => {
    const duration = Number(process.hrtime.bigint() - startTime) / 1000000;
    const userId = (request as any).user?.userId;

    logger.info('Request', {
      method: request.method,
      url: request.url,
      status: reply.statusCode,
      duration,
      userId
    });

    if (duration > 1000) {
      logger.warn('Slow request', { url: request.url, duration });
    }

    return payload;
  });
}
