import type { FastifyInstance } from 'fastify';
import { SyncService } from '../services/sync/sync-service.js';

export async function syncRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  // POST /api/v1/sync/push — upload offline activity
  app.post('/push', async (request, reply) => {
    const { deviceId, entries } = request.body as {
      deviceId: string;
      entries: { studentId: string; action: string; payload: unknown }[];
    };

    if (!deviceId || !entries || !Array.isArray(entries)) {
      return reply.status(400).send({ error: 'ValidationError', message: '缺少同步数据' });
    }

    const tagged = entries.map((e) => ({
      studentId: e.studentId,
      deviceId,
      action: e.action as 'completed_question' | 'completed_assessment' | 'viewed_ppt',
      payload: e.payload,
    }));

    const result = await SyncService.push(tagged);
    return result;
  });

  // GET /api/v1/sync/pull — download changes since timestamp
  app.get('/pull', async (request) => {
    const { since, grade } = request.query as { since?: string; grade?: string };

    const result = await SyncService.pull(
      since || new Date(0).toISOString(),
      grade,
    );
    return result;
  });

  // GET /api/v1/sync/question-bank-snapshot — offline question bank
  app.get('/question-bank-snapshot', async (request, reply) => {
    const { grade } = request.query as { grade?: string };

    if (!grade) {
      return reply.status(400).send({ error: 'ValidationError', message: '请指定年级' });
    }

    const snapshot = await SyncService.getQuestionSnapshot(grade);
    return snapshot;
  });
}
