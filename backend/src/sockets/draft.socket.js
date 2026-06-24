import { prisma } from '../../prisma/prisma.js'
import { saveDraftService } from '../services/match.service.js'

// Standard BO1 competitive draft order (20 actions — 5 bans + 5 picks per team)
const DRAFT_ORDER = [
  // Phase 1 bans (B R B R B R)
  { side: 'blue', type: 'ban' }, { side: 'red',  type: 'ban' },
  { side: 'blue', type: 'ban' }, { side: 'red',  type: 'ban' },
  { side: 'blue', type: 'ban' }, { side: 'red',  type: 'ban' },
  // Phase 1 picks (B R R B B R)
  { side: 'blue', type: 'pick' },
  { side: 'red',  type: 'pick' }, { side: 'red',  type: 'pick' },
  { side: 'blue', type: 'pick' }, { side: 'blue', type: 'pick' },
  { side: 'red',  type: 'pick' },
  // Phase 2 bans (B R B R)
  { side: 'blue', type: 'ban' }, { side: 'red',  type: 'ban' },
  { side: 'blue', type: 'ban' }, { side: 'red',  type: 'ban' },
  // Phase 2 picks (R B B R)
  { side: 'red',  type: 'pick' },
  { side: 'blue', type: 'pick' }, { side: 'blue', type: 'pick' },
  { side: 'red',  type: 'pick' },
]

// In-memory draft rooms (matchId → state)
const draftRooms = new Map()

function initState(matchId, blueRosterId, redRosterId, blueCaptainId, redCaptainId) {
  return {
    matchId,
    blueRosterId,
    redRosterId,
    blueCaptainId,
    redCaptainId,
    step: 0,
    actions: [],           // [{ step, side, type, championId }]
    status: 'waiting',     // 'waiting' | 'in_progress' | 'completed'
    connectedSides: new Set(),
  }
}

function publicState(state) {
  return {
    matchId:       state.matchId,
    blueRosterId:  state.blueRosterId,
    redRosterId:   state.redRosterId,
    blueCaptainId: state.blueCaptainId,
    redCaptainId:  state.redCaptainId,
    step:          state.step,
    total:         DRAFT_ORDER.length,
    actions:       state.actions,
    status:        state.status,
    currentAction: state.step < DRAFT_ORDER.length ? DRAFT_ORDER[state.step] : null,
    connectedSides: Array.from(state.connectedSides),
  }
}

async function getMatchCaptains(matchId) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    select: {
      first_roster:  true,
      second_roster: true,
      first_roster_rel: {
        select: {
          leagueoflegendroster: {
            select: {
              compositionleagueoflegendroster: {
                where: { is_captain: true },
                select: { profil_player: { select: { id_user: true } } },
              },
            },
          },
        },
      },
      second_roster_rel: {
        select: {
          leagueoflegendroster: {
            select: {
              compositionleagueoflegendroster: {
                where: { is_captain: true },
                select: { profil_player: { select: { id_user: true } } },
              },
            },
          },
        },
      },
    },
  })
  if (!match) return null

  const blueCaptainId = match.first_roster_rel.leagueoflegendroster
    ?.compositionleagueoflegendroster?.[0]?.profil_player?.id_user ?? null
  const redCaptainId  = match.second_roster_rel.leagueoflegendroster
    ?.compositionleagueoflegendroster?.[0]?.profil_player?.id_user ?? null

  return {
    firstRosterId:  match.first_roster,
    secondRosterId: match.second_roster,
    blueCaptainId,
    redCaptainId,
  }
}

export function registerDraftHandlers(io, socket) {
  const userId = socket.user.id

  // ── Join draft room ──────────────────────────────────────────────────────────
  socket.on('draft:join', async ({ matchId }) => {
    try {
      if (!matchId) return socket.emit('draft:error', 'matchId requis')

      const captains = await getMatchCaptains(matchId)
      if (!captains) return socket.emit('draft:error', 'Match introuvable')

      // Determine side (null = spectator)
      let mySide = null
      if (userId === captains.blueCaptainId) mySide = 'blue'
      else if (userId === captains.redCaptainId) mySide = 'red'

      // Init room if needed
      if (!draftRooms.has(matchId)) {
        draftRooms.set(matchId, initState(
          matchId,
          captains.firstRosterId,
          captains.secondRosterId,
          captains.blueCaptainId,
          captains.redCaptainId,
        ))
      }

      const state = draftRooms.get(matchId)
      socket.join(`draft:${matchId}`)
      socket.data.draftMatchId = matchId
      socket.data.draftSide    = mySide

      if (mySide && state.status !== 'completed') {
        state.connectedSides.add(mySide)
        if (state.connectedSides.size === 2 && state.status === 'waiting') {
          state.status = 'in_progress'
        }
      }

      // Tell the joining socket their side
      socket.emit('draft:joined', { side: mySide })
      io.to(`draft:${matchId}`).emit('draft:state', publicState(state))

    } catch (err) {
      socket.emit('draft:error', err.message)
    }
  })

  // ── Pick or ban a champion ───────────────────────────────────────────────────
  socket.on('draft:action', async ({ matchId, championId }) => {
    try {
      const state = draftRooms.get(matchId)
      if (!state)                          return socket.emit('draft:error', 'Room introuvable')
      if (state.status !== 'in_progress')  return socket.emit('draft:error', 'Draft non démarrée ou déjà terminée')
      if (state.step >= DRAFT_ORDER.length) return socket.emit('draft:error', 'Draft déjà terminée')

      const expected = DRAFT_ORDER[state.step]
      if (socket.data.draftSide !== expected.side)
        return socket.emit('draft:error', "Ce n'est pas ton tour")

      if (!championId || typeof championId !== 'string')
        return socket.emit('draft:error', 'championId invalide (string DDragon attendu)')

      const alreadyUsed = state.actions.some(a => a.championId === championId)
      if (alreadyUsed)
        return socket.emit('draft:error', 'Champion déjà utilisé dans cette draft')

      state.actions.push({ step: state.step, side: expected.side, type: expected.type, championId })
      state.step++

      if (state.step >= DRAFT_ORDER.length) {
        state.status = 'completed'

        const by = (side, type) =>
          state.actions.filter(a => a.side === side && a.type === type).map(a => a.championId)

        await saveDraftService({
          matchId,
          bluePicks: by('blue', 'pick'),
          redPicks:  by('red',  'pick'),
          blueBans:  by('blue', 'ban'),
          redBans:   by('red',  'ban'),
        })

        io.to(`draft:${matchId}`).emit('draft:state', publicState(state))
        io.to(`draft:${matchId}`).emit('draft:complete', { matchId })

        // Clean room after 1h
        setTimeout(() => draftRooms.delete(matchId), 60 * 60 * 1000)
      } else {
        io.to(`draft:${matchId}`).emit('draft:state', publicState(state))
      }

    } catch (err) {
      socket.emit('draft:error', err.message)
    }
  })

  // ── Disconnect ───────────────────────────────────────────────────────────────
  socket.on('disconnecting', () => {
    const matchId = socket.data.draftMatchId
    const side    = socket.data.draftSide
    if (!matchId || !side) return

    const state = draftRooms.get(matchId)
    if (!state || state.status === 'completed') return

    state.connectedSides.delete(side)
    if (state.status === 'in_progress' && state.connectedSides.size < 2) {
      state.status = 'waiting'
    }
    io.to(`draft:${matchId}`).emit('draft:state', publicState(state))
  })
}
