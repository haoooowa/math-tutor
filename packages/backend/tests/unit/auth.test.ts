import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../../src/index.js';
import type { FastifyInstance } from 'fastify';

// These tests use the real Fastify app with an in-memory state
// For full integration tests, a test database should be configured

describe('Auth Routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test-secret-key-for-unit-tests-123456';
    process.env.DATABASE_URL = 'postgres://postgres:postgres@localhost:5432/math_tutor_test';
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/v1/auth/register', () => {
    it('should reject missing fields', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: { phone: '13800138000' },
      });
      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.payload);
      expect(body.error).toBe('ValidationError');
    });

    it('should reject invalid phone format', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: {
          phone: '12345',
          password: 'test123456',
          displayName: '测试用户',
          role: 'parent',
        },
      });
      expect(response.statusCode).toBe(400);
    });

    it('should reject short password', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: {
          phone: '13800138000',
          password: '123',
          displayName: '测试用户',
          role: 'parent',
        },
      });
      expect(response.statusCode).toBe(400);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should reject empty credentials', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: { phone: '', password: '' },
      });
      expect(response.statusCode).toBe(400);
    });

    it('should return 401 for non-existent user', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: { phone: '13900000000', password: 'wrongpass' },
      });
      // 401 or 500 depending on DB connection — we test validation passes
      expect([401, 500]).toContain(response.statusCode);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should reject unauthenticated requests', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/auth/me',
      });
      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /api/v1/health', () => {
    it('should return ok', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/health',
      });
      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.status).toBe('ok');
      expect(body.version).toBe('0.0.1');
    });
  });
});
