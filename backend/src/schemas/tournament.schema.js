import { z } from 'zod'

export const createTournamentSchema = z.object({
  format: z.enum(['SINGLE_ELIMINATION', 'DOUBLE_ELIMINATION'], { message: 'format invalide' }),
  seriesFormat: z.enum(['BO1', 'BO3', 'BO5'], { message: 'seriesFormat invalide' }),
  maxTeams: z.number().int().refine((v) => [4, 8, 16, 32].includes(v), {
    message: 'maxTeams doit être 4, 8, 16 ou 32',
  }).optional(),
  startDate: z.string().datetime({ message: 'startDate doit être une date ISO valide' }),
  endTime: z.string().datetime({ message: 'endTime doit être une date ISO valide' }),
  cashprize: z.number().nonnegative().optional(),
  participationPrice: z.number().nonnegative().optional(),
})

export const registerRosterSchema = z.object({
  rosterId: z.number().int().positive('rosterId invalide'),
})