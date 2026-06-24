function ChampionIcon({ name, img, size = 44, banned = false, label }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        title={name}
        className="relative rounded-md overflow-hidden shrink-0 border border-border"
        style={{ width: size, height: size }}
      >
        <img
          src={img}
          alt={name}
          className="w-full h-full object-cover"
          style={{ filter: banned ? "grayscale(1) brightness(0.35)" : "none" }}
          onError={(e) => { e.target.style.display = "none" }}
        />
      </div>
      {label && <span className="text-[9px] text-text-dim truncate max-w-[48px] text-center">{label}</span>}
    </div>
  )
}

function TeamSection({ teamName, data, side }) {
  const isRight = side === "right"
  const players = data.players ?? []

  return (
    <div className={["flex flex-col gap-4 flex-1", isRight ? "items-end" : "items-start"].join(" ")}>
      <h3 className="text-white font-semibold text-sm">{teamName}</h3>

      {data.bans.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs text-text-dim uppercase tracking-wide">Bans</p>
          <div className={["flex gap-1.5", isRight ? "flex-row-reverse" : "flex-row"].join(" ")}>
            {data.bans.map((b, i) => (
              <ChampionIcon key={i} {...b} size={36} banned />
            ))}
          </div>
        </div>
      )}

      {data.picks.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs text-text-dim uppercase tracking-wide">Picks</p>
          <div className={["flex gap-1.5", isRight ? "flex-row-reverse" : "flex-row"].join(" ")}>
            {data.picks.map((p, i) => (
              <ChampionIcon key={i} {...p} size={44} label={players[i] ?? undefined} />
            ))}
          </div>
        </div>
      )}

      {data.picks.length === 0 && data.bans.length === 0 && (
        <p className="text-xs text-text-dim italic">Aucune donnée de draft</p>
      )}
    </div>
  )
}

export default function MatchDetail({ match }) {
  if (!match) return null

  const t1Won = match.winner === "team1"
  const t2Won = match.winner === "team2"
  const hasDraft = !!(match.picks_bans?.team1 || match.picks_bans?.team2)

  const empty = { picks: [], bans: [], players: [] }

  return (
    <div className="flex flex-col gap-5">
      {/* Score */}
      <div className="flex items-center justify-center gap-6 py-4 bg-surface-2 rounded-lg">
        <span className={["text-base font-bold", t1Won ? "text-gold" : "text-muted-foreground"].join(" ")}>
          {match.team1.name}
        </span>
        <span className="text-2xl font-black text-white tabular-nums">
          {match.team1.score ?? "–"} — {match.team2.score ?? "–"}
        </span>
        <span className={["text-base font-bold", t2Won ? "text-gold" : "text-muted-foreground"].join(" ")}>
          {match.team2.name}
        </span>
      </div>

      {/* Picks & Bans */}
      <div className="flex gap-4">
        <TeamSection
          teamName={match.team1.name}
          data={hasDraft ? (match.picks_bans?.team1 ?? empty) : empty}
          side="left"
        />
        <div className="w-px bg-border shrink-0" />
        <TeamSection
          teamName={match.team2.name}
          data={hasDraft ? (match.picks_bans?.team2 ?? empty) : empty}
          side="right"
        />
      </div>
    </div>
  )
}
