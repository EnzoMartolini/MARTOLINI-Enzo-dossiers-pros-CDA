import { jest } from '@jest/globals'

// ── Mocks ──────────────────────────────────────────────
const mockPrismaUser = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}

jest.unstable_mockModule('../../../prisma/prisma.js', () => ({
  prisma: { user: mockPrismaUser },
}))

jest.unstable_mockModule('bcrypt', () => ({
  default: { hash: jest.fn().mockResolvedValue('hashed_password') },
}))

// ── Import après mocks ────────────────────────────────
let createUserService, findUserService, updateUserService, deleteUserService

const mod = await import('../../services/users.service.js')
createUserService = mod.createUserService
findUserService = mod.findUserService
updateUserService = mod.updateUserService
deleteUserService = mod.deleteUserService

// ── Helpers ────────────────────────────────────────────
const fakeUser = {
  id: 1,
  username: 'testuser',
  mail: 'test@mail.com',
  password: 'hashed_password',
  role: 'PLAYER',
  created_at: new Date(),
}

const { password: _, ...safeUser } = fakeUser

beforeEach(() => jest.clearAllMocks())

// ════════════════════════════════════════════════════════
// createUserService
// ════════════════════════════════════════════════════════
describe('createUserService', () => {
  it('crée un utilisateur et retourne sans le password', async () => {
    mockPrismaUser.findFirst.mockResolvedValue(null)
    mockPrismaUser.create.mockResolvedValue(fakeUser)

    const result = await createUserService({
      username: 'testuser',
      mail: 'test@mail.com',
      password: 'plaintext',
    })

    expect(mockPrismaUser.findFirst).toHaveBeenCalled()
    expect(mockPrismaUser.create).toHaveBeenCalled()
    expect(result).toEqual(safeUser)
    expect(result).not.toHaveProperty('password')
  })

  it('throw si champs manquants', async () => {
    await expect(createUserService({ username: 'test' }))
      .rejects.toThrow('username, password et mail requis')
  })

  it('throw si username ou mail déjà existant', async () => {
    mockPrismaUser.findFirst.mockResolvedValue(fakeUser)

    await expect(
      createUserService({ username: 'testuser', mail: 'test@mail.com', password: 'pass' })
    ).rejects.toThrow('Mail ou pseudo déjà existant')
  })
})

// ════════════════════════════════════════════════════════
// findUserService
// ════════════════════════════════════════════════════════
describe('findUserService', () => {
  it('retourne un utilisateur sans password', async () => {
    mockPrismaUser.findUnique.mockResolvedValue(fakeUser)

    const result = await findUserService({ username: 'testuser' })

    expect(result).toEqual(safeUser)
    expect(result).not.toHaveProperty('password')
  })

  it('throw si username manquant', async () => {
    await expect(findUserService({})).rejects.toThrow('username requis')
  })

  it('throw si utilisateur introuvable', async () => {
    mockPrismaUser.findUnique.mockResolvedValue(null)

    await expect(findUserService({ username: 'ghost' }))
      .rejects.toThrow('Utilisateur introuvable')
  })
})

// ════════════════════════════════════════════════════════
// updateUserService
// ════════════════════════════════════════════════════════
describe('updateUserService', () => {
  it('met à jour le mail', async () => {
    const updated = { ...fakeUser, mail: 'new@mail.com' }
    mockPrismaUser.update.mockResolvedValue(updated)

    const result = await updateUserService({
      userId: 1,
      data: { mail: 'new@mail.com' },
    })

    const { password: _, ...expected } = updated
    expect(result).toEqual(expected)
  })

  it('met à jour le password (hashé)', async () => {
    mockPrismaUser.update.mockResolvedValue(fakeUser)

    await updateUserService({ userId: 1, data: { password: 'newpass' } })

    expect(mockPrismaUser.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { password: 'hashed_password' },
    })
  })

  it('throw si userId manquant', async () => {
    await expect(updateUserService({ data: { mail: 'a@b.com' } }))
      .rejects.toThrow('userId requis')
  })

  it('throw si aucune donnée à modifier', async () => {
    await expect(updateUserService({ userId: 1, data: {} }))
      .rejects.toThrow('Aucune donnée à modifier')
  })
})

// ════════════════════════════════════════════════════════
// deleteUserService
// ════════════════════════════════════════════════════════
describe('deleteUserService', () => {
  it('supprime et retourne le user sans password', async () => {
    mockPrismaUser.delete.mockResolvedValue(fakeUser)

    const result = await deleteUserService({ userId: 1 })

    expect(mockPrismaUser.delete).toHaveBeenCalledWith({ where: { id: 1 } })
    expect(result).toEqual(safeUser)
  })

  it('throw si userId manquant', async () => {
    await expect(deleteUserService({})).rejects.toThrow('userId requis')
  })
})