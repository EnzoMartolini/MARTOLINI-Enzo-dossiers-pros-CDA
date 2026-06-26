import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../prisma/prisma.js', () => ({
  prisma: {
    user: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}))

vi.mock('../lib/redis.js', () => ({
  redis: {
    get: vi.fn(),
    set: vi.fn(),
    incr: vi.fn(),
    expire: vi.fn(),
    del: vi.fn(),
  },
}))

vi.mock('bcrypt', () => ({
  default: { hash: vi.fn(), compare: vi.fn() },
}))

vi.mock('jsonwebtoken', () => ({
  default: { sign: vi.fn(), verify: vi.fn() },
}))

import { prisma } from '../../prisma/prisma.js'
import { redis } from '../lib/redis.js'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { registerService, loginService, refreshService, logoutService } from '../services/auth.service.js'
import crypto from 'crypto'

beforeEach(() => vi.clearAllMocks())

describe('registerService', () => {
  it('crée un utilisateur et retourne un accessToken', async () => {
    prisma.user.findFirst.mockResolvedValue(null)
    bcrypt.hash.mockResolvedValue('hashed_password')
    prisma.user.create.mockResolvedValue({ id: 1, username: 'testuser', mail: 'test@test.com', role: 'PLAYER', password: 'hashed_password' })
    jwt.sign.mockReturnValue('fake_token')
    redis.set.mockResolvedValue('OK')

    const result = await registerService({ username: 'testuser', email: 'test@test.com', password: 'Password123' })

    expect(result).toHaveProperty('accessToken')
    expect(result).toHaveProperty('user')
    expect(result.user.username).toBe('testuser')
    expect(result.user).not.toHaveProperty('password')
  })

  it('refuse si le username est déjà pris', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 1, username: 'testuser', mail: 'other@test.com' })

    await expect(
      registerService({ username: 'testuser', email: 'autre@test.com', password: 'Password123' })
    ).rejects.toMatchObject({ status: 409 })
  })

  it('refuse si l\'email est déjà pris', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 1, username: 'other', mail: 'test@test.com' })

    await expect(
      registerService({ username: 'newuser', email: 'test@test.com', password: 'Password123' })
    ).rejects.toMatchObject({ status: 409 })
  })
})

describe('loginService', () => {
  it('retourne un accessToken avec des identifiants valides', async () => {
    redis.incr.mockResolvedValue(1)
    redis.expire.mockResolvedValue(1)
    redis.del.mockResolvedValue(1)
    prisma.user.findUnique.mockResolvedValue({ id: 1, mail: 'test@test.com', password: 'hashed', role: 'PLAYER', username: 'testuser' })
    bcrypt.compare.mockResolvedValue(true)
    jwt.sign.mockReturnValue('fake_token')
    redis.set.mockResolvedValue('OK')

    const result = await loginService({ email: 'test@test.com', password: 'Password123', ip: '127.0.0.1' })

    expect(result).toHaveProperty('accessToken')
    expect(result.user).not.toHaveProperty('password')
  })

  it('bloque après 5 tentatives échouées (RG-007)', async () => {
    redis.incr.mockResolvedValue(6)

    await expect(
      loginService({ email: 'test@test.com', password: 'wrong', ip: '127.0.0.1' })
    ).rejects.toMatchObject({ status: 429 })
  })

  it('rejette des identifiants invalides avec un message générique (OWASP RG-007)', async () => {
    redis.incr.mockResolvedValue(1)
    redis.expire.mockResolvedValue(1)
    prisma.user.findUnique.mockResolvedValue(null)

    await expect(
      loginService({ email: 'inconnu@test.com', password: 'wrong', ip: '127.0.0.1' })
    ).rejects.toMatchObject({ message: 'Identifiants invalides', status: 401 })
  })

  it('rejette si le mot de passe est incorrect', async () => {
    redis.incr.mockResolvedValue(1)
    redis.expire.mockResolvedValue(1)
    prisma.user.findUnique.mockResolvedValue({ id: 1, mail: 'test@test.com', password: 'hashed', role: 'PLAYER', username: 'testuser' })
    bcrypt.compare.mockResolvedValue(false)

    await expect(
      loginService({ email: 'test@test.com', password: 'wrong', ip: '127.0.0.1' })
    ).rejects.toMatchObject({ status: 401 })
  })
})

describe('refreshService', () => {
  it('401 — sans token', async () => {
    await expect(refreshService(null)).rejects.toMatchObject({ status: 401 })
  })

  it('401 — JWT invalide', async () => {
    jwt.verify.mockImplementation(() => { throw new Error('invalid') })
    await expect(refreshService('bad_token')).rejects.toMatchObject({ status: 401 })
  })

  it('401 — token absent de Redis (session expirée)', async () => {
    jwt.verify.mockReturnValue({ id: 1 })
    redis.get.mockResolvedValue(null)
    await expect(refreshService('some_token')).rejects.toMatchObject({ status: 401 })
  })

  it('401 — hash ne correspond pas (token révoqué)', async () => {
    jwt.verify.mockReturnValue({ id: 1 })
    redis.get.mockResolvedValue('wrong_hash')
    await expect(refreshService('some_token')).rejects.toMatchObject({ status: 401 })
  })

  it('401 — utilisateur supprimé', async () => {
    const token = 'valid_refresh_token'
    const hash = crypto.createHash('sha256').update(token).digest('hex')
    jwt.verify.mockReturnValue({ id: 1 })
    redis.get.mockResolvedValue(hash)
    prisma.user.findUnique.mockResolvedValue(null)

    await expect(refreshService(token)).rejects.toMatchObject({ status: 401 })
  })

  it('retourne un nouvel accessToken si tout est valide', async () => {
    const token = 'valid_refresh_token'
    const hash = crypto.createHash('sha256').update(token).digest('hex')
    jwt.verify.mockReturnValue({ id: 1 })
    redis.get.mockResolvedValue(hash)
    prisma.user.findUnique.mockResolvedValue({ id: 1, username: 'testuser', mail: 'test@test.com', role: 'PLAYER', password: 'hashed' })
    jwt.sign.mockReturnValue('new_access_token')

    const result = await refreshService(token)

    expect(result).toHaveProperty('accessToken', 'new_access_token')
    expect(result.user).not.toHaveProperty('password')
  })
})

describe('logoutService', () => {
  it('ne fait rien si pas de token', async () => {
    await logoutService(null)
    expect(redis.del).not.toHaveBeenCalled()
  })

  it('supprime la session Redis si le token est valide', async () => {
    jwt.verify.mockReturnValue({ id: 1 })
    redis.del.mockResolvedValue(1)

    await logoutService('valid_refresh_token')

    expect(redis.del).toHaveBeenCalledWith('auth:refresh:1')
  })

  it('ne plante pas si le token est invalide', async () => {
    jwt.verify.mockImplementation(() => { throw new Error('invalid') })
    await expect(logoutService('bad_token')).resolves.toBeUndefined()
  })
})
