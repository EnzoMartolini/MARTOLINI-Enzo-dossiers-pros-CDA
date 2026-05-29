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
import { registerService, loginService } from '../services/auth.service.js'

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
})
