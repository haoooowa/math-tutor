import type { FastifyInstance } from 'fastify';
import { registerSchema, loginSchema } from '@math-tutor/shared';
import { getDb } from '../config/database.js';
import { users } from '../db/schema/index.js';
import { eq } from 'drizzle-orm';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { getEnv } from '../config/env.js';

export async function authRoutes(app: FastifyInstance) {
  // POST /api/v1/auth/register
  app.post('/register', async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'ValidationError',
        message: '输入数据校验失败',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const { phone, password, displayName, role } = parsed.data;
    const db = getDb();

    // Check if phone already registered
    const existing = await db.select({ id: users.id })
      .from(users)
      .where(eq(users.phone, phone))
      .limit(1);

    if (existing.length > 0) {
      return reply.status(409).send({
        error: 'Conflict',
        message: '该手机号已注册',
      });
    }

    // Create user
    const passwordHash = await hashPassword(password);
    const inserted = await db.insert(users)
      .values({
        phone,
        passwordHash,
        displayName,
        role,
      })
      .returning({ id: users.id, phone: users.phone, displayName: users.displayName, role: users.role });

    const user = inserted[0];
    if (!user) {
      return reply.status(500).send({ error: 'InternalError', message: '用户创建失败' });
    }

    // Generate tokens
    const env = getEnv();
    const accessToken = app.jwt.sign(
      { sub: user.id, phone: user.phone, role: user.role },
      { expiresIn: env.JWT_EXPIRES_IN },
    );
    const refreshToken = app.jwt.sign(
      { sub: user.id, type: 'refresh' },
      { expiresIn: env.JWT_REFRESH_EXPIRES_IN },
    );

    return reply.status(201).send({
      user: {
        id: user.id,
        phone: user.phone,
        displayName: user.displayName,
        role: user.role,
      },
      accessToken,
      refreshToken,
      expiresIn: 900, // 15 min in seconds
    });
  });

  // POST /api/v1/auth/login
  app.post('/login', async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'ValidationError',
        message: '请输入正确的手机号和密码',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const { phone, password } = parsed.data;
    const db = getDb();

    const [user] = await db.select()
      .from(users)
      .where(eq(users.phone, phone))
      .limit(1);

    if (!user) {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: '手机号或密码错误',
      });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: '手机号或密码错误',
      });
    }

    const env = getEnv();
    const accessToken = app.jwt.sign(
      { sub: user.id, phone: user.phone, role: user.role },
      { expiresIn: env.JWT_EXPIRES_IN },
    );
    const refreshToken = app.jwt.sign(
      { sub: user.id, type: 'refresh' },
      { expiresIn: env.JWT_REFRESH_EXPIRES_IN },
    );

    return {
      user: {
        id: user.id,
        phone: user.phone,
        displayName: user.displayName,
        role: user.role,
      },
      accessToken,
      refreshToken,
      expiresIn: 900,
    };
  });

  // POST /api/v1/auth/refresh
  app.post('/refresh', async (request, reply) => {
    const body = request.body as { refreshToken?: string };
    if (!body.refreshToken) {
      return reply.status(400).send({ error: 'ValidationError', message: '缺少 refreshToken' });
    }

    try {
      const decoded = app.jwt.verify<{ sub: string; type: string }>(body.refreshToken);
      if (decoded.type !== 'refresh') {
        return reply.status(401).send({ error: 'Unauthorized', message: '无效的 refreshToken' });
      }

      const db = getDb();
      const [user] = await db.select()
        .from(users)
        .where(eq(users.id, decoded.sub))
        .limit(1);

      if (!user) {
        return reply.status(401).send({ error: 'Unauthorized', message: '用户不存在' });
      }

      const env = getEnv();
      const accessToken = app.jwt.sign(
        { sub: user.id, phone: user.phone, role: user.role },
        { expiresIn: env.JWT_EXPIRES_IN },
      );

      return { accessToken, expiresIn: 900 };
    } catch {
      return reply.status(401).send({ error: 'Unauthorized', message: 'refreshToken 已过期或无效' });
    }
  });

  // GET /api/v1/auth/me
  app.get('/me', { onRequest: [app.authenticate] }, async (request) => {
    const db = getDb();
    const [user] = await db.select({
      id: users.id,
      phone: users.phone,
      displayName: users.displayName,
      role: users.role,
      createdAt: users.createdAt,
    })
      .from(users)
      .where(eq(users.id, request.user.sub))
      .limit(1);

    return { user };
  });
}
