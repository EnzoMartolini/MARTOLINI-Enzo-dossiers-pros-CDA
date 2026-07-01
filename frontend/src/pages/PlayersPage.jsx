import { useState, useEffect, useMemo } from "react"
import { Search, X, TrendingUp, Swords, Trophy, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Loader2 } from "lucide-react"
import Navbar from "@/components/Navbar"
import { Input } from "@/components/ui/input"
import RoleIcon from "@/components/ui/RoleIcon"
import { RANKS, RANK_COLORS } from "@/data/mockPlayers"
import { winRate, filterPlayers } from "@/utils/player"
import { playersService } from "@/services/players.service"
import { riotService } from "@/services/riot.service"

const DDR = "https://ddragon.leagueoflegends.com/cdn/15.1.1"

function ChampionIcon({ name, className }) {
  return (
    <img
      src={`${DDR}/img/champion/${name}.png`}
      alt={name}
      title={name}
      className={className}
      onError={(e) => { e.target.style.display = "none" }}
    />
  )
}

const ROLE_API_MAP = { TOP: "Top", JUNGLE: "Jungle", MID: "Mid", ADC: "ADC", SUPPORT: "Support" }

function adaptPlayer(p) {
  const parts = (p.rank ?? "").trim().split(" ")
  const rank = parts[0] || "Unranked"
  const division = parts.length > 1 && ["I", "II", "III", "IV"].includes(parts[1]) ? parts[1] : null
  return {
    ...p,
    username: p.user?.username ?? `Joueur #${p.id}`,
    riotName: p.puuid ?? "",
    role: ROLE_API_MAP[p.role] ?? p.role,
    rank,
    division,
    lp: 0,
    wins: 0,
    losses: 0,
    topChampions: [],
    recentGames: [],
    isLookingForTeam: p.team_id === null,
  }
}

const ROLES = ["Top", "Jungle", "Mid", "ADC", "Support"]

const ROLE_COLORS = {
  Top:     "text-warning  bg-warning/10  border-warning/30",
  Jungle:  "text-success  bg-success/10  border-success/30",
  Mid:     "text-hextech  bg-hextech/10  border-hextech/30",
  ADC:     "text-danger   bg-danger/10   border-danger/30",
  Support: "text-gold     bg-gold/10     border-gold/30",
}


// ── Player Detail Dialog ──────────────────────────────────────────────────────
function RankEmblem({ tier, className = "w-16 h-16" }) {
  if (!tier) return null
  return (
    <img
      src={`https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-shared-components/global/default/images/ranked-emblem/emblem-${tier.toLowerCase()}.png`}
      alt={tier}
      className={`${className} object-contain`}
      onError={(e) => { e.target.style.display = "none" }}
    />
  )
}

