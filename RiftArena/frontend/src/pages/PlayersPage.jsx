import { useState, useMemo } from "react"
import { Search, X, TrendingUp, Swords, Trophy, ChevronUp, ChevronDown } from "lucide-react"
import Navbar from "@/components/Navbar"
import { Input } from "@/components/ui/input"
import RoleIcon from "@/components/ui/RoleIcon"
import { MOCK_PLAYERS, RANKS, RANK_COLORS } from "@/data/mockPlayers"

const ROLES = ["Top", "Jungle", "Mid", "ADC", "Support"]

const ROLE_COLORS = {
  Top:     "text-warning  bg-warning/10  border-warning/30",
  Jungle:  "text-success  bg-success/10  border-success/30",
  Mid:     "text-hextech  bg-hextech/10  border-hextech/30",
  ADC:     "text-danger   bg-danger/10   border-danger/30",
  Support: "text-gold     bg-gold/10     border-gold/30",
}

function winRate(wins, losses) {
  const total = wins + losses
  return total === 0 ? 0 : Math.round((wins / total) * 100)
}

function rankLabel(player) {
  if (!player.division) return `${player.rank} ${player.lp} LP`
  return `${player.rank} ${player.division} — ${player.lp} LP`
}

// ── Champion image (DDragon) ──────────────────────────────────────────────────
function ChampionIcon({ name, className = "w-10 h-10" }) {
  const normalized = name.replace(/\s/g, "").replace(/'/g, "")
  return (
    <img
      src={`https://ddragon.leagueoflegends.com/cdn/14.24.1/img/champion/${normalized}.png`}
      alt={name}
      className={`${className} rounded-full object-cover border border-border`}
      onError={(e) => { e.target.src = "https://ddragon.leagueoflegends.com/cdn/14.24.1/img/profileicon/29.png" }}
    />
  )
}

// ── Player Detail Dialog ──────────────────────────────────────────────────────
function PlayerDetailDialog({ player, onClose }) {
  if (!player) return null
  const rankColor = RANK_COLORS[player.rank] ?? {}
  const wr = winRate(player.wins, player.losses)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.7)" }}
      onClick={onClose}
    >
      <div
        className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-border">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-surface-2 border border-border flex items-center justify-center text-2xl font-black text-gold">
              {player.username[0].toUpperCase()}
            </div>
            <div>
              <h2 className="text-white font-bold text-xl">{player.username}</h2>
              <p className="text-text-dim text-sm">{player.riotName}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${rankColor.text} ${rankColor.bg} ${rankColor.border}`}>
                  {rankLabel(player)}
                </span>
                <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded border ${ROLE_COLORS[player.role]} border-current/30`}>
                  <RoleIcon role={player.role} className="w-3 h-3" />
                  {player.role}
                </span>
              </div>
            </div>
          </div>
          <button onClick={onClose} aria-label="Fermer" className="text-text-dim hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none rounded">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-6">
          {/* SoloQ Stats */}
          <div>
            <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
              <TrendingUp className="size-4 text-gold" />
              Stats SoloQ
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-surface-2 rounded-xl p-4 text-center">
                <p className="text-2xl font-black text-white">{wr}%</p>
                <p className="text-xs text-text-dim mt-1">Win rate</p>
              </div>
              <div className="bg-surface-2 rounded-xl p-4 text-center">
                <p className="text-2xl font-black text-success">{player.wins}</p>
                <p className="text-xs text-text-dim mt-1">Victoires</p>
              </div>
              <div className="bg-surface-2 rounded-xl p-4 text-center">
                <p className="text-2xl font-black text-danger">{player.losses}</p>
                <p className="text-xs text-text-dim mt-1">Défaites</p>
              </div>
            </div>
            {/* Win rate bar */}
            <div className="mt-3 h-2 rounded-full bg-surface-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-success transition-all"
                style={{ width: `${wr}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-text-dim mt-1">
              <span>{player.wins}V</span>
              <span>{player.losses}D</span>
            </div>
          </div>

          {/* Top Champions */}
          <div>
            <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
              <Swords className="size-4 text-gold" />
              Champions maîtrisés
            </h3>
            <div className="flex flex-col gap-2">
              {player.topChampions.map((champ) => (
                <div key={champ.name} className="flex items-center gap-3 bg-surface-2 rounded-xl p-3">
                  <ChampionIcon name={champ.name} className="w-10 h-10" />
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-semibold">{champ.name}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <div className="h-1.5 rounded-full bg-border flex-1 overflow-hidden">
                        <div className="h-full rounded-full bg-gold" style={{ width: `${champ.winRate}%` }} />
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-text-dim">{champ.games} games</p>
                    <p className="text-xs font-semibold text-gold">{champ.winRate}% WR</p>
                    <p className="text-xs text-text-dim">KDA {champ.kda}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Games */}
          <div>
            <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
              <Trophy className="size-4 text-gold" />
              Parties récentes
            </h3>
            <div className="flex flex-col gap-1.5">
              {player.recentGames.map((game, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-3 rounded-lg p-2.5 border-l-4 ${
                    game.win
                      ? "bg-success/5 border-success"
                      : "bg-danger/5 border-danger"
                  }`}
                >
                  <span className={`text-xs font-bold w-6 text-center ${game.win ? "text-success" : "text-danger"}`}>
                    {game.win ? "V" : "D"}
                  </span>
                  <ChampionIcon name={game.champion} className="w-7 h-7" />
                  <span className="text-white text-sm font-medium flex-1">{game.champion}</span>
                  <span className="text-text-dim text-xs font-mono">{game.kda}</span>
                  <span className="text-text-dim text-xs">{game.date}</span>
                </div>
              ))}
            </div>
          </div>

          {/* TODO: Riot API */}
          <p className="text-xs text-text-dim text-center italic">
            {/* TODO: remplacer par les vraies données Riot API (GET /lol/summoner/v4 + /lol/league/v4) */}
            Les stats affichées sont des données de démonstration.
          </p>
        </div>
      </div>
    </div>
  )
}

