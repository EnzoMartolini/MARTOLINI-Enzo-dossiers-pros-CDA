import { prisma } from '../../prisma/prisma.js'
import { redis } from '../lib/redis.js'
import { createMatchService } from './match.service.js'
import { closeTournamentService } from './tournament.service.js'

// Clé Redis standardisée pour le bracket d'un tournoi
export const BRACKET_KEY = (id) => `bracket:${id}`

// ── Génération du bracket initial ─────────────────────────────────────────────
// Appelé par startTournamentService après validation
// Mélange les rosters aléatoirement et crée les matchs du round 1
// Chaque createMatchService crée automatiquement la game 1 du match

export const generateBracketService = async ({ tournament }) => {
  const rosterIds = tournament.tournamentregistration.map((r) => r.id_roster)

  // Mélange aléatoire des rosters pour éviter des brackets prévisibles
  const shuffled = [...rosterIds].sort(() => Math.random() - 0.5)

  const round1Matches = []
  for (let i = 0; i + 1 < shuffled.length; i += 2) {
    const match = await createMatchService({
      tournamentId: tournament.id,
      firstRosterId: shuffled[i],
      secondRosterId: shuffled[i + 1],
    })
    round1Matches.push({
      matchId: match.id,
      roster1: shuffled[i],
      roster2: shuffled[i + 1],
      winner: null,
    })
  }

  return {
    tournamentId: tournament.id,
    format: tournament.format,
    seriesFormat: tournament.seriesFormat,
    teams: tournament.tournamentregistration.map((r) => ({
      rosterId: r.id_roster,
      team: r.roster.team,
    })),
    rounds: [{ round: 1, matches: round1Matches }],
  }
}

// ── Avancement du bracket après la fin d'un match ─────────────────────────────
// Appelé par checkAndAdvanceMatchService quand un match est clôturé
// Met à jour le winner du match dans Redis, puis :
//   - Si tous les matchs du round sont terminés et qu'il reste plusieurs gagnants
//     → crée les matchs du round suivant
//   - Si tous les matchs du round sont terminés et qu'il ne reste qu'un gagnant
//     → c'est la finale, le tournoi passe en FINISHED

export const advanceWinnerInBracket = async (tournamentId, completedMatchId, winnerRosterId) => {
  const cachedRaw = await redis.get(BRACKET_KEY(tournamentId))
  if (!cachedRaw) return

  const bracket = JSON.parse(cachedRaw)

  // Parcourt les rounds pour trouver et mettre à jour le match terminé
  for (let r = 0; r < bracket.rounds.length; r++) {
    const idx = bracket.rounds[r].matches.findIndex((m) => m.matchId === completedMatchId)

    if (idx !== -1) {
      // Mise à jour du winner dans le bracket Redis
      bracket.rounds[r].matches[idx].winner = winnerRosterId

      // Vérifie si tous les matchs du round sont terminés
      const allDone = bracket.rounds[r].matches.every((m) => m.winner !== null)

      if (allDone) {
        const winners = bracket.rounds[r].matches.map((m) => m.winner)

        if (winners.length === 1) {
          // Un seul gagnant = finale terminée → délègue la clôture au service dédié
          await closeTournamentService({ tournamentId })
        } else {
          // Plusieurs gagnants → création des matchs du round suivant
          const nextMatches = []
          for (let i = 0; i + 1 < winners.length; i += 2) {
            const match = await createMatchService({
              tournamentId,
              firstRosterId: winners[i],
              secondRosterId: winners[i + 1],
            })
            nextMatches.push({
              matchId: match.id,
              roster1: winners[i],
              roster2: winners[i + 1],
              winner: null,
            })
          }
          bracket.rounds.push({ round: r + 2, matches: nextMatches })
        }
      }

      // Match trouvé et traité, on sort de la boucle
      break
    }
  }

  // Sauvegarde le bracket mis à jour dans Redis
  await redis.set(BRACKET_KEY(tournamentId), JSON.stringify(bracket))
}