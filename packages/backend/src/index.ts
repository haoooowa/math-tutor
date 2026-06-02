import Fastify from 'fastify';
import cors from '@fastify/cors';
import { loadEnv } from './config/env.js';
import { authPlugin } from './plugins/auth.js';
import { errorHandlerPlugin } from './plugins/error-handler.js';
import { authRoutes } from './routes/auth.routes.js';
import { studentRoutes } from './routes/student.routes.js';
import { questionRoutes } from './routes/question.routes.js';
import { knowledgePointRoutes } from './routes/knowledge-point.routes.js';
import { assessmentRoutes } from './routes/assessment.routes.js';
import { pptRoutes } from './routes/ppt.routes.js';
import { tutoringRoutes } from './routes/tutoring.routes.js';
import { examPaperRoutes } from './routes/exam-paper.routes.js';
import { chatRoutes } from './routes/chat.routes.js';
import { syncRoutes } from './routes/sync.routes.js';
import { adminRoutes } from './routes/admin.routes.js';

export async function buildApp() {
  const env = loadEnv();

  const app = Fastify({
    logger: {
      level: env.NODE_ENV === 'development' ? 'info' : 'warn',
      transport: env.NODE_ENV === 'development'
        ? { target: 'pino-pretty', options: { colorize: true } }
        : undefined,
    },
  });

  // Plugins
  await app.register(cors, {
    origin: true,
    credentials: true,
  });

  errorHandlerPlugin(app);
  await authPlugin(app);

  // Routes
  await app.register(authRoutes, { prefix: '/api/v1/auth' });
  await app.register(studentRoutes, { prefix: '/api/v1/students' });
  await app.register(questionRoutes, { prefix: '/api/v1/questions' });
  await app.register(knowledgePointRoutes, { prefix: '/api/v1/curriculum' });
  await app.register(assessmentRoutes, { prefix: '/api/v1/assessments' });
  await app.register(pptRoutes, { prefix: '/api/v1/ppts' });
  await app.register(tutoringRoutes, { prefix: '/api/v1/tutoring' });
  await app.register(examPaperRoutes, { prefix: '/api/v1/exam-papers' });
  await app.register(chatRoutes, { prefix: '/api/v1/chat' });
  await app.register(syncRoutes, { prefix: '/api/v1/sync' });
  await app.register(adminRoutes, { prefix: '/api/v1/admin' });

  // Health check
  app.get('/api/v1/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '0.0.1',
  }));

  return app;
}

// Start server when run directly (not imported as a module)
import { fileURLToPath } from 'node:url';
const isMainModule = process.argv[1] === fileURLToPath(import.meta.url);
if (isMainModule) {
  const start = async () => {
    const app = await buildApp();
    const env = loadEnv();
    try {
      await app.listen({ host: env.HOST, port: env.PORT });
      console.log(`🚀 Server running at http://${env.HOST}:${env.PORT}`);
    } catch (err) {
      app.log.error(err);
      process.exit(1);
    }
  };
  start();
}
