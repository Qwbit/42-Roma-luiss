import { FastifyError, FastifyRequest, FastifyReply } from 'fastify';
import { Logger } from '../utils/logger.js';

const logger = new Logger('ErrorHandler');

export async function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  logger.error('Request error:', error, {
    method: request.method,
    url: request.url,
    statusCode: error.statusCode
  });

  const statusCode = error.statusCode || 
    (error.code?.startsWith('FST_JWT') ? 401 : 
     error.code?.startsWith('FST_FILE') ? 413 :
     error.validation ? 400 : 500);

  const errorResponse: any = {
    success: false,
    error: error.message || 'An error occurred',
    timestamp: new Date().toISOString()
  };

  if (statusCode === 400 && error.validation) {
    errorResponse.validation = error.validation;
  }

  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    errorResponse.error = 'Internal server error';
  }

  reply.code(statusCode).send(errorResponse);
}
