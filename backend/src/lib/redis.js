import Redis from 'ioredis'

const isTest = process.env.NODE_ENV === 'test'

export const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
  lazyConnect: false,
  // En test, ne pas retenter la connexion après teardown (évite les logs post-Jest)
  retryStrategy: isTest ? () => null : (times) => Math.min(times * 50, 2000),
})

redis.on('error', (err) => { if (!isTest) console.error('[Redis] Erreur :', err.message) })
redis.on('connect', () => { if (!isTest) console.log('[Redis] Connecté') })
