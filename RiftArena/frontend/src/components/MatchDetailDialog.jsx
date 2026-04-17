import { Dialog } from "@base-ui/react/dialog"
import { X } from "lucide-react"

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

      {/* Bans */}
      <div className="flex flex-col gap-1.5">
        <p className="text-xs text-text-dim uppercase tracking-wide">Bans</p>
        <div className={["flex gap-1.5", isRight ? "flex-row-reverse" : "flex-row"].join(" ")}>
          {data.bans.map((b) => (
            <ChampionIcon key={b.name} {...b} size={36} banned />
          ))}
        </div>
      </div>

      {/* Picks */}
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

export default function MatchDetailDialog({ match, open, onOpenChange }) {
  if (!match) return null

  const t1Won = match.winner === "team1"
  const t2Won = match.winner === "team2"

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[60] data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity duration-150" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[70] w-full max-w-2xl bg-surface border border-border rounded-xl shadow-2xl data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity duration-150 max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <Dialog.Title className="text-base font-bold text-white">
                Détails du match
              </Dialog.Title>
              <Dialog.Close className="text-muted-foreground hover:text-white transition-colors rounded-md p-1 hover:bg-surface-2">
                <X className="size-5" />
              </Dialog.Close>
            </div>

            {/* Score */}
            <div className="flex items-center justify-center gap-6 mb-6 py-4 bg-surface-2 rounded-lg">
              <span className={["text-lg font-bold", t1Won ? "text-gold" : "text-muted-foreground"].join(" ")}>
                {match.team1.name}
              </span>
              <span className="text-2xl font-black text-white tabular-nums">
                {match.team1.score} — {match.team2.score}
              </span>
              <span className={["text-lg font-bold", t2Won ? "text-gold" : "text-muted-foreground"].join(" ")}>
                {match.team2.name}
              </span>
            </div>

            {/* Picks & Bans */}
            <div className="flex gap-4">
              <TeamSection teamName={match.team1.name} data={match.picks_bans.team1} side="left" />

              {/* Séparateur */}
              <div className="w-px bg-border shrink-0" />

              <TeamSection teamName={match.team2.name} data={match.picks_bans.team2} side="right" />
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
