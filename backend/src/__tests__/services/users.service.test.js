import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../../prisma/prisma.js', () => ({
  prisma: {
    user: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}))

vi.mock('bcrypt', () => ({
  default: { hash: vi.fn().mockResolvedValue('hashed_password') },
}))

import { prisma } from '../../../prisma/prisma.js'
import {
  createUserService,
  getUserByIdService,
  updateUserService,
  deleteUserService,
} from '../../services/users.service.js'

const fakeUser = {
  id: 1,
  username: 'testuser',
  mail: 'test@mail.com',
  password: 'hashed_password',
  role: 'PLAYER',
  created_at: new Date(),
}

beforeEach(() => vi.clearAllMocks())

describe('createUserService', () => {
  it('crée un utilisateur et retourne sans le password', async () => {
    prisma.user.findFirst.mockResolvedValue(null)
    prisma.user.create.mockResolvedValue(fakeUser)

    const result = await createUserService({ username: 'testuser', mail: 'test@mail.com', password: 'plaintext' })

    expect(prisma.user.findFirst).toHaveBeenCalled()
    expect(prisma.user.create).toHaveBeenCalled()
    expect(result).not.toHaveProperty('password')
  })

  it('throw si champs manquants', async () => {
    await expect(createUserService({ username: 'test' })).rejects.toThrow()
  })

  it('throw si username ou mail déjà existant', async () => {
    prisma.user.findFirst.mockResolvedValue(fakeUser)

    await expect(
      createUserService({ username: 'testuser', mail: 'test@mail.com', password: 'pass' })
    ).rejects.toThrow()
  })
})

describe('getUserByIdService', () => {
  it('retourne un utilisateur sans password', async () => {
    prisma.user.findUnique.mockResolvedValue(fakeUser)

    const result = await getUserByIdService({ id: 1 })

    expect(result).not.toHaveProperty('password')
  })

  it('throw si utilisateur introuvable', async () => {
    prisma.user.findUnique.mockResolvedValue(null)

    await expect(getUserByIdService({ id: 99 })).rejects.toThrow()
  })
})

describe('updateUserService', () => {
  it('met à jour le mail', async () => {
    const updated = { ...fakeUser, mail: 'new@mail.com' }
    prisma.user.update.mockResolvedValue(updated)

    const result = await updateUserService({ id: 1, data: { mail: 'new@mail.com' } })

    expect(result).not.toHaveProperty('password')
  })
})

describe('deleteUserService', () => {
  it('supprime et retourne le user sans password', async () => {
    prisma.user.delete.mockResolvedValue(fakeUser)

    const result = await deleteUserService({ id: 1 })

    expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: 1 } })
    expect(result).not.toHaveProperty('password')
  })
})