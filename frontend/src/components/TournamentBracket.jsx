import { matchTop, buildConnectorPaths, MW, MH, BASE_SLOT, CG } from "@/utils/bracket"

const LAUNCH_H = 26

// ── MatchCard ─────────────────────────────────────────────────────────────────
function MatchCard({ match, round, index, onSelect, isOrganizer, onLaunch, userTeamId }) {
  const t1Won       = match.winner === "team1"
  const t2Won       = match.winner === "team2"
  const top         = matchTop(round, index)
  const isPending   = match.pending
  const isScheduled = !match.completed && !match.started && !isPending
  const isOngoing   = match.started && !match.completed
  const showLaunch  = isScheduled && isOrganizer
  const showJoin    = !isPending && !match.completed && !isOrganizer && !!userTeamId &&
                      (match.team1?.id === userTeamId || match.team2?.id === userTeamId)

  return (
    <div
      style={{ position: "absolute", top, left: 0, width: MW }}
      className="flex flex-col"
    >
      {/* Carte */}
      <div
        style={{ height: MH }}
        onClick={() => !isPending && onSelect(match)}
        className={[
          "flex flex-col overflow-hidden border transition-colors select-none",
          (showLaunch || showJoin) ? "rounded-t-lg" : "rounded-lg",
          isPending   ? "border-border opacity-40 cursor-default"
            : isOngoing ? "border-hextech/60 cursor-pointer hover:border-hextech"
            : "border-border cursor-pointer hover:border-gold/60",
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

      {/* Bouton "Lancer ce match" — intégré sous la carte */}
      {showLaunch && (
        <button
          style={{ height: LAUNCH_H }}
          onClick={(e) => { e.stopPropagation(); onLaunch(match) }}
          className="w-full flex items-center justify-center gap-1.5 rounded-b-lg border border-t-0 border-gold/40 bg-gold/10 hover:bg-gold/25 text-gold text-[11px] font-semibold transition-colors"
        >
          <span>▶</span> Lancer ce match
        </button>
      )}

      {/* Bouton "Rejoindre la draft" — capitaine de l'une des deux équipes */}
      {showJoin && (
        <button
          style={{ height: LAUNCH_H }}
          onClick={(e) => { e.stopPropagation(); onLaunch(match) }}
          className="w-full flex items-center justify-center gap-1.5 rounded-b-lg border border-t-0 border-hextech/40 bg-hextech/10 hover:bg-hextech/25 text-hextech text-[11px] font-semibold transition-colors"
        >
          <span>⚔</span> Rejoindre la draft
        </button>
      )}

      {/* Badge "En cours" */}
      {isOngoing && !showJoin && (
        <div className="flex justify-center mt-1">
          <span className="text-[10px] text-hextech font-semibold tracking-wide animate-pulse">
            ● En cours
          </span>
        </div>
      )}
    </div>
  )
}

// ── TournamentBracket ─────────────────────────────────────────────────────────
export default function TournamentBracket({ bracket, onMatchSelect, isOrganizer = false, onMatchLaunch, userTeamId }) {

  if (!bracket || !bracket.rounds?.length) {
    return (
      <p className="text-muted-foreground text-sm text-center py-8">
        Bracket non disponible.
      </p>
    )
  }

  const { rounds }    = bracket
  const numRounds     = rounds.length
  const numR1Matches  = rounds[0].matches.length
  const svgW          = numRounds * MW + (numRounds - 1) * CG
  const containerH    = BASE_SLOT * numR1Matches
  const connectorPath = buildConnectorPaths(numRounds, numR1Matches)

  const roundLabel = (r) => {
    const n = r.matches.length
    if (n === 1) return "Finale"
    if (n === 2) return "Demi-finales"
    if (n === 4) return "Quarts de finale"
    if (n === 8) return "Huitièmes"
    return `Round ${r.round}`
  }

  return (
    <>
      <div className="overflow-x-auto pb-2">
        {/* Labels des rounds */}
        <div className="flex mb-3" style={{ width: svgW }}>
          {rounds.map((r, i) => (
            <div
              key={r.round ?? i}
              className="text-xs font-medium text-text-dim uppercase tracking-wide text-center shrink-0"
              style={{ width: MW, marginLeft: i > 0 ? CG : 0 }}
            >
              {roundLabel(r)}
            </div>
          ))}
        </div>

        {/* Bracket */}
        <div className="relative" style={{ width: svgW, height: containerH }}>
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

          {rounds.map((round, rIdx) => (
            <div
              key={round.round ?? rIdx}
              style={{ position: "absolute", left: rIdx * (MW + CG), top: 0, width: MW, height: containerH }}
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
                  userTeamId={userTeamId}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-text-dim mt-3 text-center">
        {isOrganizer
          ? "Lance les matchs un par un • Clique sur un match terminé pour voir les picks & bans"
          : "Clique sur un match pour voir les picks & bans"}
      </p>
    </>
  )
}
