import { prisma } from "../../prisma/prisma.js";
import bcrypt from 'bcrypt'

export const createUserService = async ({ username, mail, password }) => {
  if (!username || !mail || !password) throw new Error('username, password et mail requis');

  const existing = await prisma.user.findFirst({
  where: {
    OR: [{ username }, { mail }]
  }
});

if (existing) throw new Error("Mail ou pseudo déjà existant");

  const hashedPassword = await bcrypt.hash(password, 10)

  const user = await prisma.user.create({
    data: { username, mail, password: hashedPassword },
  });

  const {password: _, ...safeUser} = user

  return safeUser;
};

export const findUserService = async ({ username }) => {
  if(!username) throw new Error ('username requis');

  const user = await prisma.user.findUnique({
    where: { username }
  })
  
  if (!user) {
    throw new Error('Utilisateur introuvable');
  }
  
  const {password: _, ...safeUser} = user

  return safeUser;
}

export const updateUserService = async ({ userId, data}) => {

  if (!userId) throw new Error("userId requis");

  if (!data?.mail && !data?.password) {
    throw new Error("Aucune donnée à modifier");
  }

  const hashedPassword = data?.password
    ? await bcrypt.hash(data.password, 10)
  : undefined;

  const user = await prisma.user.update({
    where: {id: userId},
    data: {
      ...(data?.mail && { mail: data.mail}),
      ...(hashedPassword && { password: hashedPassword }),
    },
  });

  const {password: _, ...safeUser} = user

  return safeUser;

};

export const deleteUserService = async ({userId}) => {
  
  if (!userId) throw new Error("userId requis")

    const user = await prisma.user.delete({
      where: { id: userId}
    })

    const {password: _, ...safeUser} = user

    return safeUser
}

export const listUserService = async ({ search, page = 1, limit = 20 }) => {

  const where = {}
  if (search?.username)  where.username = { contains: search.username, mode: 'insensitive' };
  if (search?.mail)  where.mail = { contains: search.mail, mode: 'insensitive' };
  if (search?.role)  where.role = search.role.toUpperCase()

  const user = await prisma.user.findMany({
    where,
    skip: (page -1)*limit,
    take:limit,
    select: {
      id: true,
      username: true,
      mail: true,
      role: true,
      created_at: true,
    }
  })


  return user

}

const user = await listUserService({})
console.log(user)