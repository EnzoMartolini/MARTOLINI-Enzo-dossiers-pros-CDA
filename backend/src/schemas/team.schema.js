import { z } from 'zod'

export const createTeamSchema = z.object({
  name: z
    .string()
    .min(3, 'Le nom doit faire au moins 3 caractères')
    .max(50, 'Le nom ne peut pas dépasser 50 caractères'),
  tag: z
    .string()
    .min(2, 'Le tag doit faire au moins 2 caractères')
    .max(5, 'Le tag ne peut pas dépasser 5 caractères')
    .regex(/^[A-Za-z0-9]+$/, 'Le tag ne peut contenir que des lettres et chiffres'),
})

export const invitePlayerSchema = z.object({
  username: z.string().min(1, 'username requis'),
})

export const handleRequestSchema = z.object({
  status: z.enum(['ACCEPTED', 'REFUSED'], { message: 'status doit être ACCEPTED ou REFUSED' }),
})

export const transferOwnerSchema = z.object({
  newCaptain: z.string().min(1, 'newCaptain requis'),
})