import { jest } from '@jest/globals'

// ── Mocks ──────────────────────────────────────────────────────────────────────

const mockPrismaUser = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}

const mockRedis = {
  set: jest.fn().mockResolvedValue('OK'),
  get: jest.fn(),
  del: jest.fn().mockResolvedValue(1),
  incr: jest.fn().mockResolvedValue(1),
  expire: jest.fn().mockResolvedValue(1),
}

const mockBcrypt = {
  hash: jest.fn().mockResolvedValue('hashed_password'),
  compare: jest.fn().mockResolvedValue(true),
}

const mockJwt = {
  sign: jest.fn().mockReturnValue('fake_token'),
  verify: jest.fn(),
}

jest.unstable_mockModule('../../../prisma/prisma.js', () => ({
  prisma: { user: mockPrismaUser },
}))

jest.unstable_mockModule('../../lib/redis.js', () => ({
  redis: mockRedis,
}))

jest.unstable_mockModule('bcrypt', () => ({
  default: mockBcrypt,
}))

jest.unstable_mockModule('jsonwebtoken', () => ({
  default: mockJwt,
}))

// ── Import après mocks ─────────────────────────────────────────────────────────

const { registerService, loginService, refreshService, logoutService } =
  await import('../../services/auth.service.js')

// ── Fixtures ───────────────────────────────────────────────────────────────────

const fakeUser = {
  id: 1,
  username: 'kaelthas',
  mail: 'kaelthas@riftarena.gg',
  password: 'hashed_password',
  role: 'PLAYER',
  created_at: new Date('2026-01-01T00:00:00Z'),
}

const { password: _, ...safeUser } = fakeUser

beforeEach(() => jest.clearAllMocks())

// ══════════════════════════════════════════════════════════════════════════════
// registerService
// ══════════════════════════════════════════════════════════════════════════════

