import type { FastifyInstance, FastifyError } from 'fastify';

export function errorHandlerPlugin(app: FastifyInstance) {
  app.setErrorHandler((err: FastifyError & { validation?: { message: string }[] }, _request, reply) => {
    app.log.error(err);

    // Validation errors
    if (err.validation) {
      return reply.status(400).send({
        error: 'ValidationError',
        message: '请求参数校验失败',
        details: err.validation.map((v) => v.message),
      });
    }

    // Rate limit
    if (err.statusCode === 429) {
      return reply.status(429).send({
        error: 'RateLimit',
        message: '请求过于频繁，请稍后再试',
      });
    }

    // Default
    const statusCode = err.statusCode || 500;
    reply.status(statusCode).send({
      error: err.name || 'InternalError',
      message: statusCode === 500 ? '服务器内部错误' : err.message,
    });
  });
}