function PlayerDetailDialog({ player, onClose }) {
  const [riot, setRiot] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!player?.puuid) { setLoading(false); return }
    setLoading(true); setRiot(null); setError(null)
    riotService.getPlayer(player.puuid)
      .then(setRiot)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [player?.puuid])

  if (!player) return null

  const soloQ = riot?.soloQ
  const wr = soloQ ? winRate(soloQ.wins, soloQ.losses) : 0
  const _rankColor = soloQ ? (RANK_COLORS[soloQ.tier.charAt(0) + soloQ.tier.slice(1).toLowerCase()] ?? {}) : {}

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
            {riot?.profileIconId ? (
              <img
                src={`${DDR}/img/profileicon/${riot.profileIconId}.png`}
                alt="icône"
                className="w-14 h-14 rounded-full border border-border object-cover"
                onError={(e) => { e.target.style.display = "none" }}
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-surface-2 border border-border flex items-center justify-center text-2xl font-black text-gold">
                {player.username[0].toUpperCase()}
              </div>
            )}
            <div>
              <h2 className="text-white font-bold text-xl">{player.username}</h2>
              <p className="text-text-dim text-sm">{riot?.riotId ?? player.riotName ?? "—"}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded border ${ROLE_COLORS[player.role]} border-current/30`}>
                  <RoleIcon role={player.role} className="w-3 h-3" />
                  {player.role}
                </span>
                {riot?.summonerLevel && (
                  <span className="text-xs text-text-dim border border-border px-2 py-0.5 rounded">
                    Niveau {riot.summonerLevel}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button onClick={onClose} aria-label="Fermer" className="text-text-dim hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none rounded">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-6">
          {loading && (
            <div className="flex items-center justify-center py-12 gap-3 text-text-dim">
              <Loader2 className="size-5 animate-spin" />
              <span className="text-sm">Chargement des stats Riot…</span>
            </div>
          )}

          {error && (
            <p className="text-center text-sm text-danger py-4">{error}</p>
          )}

          {!loading && riot && (
            <>
              {/* SoloQ Stats */}
              <div>
                <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
                  <TrendingUp className="size-4 text-gold" />
                  Classement SoloQ
                </h3>
                {soloQ ? (
                  <>
                    <div className="flex items-center gap-4 bg-surface-2 rounded-xl p-4 mb-3">
                      <RankEmblem tier={soloQ.tier} />
                      <div className="flex-1">
                        <p className="text-white font-bold text-lg">
                          {soloQ.tier.charAt(0) + soloQ.tier.slice(1).toLowerCase()} {soloQ.rank}
                          <span className="ml-2 text-gold font-semibold text-base">{soloQ.lp} LP</span>
                        </p>
                        <p className="text-text-dim text-sm mt-0.5">
                          <span className="text-success">{soloQ.wins}V</span>
                          {" "}<span className="text-danger">{soloQ.losses}D</span>
                          <span className="ml-2 text-white font-medium">{wr}% WR</span>
                        </p>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
                      <div className="h-full rounded-full bg-success transition-all" style={{ width: `${wr}%` }} />
                    </div>
                  </>
                ) : (
                  <p className="text-text-dim text-sm bg-surface-2 rounded-xl p-4">Non classé cette saison.</p>
                )}
              </div>

              {/* Top Champions */}
              {riot.topChampions.length > 0 && (
                <div>
                  <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
                    <Swords className="size-4 text-gold" />
                    Champions maîtrisés
                  </h3>
                  <div className="flex flex-col gap-2">
                    {riot.topChampions.map((champ) => (
                      <div key={champ.id} className="flex items-center gap-3 bg-surface-2 rounded-xl p-3">
                        <img
                          src={`${DDR}/img/champion/${champ.name.replace(/\s/g, "").replace(/'/g, "")}.png`}
                          alt={champ.name}
                          className="w-10 h-10 rounded-full object-cover border border-border"
                          onError={(e) => { e.target.src = `${DDR}/img/profileicon/29.png` }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-white text-sm font-semibold">{champ.name}</p>
                          <p className="text-xs text-text-dim mt-0.5">Niveau {champ.level}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-semibold text-gold">{champ.points.toLocaleString("fr-FR")} pts</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Games */}
              {riot.recentGames.length > 0 && (
                <div>
                  <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
                    <Trophy className="size-4 text-gold" />
                    Parties récentes (SoloQ)
                  </h3>
                  <div className="flex flex-col gap-1.5">
                    {riot.recentGames.map((game) => (
                      <div
                        key={game.matchId}
                        className={`flex items-center gap-3 rounded-lg p-2.5 border-l-4 ${
                          game.win ? "bg-success/5 border-success" : "bg-danger/5 border-danger"
                        }`}
                      >
                        <span className={`text-xs font-bold w-6 text-center ${game.win ? "text-success" : "text-danger"}`}>
                          {game.win ? "V" : "D"}
                        </span>
                        <img
                          src={`${DDR}/img/champion/${game.champion.replace(/\s/g, "").replace(/'/g, "")}.png`}
                          alt={game.champion}
                          className="w-7 h-7 rounded-full object-cover border border-border"
                          onError={(e) => { e.target.src = `${DDR}/img/profileicon/29.png` }}
                        />
                        <span className="text-white text-sm font-medium flex-1">{game.champion}</span>
                        <span className="text-text-dim text-xs font-mono">{game.kda}</span>
                        <span className="text-text-dim text-xs">{game.duration} min</span>
                        <span className="text-text-dim text-xs">{game.date}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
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
          {player.team && (
            <p className="text-text-dim text-xs truncate">{player.team.name}</p>
          )}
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
  const [players, setPlayers]         = useState([])
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState(null)
  const [search, setSearch]           = useState("")
  const [roleFilter, setRoleFilter]   = useState(null)
  const [rankFilter, setRankFilter]   = useState(null)
  const [lookingForTeam, setLookingForTeam] = useState(false)
  const [selectedPlayer, setSelectedPlayer] = useState(null)
  const [rankOpen, setRankOpen]       = useState(false)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    playersService.getAll({ limit: 1000 })
      .then((data) => {
        const adapted = data.map(adaptPlayer)
        setPlayers(adapted)
        // Fetch Riot stats en arrière-plan pour chaque joueur avec un vrai puuid
        adapted.forEach((player) => {
          if (!player.puuid || player.puuid.startsWith('placeholder')) return
          riotService.getRank(player.puuid)
            .then((riot) => {
              if (!riot?.soloQ) return
              const tier = riot.soloQ.tier.charAt(0) + riot.soloQ.tier.slice(1).toLowerCase()
              setPlayers((prev) => prev.map((p) =>
                p.id === player.id
                  ? { ...p, rank: tier, division: riot.soloQ.rank ?? null,
                      lp: riot.soloQ.lp, wins: riot.soloQ.wins, losses: riot.soloQ.losses }
                  : p
              ))
            })
            .catch(() => {})
        })
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(
    () => filterPlayers(players, { search, roleFilter, rankFilter, lookingForTeam }),
    [players, search, roleFilter, rankFilter, lookingForTeam]
  )

  useEffect(() => { setCurrentPage(1) }, [search, roleFilter, rankFilter, lookingForTeam])

  const ITEMS_PER_PAGE = 20
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const paginatedPlayers = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)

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
            {players.length} joueurs inscrits · {players.filter((p) => p.isLookingForTeam).length} cherchent une équipe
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
        {!loading && !error && (
          <p className="text-text-dim text-xs mb-4">
            {filtered.length} joueur{filtered.length !== 1 ? "s" : ""}
          </p>
        )}

        {/* Grid */}
        {loading ? (
          <div className="flex justify-center py-24">
            <p className="text-muted-foreground">Chargement…</p>
          </div>
        ) : error ? (
          <div className="flex justify-center py-24">
            <p className="text-danger">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-text-dim">
            <Search className="size-8 mx-auto mb-3 opacity-30" />
            <p>Aucun joueur trouvé</p>
          </div>
        ) : (
          <>
            <ul role="list" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 list-none p-0 m-0">
              {paginatedPlayers.map((player) => (
                <li key={player.id}>
                  <PlayerCard player={player} onClick={setSelectedPlayer} />
                </li>
              ))}
            </ul>
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 mt-8">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  aria-label="Page précédente"
                  className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg border border-border text-text-dim hover:text-white hover:border-gold/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="size-4" />
                  Précédent
                </button>
                <span className="text-sm text-text-dim tabular-nums">
                  {currentPage} / {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  aria-label="Page suivante"
                  className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg border border-border text-text-dim hover:text-white hover:border-gold/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Suivant
                  <ChevronRight className="size-4" />
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {selectedPlayer && (
        <PlayerDetailDialog player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />
      )}
    </div>
  )
}