describe('registerService', () => {
  it('retourne accessToken, refreshToken et user sans password', async () => {
    mockPrismaUser.findFirst.mockResolvedValue(null)
    mockPrismaUser.create.mockResolvedValue(fakeUser)
    mockJwt.sign.mockReturnValue('fake_access_token')

    const result = await registerService({
      username: 'kaelthas',
      email: 'kaelthas@riftarena.gg',
      password: 'SecurePass1!',
    })

    expect(result).toHaveProperty('accessToken')
    expect(result).toHaveProperty('refreshToken')
    expect(result.user).not.toHaveProperty('password')
    expect(result.user.username).toBe('kaelthas')
    expect(mockPrismaUser.create).toHaveBeenCalled()
    expect(mockRedis.set).toHaveBeenCalled()
  })

  it('throw 409 si le pseudo est déjà pris', async () => {
    mockPrismaUser.findFirst.mockResolvedValue(fakeUser)

    const promise = registerService({
      username: 'kaelthas',
      email: 'autre@riftarena.gg',
      password: 'pass',
    })

    await expect(promise).rejects.toMatchObject({ status: 409, message: 'Ce pseudo est déjà pris' })
  })

  it('throw 409 si l\'email est déjà utilisé', async () => {
    // Simule un conflit sur le mail (username différent)
    const conflictOnMail = { ...fakeUser, username: 'autreuser' }
    mockPrismaUser.findFirst.mockResolvedValue(conflictOnMail)

    const promise = registerService({
      username: 'nouveauuser',
      email: 'kaelthas@riftarena.gg',
      password: 'pass',
    })

    await expect(promise).rejects.toMatchObject({ status: 409, message: 'Cet email est déjà utilisé' })
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// loginService
// ══════════════════════════════════════════════════════════════════════════════

describe('loginService', () => {
  it('retourne accessToken, refreshToken et user sans password', async () => {
    mockRedis.incr.mockResolvedValue(1)
    mockPrismaUser.findUnique.mockResolvedValue(fakeUser)
    mockBcrypt.compare.mockResolvedValue(true)
    mockJwt.sign.mockReturnValue('fake_access_token')

    const result = await loginService({
      email: 'kaelthas@riftarena.gg',
      password: 'SecurePass1!',
      ip: '127.0.0.1',
    })

    expect(result).toHaveProperty('accessToken')
    expect(result).toHaveProperty('refreshToken')
    expect(result.user).not.toHaveProperty('password')
    expect(mockRedis.del).toHaveBeenCalled() // réinitialise le rate limit
  })

  it('throw 401 si utilisateur introuvable', async () => {
    mockRedis.incr.mockResolvedValue(1)
    mockPrismaUser.findUnique.mockResolvedValue(null)

    const promise = loginService({
      email: 'ghost@riftarena.gg',
      password: 'pass',
      ip: '127.0.0.1',
    })

    await expect(promise).rejects.toMatchObject({ status: 401, message: 'Identifiants invalides' })
  })

  it('throw 401 si le password est incorrect', async () => {
    mockRedis.incr.mockResolvedValue(1)
    mockPrismaUser.findUnique.mockResolvedValue(fakeUser)
    mockBcrypt.compare.mockResolvedValue(false)

    const promise = loginService({
      email: 'kaelthas@riftarena.gg',
      password: 'mauvaispass',
      ip: '127.0.0.1',
    })

    await expect(promise).rejects.toMatchObject({ status: 401, message: 'Identifiants invalides' })
  })

  it('throw 429 si plus de 5 tentatives (rate limit)', async () => {
    mockRedis.incr.mockResolvedValue(6)

    const promise = loginService({
      email: 'kaelthas@riftarena.gg',
      password: 'pass',
      ip: '127.0.0.1',
    })

    await expect(promise).rejects.toMatchObject({ status: 429 })
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// refreshService
// ══════════════════════════════════════════════════════════════════════════════

describe('refreshService', () => {
  it('retourne un nouvel accessToken', async () => {
    mockJwt.verify.mockReturnValue({ id: 1 })
    // Le hash sha256 de 'fake_refresh_token' doit correspondre à ce que redis retourne
    // On mock redis.get pour retourner n'importe quelle valeur et on mock hashToken en testant
    // le flux complet : on utilise la vraie crypto mais on fait matcher le stored au hash réel
    const crypto = await import('crypto')
    const fakeRefreshToken = 'fake_refresh_token'
    const hashed = crypto.default.createHash('sha256').update(fakeRefreshToken).digest('hex')
    mockRedis.get.mockResolvedValue(hashed)
    mockPrismaUser.findUnique.mockResolvedValue(fakeUser)
    mockJwt.sign.mockReturnValue('new_access_token')

    const result = await refreshService(fakeRefreshToken)

    expect(result).toHaveProperty('accessToken', 'new_access_token')
    expect(result.user).not.toHaveProperty('password')
  })

  it('throw 401 si token manquant (undefined)', async () => {
    await expect(refreshService(undefined)).rejects.toMatchObject({ status: 401, message: 'Non authentifié' })
  })

  it('throw 401 si jwt.verify lève une erreur (token invalide)', async () => {
    mockJwt.verify.mockImplementation(() => { throw new Error('invalid signature') })

    await expect(refreshService('bad_token')).rejects.toMatchObject({ status: 401, message: 'Token invalide' })
  })

  it('throw 401 si le hash stocké ne correspond pas', async () => {
    mockJwt.verify.mockReturnValue({ id: 1 })
    mockRedis.get.mockResolvedValue('hash_qui_ne_correspond_pas')

    await expect(refreshService('autre_token')).rejects.toMatchObject({ status: 401 })
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// logoutService
// ══════════════════════════════════════════════════════════════════════════════

describe('logoutService', () => {
  it('supprime le refresh token Redis', async () => {
    mockJwt.verify.mockReturnValue({ id: 1 })

    await logoutService('valid_token')

    expect(mockRedis.del).toHaveBeenCalledWith('auth:refresh:1')
  })

  it('ne throw pas si le token est manquant', async () => {
    await expect(logoutService(undefined)).resolves.toBeUndefined()
  })

  it('ne throw pas si le token est invalide (jwt.verify échoue)', async () => {
    mockJwt.verify.mockImplementation(() => { throw new Error('expired') })

    await expect(logoutService('bad_token')).resolves.toBeUndefined()
  })
})
