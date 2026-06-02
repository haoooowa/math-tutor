import { getEnv } from './env.js';

let _redis: { connected: boolean } | null = null;

export function getRedis() {
  if (_redis) return _redis;

  const env = getEnv();
  if (!env.REDIS_URL) {
    // Return a stub for development without Redis
    console.warn('⚠️  No REDIS_URL configured — caching disabled');
    _redis = { connected: false };
    return _redis;
  }

  // Redis client will be properly initialized in Phase 3+ when needed
  // For now, return a stub
  _redis = { connected: false };
  return _redis;
}
