import { jest } from '@jest/globals'

const mockPrismaUser = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  findMany: jest.fn(),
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

const {
  createUserService,
  getUserByIdService,
  updateUserService,
  deleteUserService,
} = await import('../../services/users.service.js')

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

    const result = await createUserService({ username: 'testuser', mail: 'test@mail.com', password: 'plaintext' })

    expect(result).toEqual(safeUser)
    expect(result).not.toHaveProperty('password')
  })

  it('throw 400 si champs manquants', async () => {
    await expect(createUserService({ username: 'test' })).rejects.toMatchObject({ status: 400 })
  })

  it('throw 409 si username ou mail déjà existant', async () => {
    mockPrismaUser.findFirst.mockResolvedValue(fakeUser)

    await expect(
      createUserService({ username: 'testuser', mail: 'test@mail.com', password: 'pass' })
    ).rejects.toMatchObject({ status: 409 })
  })
})

// ════════════════════════════════════════════════════════
// getUserByIdService
// ════════════════════════════════════════════════════════
describe('getUserByIdService', () => {
  it('retourne un utilisateur sans password', async () => {
    mockPrismaUser.findUnique.mockResolvedValue(fakeUser)

    const result = await getUserByIdService({ id: 1 })

    expect(result).toEqual(safeUser)
    expect(result).not.toHaveProperty('password')
  })

  it('throw 400 si id manquant', async () => {
    await expect(getUserByIdService({ id: 0 })).rejects.toMatchObject({ status: 400 })
  })

  it('throw 404 si utilisateur introuvable', async () => {
    mockPrismaUser.findUnique.mockResolvedValue(null)

    await expect(getUserByIdService({ id: 999 })).rejects.toMatchObject({ status: 404 })
  })
})

// ════════════════════════════════════════════════════════
// updateUserService
// ════════════════════════════════════════════════════════
describe('updateUserService', () => {
  it('met à jour le mail (owner)', async () => {
    const updated = { ...fakeUser, mail: 'new@mail.com' }
    mockPrismaUser.update.mockResolvedValue(updated)

    const result = await updateUserService({ id: 1, data: { mail: 'new@mail.com' }, userId: 1, userRole: 'PLAYER' })

    expect(result.mail).toBe('new@mail.com')
    expect(result).not.toHaveProperty('password')
  })

  it('throw 403 si pas le bon utilisateur', async () => {
    await expect(
      updateUserService({ id: 1, data: { mail: 'x@x.com' }, userId: 2, userRole: 'PLAYER' })
    ).rejects.toMatchObject({ status: 403 })
  })

  it('admin peut modifier n\'importe quel utilisateur', async () => {
    mockPrismaUser.update.mockResolvedValue(fakeUser)

    await expect(
      updateUserService({ id: 1, data: { mail: 'x@x.com' }, userId: 99, userRole: 'ADMIN' })
    ).resolves.not.toThrow()
  })

  it('throw 400 si aucune donnée à modifier', async () => {
    await expect(
      updateUserService({ id: 1, data: {}, userId: 1, userRole: 'PLAYER' })
    ).rejects.toMatchObject({ status: 400 })
  })
})

// ════════════════════════════════════════════════════════
// deleteUserService
// ════════════════════════════════════════════════════════
describe('deleteUserService', () => {
  it('supprime et retourne le user sans password', async () => {
    mockPrismaUser.delete.mockResolvedValue(fakeUser)

    const result = await deleteUserService({ id: 1, userId: 1, userRole: 'PLAYER' })

    expect(result).toEqual(safeUser)
  })

  it('throw 403 si pas le bon utilisateur', async () => {
    await expect(
      deleteUserService({ id: 1, userId: 2, userRole: 'PLAYER' })
    ).rejects.toMatchObject({ status: 403 })
  })
})
