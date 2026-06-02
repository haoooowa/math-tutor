import type { FastifyInstance } from 'fastify';
import { getAIGateway } from '../services/ai/gateway.js';
import { socraticTutoringPrompt } from '../services/ai/prompts/tutor-prompts.js';

interface ChatMessage {
  role: 'student' | 'tutor';
  content: string;
}

export async function chatRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  // POST /api/v1/chat/tutor — one-shot AI tutoring response
  app.post('/tutor', async (request, reply) => {
    const { message, history, context } = request.body as {
      message: string;
      history?: ChatMessage[];
      context?: { studentGrade?: string; currentTopic?: string };
    };

    if (!message?.trim()) {
      return reply.status(400).send({ error: 'ValidationError', message: '请输入问题' });
    }

    const grade = context?.studentGrade || '初中';
    const topic = context?.currentTopic || '数学';

    const historyText = (history || [])
      .map((m) => `${m.role === 'student' ? '学生' : '老师'}：${m.content}`)
      .join('\n');

    const { system, user } = socraticTutoringPrompt({
      studentGrade: grade,
      currentTopic: topic,
      studentQuestion: message,
      context: historyText || '新对话开始',
    });

    const ai = getAIGateway();
    const result = await ai.generate({
      systemPrompt: system,
      userPrompt: user,
      temperature: 0.7,
      maxTokens: 1000,
    });

    return {
      reply: result.content,
      provider: result.provider,
    };
  });

  // GET /api/v1/chat/tutor/stream — SSE streaming AI tutoring
  app.get('/tutor/stream', async (request, reply) => {
    const { message, grade, topic } = request.query as {
      message?: string;
      grade?: string;
      topic?: string;
    };

    if (!message?.trim()) {
      return reply.status(400).send({ error: 'ValidationError', message: '请输入问题' });
    }

    const { system, user } = socraticTutoringPrompt({
      studentGrade: grade || '初中',
      currentTopic: topic || '数学',
      studentQuestion: message,
      context: '新对话',
    });

    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    });

    const ai = getAIGateway();
    try {
      let fullContent = '';
      await ai.generateStream(
        { systemPrompt: system, userPrompt: user, temperature: 0.7, maxTokens: 800 },
        (chunk) => {
          fullContent += chunk;
          reply.raw.write(`data: ${JSON.stringify({ chunk, full: fullContent })}\n\n`);
        },
      );
      reply.raw.write(`data: ${JSON.stringify({ done: true, full: fullContent })}\n\n`);
    } catch (err) {
      reply.raw.write(`data: ${JSON.stringify({ error: '生成失败，请稍后再试' })}\n\n`);
    }
    reply.raw.end();
  });
}
