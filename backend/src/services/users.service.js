import { prisma } from "../../prisma/prisma.js";
import bcrypt from 'bcrypt'

export const createUserService = async ({ username, mail, password }) => {
  if (!username || !mail || !password) throw Object.assign(new Error('username, password et mail requis'), { status: 400 })

  const existing = await prisma.user.findFirst({ where: { OR: [{ username }, { mail }] } })
  if (existing) throw Object.assign(new Error('Mail ou pseudo déjà existant'), { status: 409 })

  const hashedPassword = await bcrypt.hash(password, 10)

  const user = await prisma.user.create({
    data: { username, mail, password: hashedPassword },
  });

  const {password: _, ...safeUser} = user

  return safeUser;
};

export const getUserByIdService = async ({ id }) => {
  if (!id) throw Object.assign(new Error('id requis'), { status: 400 })

  const user = await prisma.user.findUnique({ where: { id } })
  if (!user) throw Object.assign(new Error('Utilisateur introuvable'), { status: 404 })
  
  const {password: _, ...safeUser} = user

  return safeUser;
}

export const updateUserService = async ({ id, data, userId, userRole }) => {
  if (!id) throw Object.assign(new Error('userId requis'), { status: 400 })

  if (userRole !== 'ADMIN' && id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

  if (!data?.mail && !data?.password) {
    throw Object.assign(new Error('Aucune donnée à modifier'), { status: 400 })
  }

  const hashedPassword = data?.password
    ? await bcrypt.hash(data.password, 10)
  : undefined;

  const user = await prisma.user.update({
    where: {id: id},
    data: {
      ...(data?.mail && { mail: data.mail}),
      ...(hashedPassword && { password: hashedPassword }),
    },
  });

  const {password: _, ...safeUser} = user

  return safeUser;

};

export const deleteUserService = async ({ id, userId, userRole }) => {
  if (!id) throw Object.assign(new Error('userId requis'), { status: 400 })

  if (userRole !== 'ADMIN' && id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

    const user = await prisma.user.delete({
      where: { id: id}
    })

    const {password: _, ...safeUser} = user

    return safeUser
}

export const getUsersService = async ({ search, page = 1, limit = 20 }) => {

  const where = {}
  if (search?.username)  where.username = { contains: search.username, mode: 'insensitive' };
  if (search?.mail)  where.mail = { contains: search.mail, mode: 'insensitive' };
  if (search?.role)  where.role = search.role.toUpperCase()

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      select: { id: true, username: true, mail: true, role: true, created_at: true },
    }),
    prisma.user.count({ where }),
  ])

  return { users, total }

}