// ── Player Card ───────────────────────────────────────────────────────────────
function PlayerCard({ player, onClick }) {
  const rankColor = RANK_COLORS[player.rank] ?? {}
  const wr = winRate(player.wins, player.losses)

  function handleKeyDown(e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(player) }
  }

  return (
    <article
      onClick={() => onClick(player)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Voir le profil de ${player.username}, ${player.role}, ${player.rank}${player.division ? " " + player.division : ""}`}
      className="bg-card border border-border rounded-xl p-4 flex flex-col gap-3 hover:border-gold/40 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-surface-2 border border-border flex items-center justify-center text-lg font-black text-gold shrink-0">
          {player.username[0].toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="text-white font-bold text-sm truncate">{player.username}</p>
          <p className="text-text-dim text-xs truncate">{player.riotName}</p>
        </div>
      </div>

      {/* Role + Rank */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded border ${ROLE_COLORS[player.role]}`}>
          <RoleIcon role={player.role} className="w-3 h-3" />
          {player.role}
        </span>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${rankColor.text} ${rankColor.bg} ${rankColor.border}`}>
          {player.rank}{player.division ? ` ${player.division}` : ""}
        </span>
      </div>

      {/* Stats row */}
      <div className="flex items-center justify-between text-xs text-text-dim">
        <span>{player.lp} LP</span>
        <span className={wr >= 55 ? "text-success font-semibold" : wr <= 45 ? "text-danger" : "text-white"}>
          {wr}% WR
        </span>
        <span>{player.wins + player.losses} parties</span>
      </div>

      {/* Win rate bar */}
      <div className="h-1 rounded-full bg-surface-2 overflow-hidden">
        <div className="h-full rounded-full bg-success" style={{ width: `${wr}%` }} />
      </div>

      {/* Top champions */}
      <div className="flex gap-1.5">
        {player.topChampions.slice(0, 3).map((champ) => (
          <ChampionIcon key={champ.name} name={champ.name} className="w-7 h-7" />
        ))}
      </div>

      {player.isLookingForTeam && (
        <span className="text-xs text-hextech bg-hextech/10 border border-hextech/30 px-2 py-0.5 rounded w-fit">
          Cherche équipe
        </span>
      )}
    </article>
  )
}

// ── PlayersPage ───────────────────────────────────────────────────────────────
export default function PlayersPage() {
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState(null)
  const [rankFilter, setRankFilter] = useState(null)
  const [lookingForTeam, setLookingForTeam] = useState(false)
  const [selectedPlayer, setSelectedPlayer] = useState(null)
  const [rankOpen, setRankOpen] = useState(false)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return MOCK_PLAYERS.filter((p) => {
      if (q && !p.username.toLowerCase().includes(q) && !p.riotName.toLowerCase().includes(q)) return false
      if (roleFilter && p.role !== roleFilter) return false
      if (rankFilter && p.rank !== rankFilter) return false
      if (lookingForTeam && !p.isLookingForTeam) return false
      return true
    })
  }, [search, roleFilter, rankFilter, lookingForTeam])

  function toggleRole(role) {
    setRoleFilter((prev) => (prev === role ? null : role))
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Page header */}
        <div className="mb-6">
          <h1 className="text-white font-bold text-2xl">Joueurs</h1>
          <p className="text-text-dim text-sm mt-1">
            {MOCK_PLAYERS.length} joueurs inscrits · {MOCK_PLAYERS.filter((p) => p.isLookingForTeam).length} cherchent une équipe
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 mb-6">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-text-dim pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par pseudo ou Riot ID…"
              className="pl-9"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                aria-label="Effacer la recherche"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-dim hover:text-white focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none rounded"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Role pills + Rank dropdown + LFT toggle */}
          <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Filtrer par rôle">
            {ROLES.map((role) => (
              <button
                key={role}
                onClick={() => toggleRole(role)}
                aria-pressed={roleFilter === role}
                className={[
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                  roleFilter === role
                    ? `${ROLE_COLORS[role]} border-current`
                    : "text-text-dim bg-surface-2 border-border hover:border-gold/40",
                ].join(" ")}
              >
                <RoleIcon role={role} className="w-3.5 h-3.5" aria-hidden="true" />
                {role}
              </button>
            ))}

            {/* Rank dropdown */}
            <div className="relative">
              <button
                onClick={() => setRankOpen((o) => !o)}
                aria-haspopup="listbox"
                aria-expanded={rankOpen}
                aria-label={rankFilter ? `Rang sélectionné : ${rankFilter}` : "Filtrer par rang"}
                className={[
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                  rankFilter
                    ? `${RANK_COLORS[rankFilter]?.text} ${RANK_COLORS[rankFilter]?.bg} ${RANK_COLORS[rankFilter]?.border}`
                    : "text-text-dim bg-surface-2 border-border hover:border-gold/40",
                ].join(" ")}
              >
                {rankFilter ?? "Rang"}
                {rankOpen ? <ChevronUp className="size-3" aria-hidden="true" /> : <ChevronDown className="size-3" aria-hidden="true" />}
              </button>
              {rankOpen && (
                <div className="absolute top-full mt-1 left-0 z-20 bg-card border border-border rounded-xl overflow-hidden shadow-xl min-w-[140px]">
                  <button
                    onClick={() => { setRankFilter(null); setRankOpen(false) }}
                    className="w-full text-left px-3 py-2 text-xs text-text-dim hover:bg-surface-2 transition-colors"
                  >
                    Tous les rangs
                  </button>
                  {[...RANKS].reverse().map((rank) => (
                    <button
                      key={rank}
                      onClick={() => { setRankFilter(rank); setRankOpen(false) }}
                      className={`w-full text-left px-3 py-2 text-xs font-medium hover:bg-surface-2 transition-colors ${RANK_COLORS[rank]?.text}`}
                    >
                      {rank}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => setLookingForTeam((v) => !v)}
              aria-pressed={lookingForTeam}
              className={[
                "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                lookingForTeam
                  ? "text-hextech bg-hextech/10 border-hextech/30"
                  : "text-text-dim bg-surface-2 border-border hover:border-gold/40",
              ].join(" ")}
            >
              Cherche équipe
            </button>

            {(roleFilter || rankFilter || lookingForTeam || search) && (
              <button
                onClick={() => { setRoleFilter(null); setRankFilter(null); setLookingForTeam(false); setSearch("") }}
                aria-label="Effacer tous les filtres"
                className="flex items-center gap-1 px-2 py-1.5 text-xs text-text-dim hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none rounded"
              >
                <X className="size-3" aria-hidden="true" /> Effacer
              </button>
            )}
          </div>
        </div>

        {/* Results count */}
        <p className="text-text-dim text-xs mb-4">
          {filtered.length} joueur{filtered.length !== 1 ? "s" : ""}
        </p>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-text-dim">
            <Search className="size-8 mx-auto mb-3 opacity-30" />
            <p>Aucun joueur trouvé</p>
          </div>
        ) : (
          <ul role="list" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 list-none p-0 m-0">
            {filtered.map((player) => (
              <li key={player.id}>
                <PlayerCard player={player} onClick={setSelectedPlayer} />
              </li>
            ))}
          </ul>
        )}
      </main>

      {selectedPlayer && (
        <PlayerDetailDialog player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />
      )}
    </div>
  )
}
