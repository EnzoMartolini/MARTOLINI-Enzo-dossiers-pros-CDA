function ChampionIcon({ name, img, size = 44, banned = false }) {
  return (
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
  )
}

function TeamSection({ teamName, data, side }) {
  const isRight = side === "right"
  return (
    <div className={["flex flex-col gap-4 flex-1", isRight ? "items-end" : "items-start"].join(" ")}>
      <h3 className="text-white font-semibold text-sm">{teamName}</h3>

      <div className="flex flex-col gap-1.5">
        <p className="text-xs text-text-dim uppercase tracking-wide">Bans</p>
        <div className={["flex gap-1.5", isRight ? "flex-row-reverse" : "flex-row"].join(" ")}>
          {data.bans.map((b) => (
            <ChampionIcon key={b.name} {...b} size={36} banned />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <p className="text-xs text-text-dim uppercase tracking-wide">Picks</p>
        <div className={["flex gap-1.5", isRight ? "flex-row-reverse" : "flex-row"].join(" ")}>
          {data.picks.map((p) => (
            <ChampionIcon key={p.name} {...p} size={44} />
          ))}
        </div>
      </div>
    </div>
  )
}

export default function MatchDetail({ match }) {
  if (!match) return null

  const t1Won = match.winner === "team1"
  const t2Won = match.winner === "team2"

  return (
    <div className="flex flex-col gap-5">
      {/* Score */}
      <div className="flex items-center justify-center gap-6 py-4 bg-surface-2 rounded-lg">
        <span className={["text-base font-bold", t1Won ? "text-gold" : "text-muted-foreground"].join(" ")}>
          {match.team1.name}
        </span>
        <span className="text-2xl font-black text-white tabular-nums">
          {match.team1.score} — {match.team2.score}
        </span>
        <span className={["text-base font-bold", t2Won ? "text-gold" : "text-muted-foreground"].join(" ")}>
          {match.team2.name}
        </span>
      </div>

      {/* Picks & Bans */}
      <div className="flex gap-4">
        <TeamSection teamName={match.team1.name} data={match.picks_bans.team1} side="left" />
        <div className="w-px bg-border shrink-0" />
        <TeamSection teamName={match.team2.name} data={match.picks_bans.team2} side="right" />
      </div>
    </div>
  )
}
