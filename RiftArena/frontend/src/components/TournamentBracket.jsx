
// ── Layout constants ──────────────────────────────────────────────────────────
const MW = 176        // match card width (px)
const MH = 64         // match card height (px)
const BASE_SLOT = 80  // slot height for R1 (MH + 16px gap)
const CG = 36         // horizontal connector gap between columns

// ── Position helpers ──────────────────────────────────────────────────────────
function matchTop(round, index) {
  const slotH = BASE_SLOT * Math.pow(2, round)
  return index * slotH + (slotH - MH) / 2
}

function matchCenterY(round, index) {
  return matchTop(round, index) + MH / 2
}

// ── SVG connector paths (dynamic) ────────────────────────────────────────────
function buildConnectorPaths(numRounds, numR1Matches) {
  let path = ""
  for (let r = 0; r < numRounds - 1; r++) {
    const numMatches = numR1Matches / Math.pow(2, r)
    const rightX  = r * (MW + CG) + MW
    const barX    = rightX + CG / 2
    const nextX   = (r + 1) * (MW + CG)

    for (let i = 0; i < numMatches; i += 2) {
      const cy1    = matchCenterY(r, i)
      const cy2    = matchCenterY(r, i + 1)
      const exitCY = matchCenterY(r + 1, i / 2)

      path += `M ${barX} ${cy1} V ${cy2} `
      path += `M ${rightX} ${cy1} H ${barX} `
      path += `M ${rightX} ${cy2} H ${barX} `
      path += `M ${barX} ${exitCY} H ${nextX} `
    }
  }
  return path
}

// ── MatchCard ─────────────────────────────────────────────────────────────────
function MatchCard({ match, round, index, onSelect, isOrganizer, onLaunch }) {
  const t1Won   = match.winner === "team1"
  const t2Won   = match.winner === "team2"
  const top     = matchTop(round, index)
  const isPending   = match.pending          // TBD — tours futurs
  const isScheduled = !match.completed && !match.started && !isPending
  const isOngoing   = match.started && !match.completed

  return (
    <div
      style={{ position: "absolute", top, left: 0, width: MW }}
      className="flex flex-col"
    >
      {/* Carte du match */}
      <div
        style={{ height: MH }}
        onClick={() => !isPending && onSelect(match)}
        className={[
          "flex flex-col rounded-lg overflow-hidden border transition-colors select-none",
          isPending
            ? "border-border opacity-40 cursor-default"
            : "cursor-pointer hover:border-gold/60 border-border",
          isOngoing ? "border-hextech/50" : "",
        ].join(" ")}
      >
        {/* Team 1 */}
        <div className={[
          "flex items-center justify-between px-2.5 flex-1",
          t1Won ? "bg-gold/15 text-gold font-semibold" : "bg-surface-2 text-foreground",
        ].join(" ")}>
          <span className="truncate text-xs">{match.team1.name}</span>
          <span className="font-bold ml-2 shrink-0 text-xs">
            {match.completed ? match.team1.score : "—"}
          </span>
        </div>

        <div className="h-px bg-border shrink-0" />

        {/* Team 2 */}
        <div className={[
          "flex items-center justify-between px-2.5 flex-1",
          t2Won ? "bg-gold/15 text-gold font-semibold" : "bg-surface-2 text-foreground",
        ].join(" ")}>
          <span className="truncate text-xs">{match.team2.name}</span>
          <span className="font-bold ml-2 shrink-0 text-xs">
            {match.completed ? match.team2.score : "—"}
          </span>
        </div>
      </div>

      {/* Badge statut / bouton organisateur */}
      <div className="mt-1 flex justify-center" style={{ width: MW }}>
        {isOngoing && (
          <span className="text-[10px] text-hextech font-semibold tracking-wide animate-pulse">
            ● En cours
          </span>
        )}
        {isScheduled && isOrganizer && (
          <button
            onClick={(e) => { e.stopPropagation(); onLaunch(match.id) }}
            className="flex items-center gap-1 text-[10px] text-gold font-semibold px-2 py-0.5 rounded border border-gold/30 bg-gold/10 hover:bg-gold/20 transition-colors"
          >
            ▶ Lancer ce match
          </button>
        )}
        {isScheduled && !isOrganizer && (
          <span className="text-[10px] text-text-dim">Programmé</span>
        )}
      </div>
    </div>
  )
}

// ── TournamentBracket ─────────────────────────────────────────────────────────
export default function TournamentBracket({ bracket, onMatchSelect, isOrganizer = false, onMatchLaunch }) {

  if (!bracket || !bracket.rounds?.length) {
    return (
      <p className="text-muted-foreground text-sm text-center py-8">
        Bracket non disponible.
      </p>
    )
  }

  const { rounds } = bracket
  const numRounds    = rounds.length
  const numR1Matches = rounds[0].matches.length

  // Extra height sous chaque carte pour les badges/boutons
  const CARD_EXTRA = 24
  const svgW          = numRounds * MW + (numRounds - 1) * CG
  const containerH    = BASE_SLOT * numR1Matches + CARD_EXTRA
  const connectorPath = buildConnectorPaths(numRounds, numR1Matches)

  return (
    <>
      <div className="overflow-x-auto pb-2">
        {/* Round labels */}
        <div className="flex mb-3" style={{ width: svgW }}>
          {rounds.map((r, i) => (
            <div
              key={r.id}
              className="text-xs font-medium text-text-dim uppercase tracking-wide text-center shrink-0"
              style={{ width: MW, marginLeft: i > 0 ? CG : 0 }}
            >
              {r.name}
            </div>
          ))}
        </div>

        {/* Bracket */}
        <div className="relative" style={{ width: svgW, height: containerH }}>
          {/* SVG connector lines */}
          <svg
            className="absolute inset-0 pointer-events-none"
            width={svgW}
            height={containerH}
            overflow="visible"
          >
            <path
              d={connectorPath}
              fill="none"
              stroke="rgba(200,164,91,0.35)"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          </svg>

          {/* Match cards */}
          {rounds.map((round, rIdx) => (
            <div
              key={round.id}
              style={{
                position: "absolute",
                left: rIdx * (MW + CG),
                top: 0,
                width: MW,
                height: containerH,
              }}
            >
              {round.matches.map((match, mIdx) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  round={rIdx}
                  index={mIdx}
                  onSelect={onMatchSelect}
                  isOrganizer={isOrganizer}
                  onLaunch={onMatchLaunch}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-text-dim mt-3 text-center">
        {isOrganizer
          ? "Lance les matchs un par un • Cliquez sur un match terminé pour voir les picks & bans"
          : "Cliquez sur un match pour voir les picks & bans"}
      </p>
    </>
  )
}
