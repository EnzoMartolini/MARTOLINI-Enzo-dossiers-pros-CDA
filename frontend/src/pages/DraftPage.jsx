/**
 * DraftPage — Phase de draft style League of Legends
 *
 * WEBSOCKET TODO (quand le backend sera prêt) :
 *   import { io } from 'socket.io-client'
 *   const socket = io(BACKEND_URL)
 *   // Remplacer dispatchAction() par :
 *   socket.emit('draft:action', { matchId, step, champion })
 *   // Écouter les mises à jour :
 *   socket.on('draft:update', (serverState) => syncState(serverState))
 */

import { useState, useEffect, useCallback, useRef } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { ArrowLeft, Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import RoleIcon from "@/components/ui/RoleIcon"
import { getPhaseLabel, filterChampions } from "@/utils/draft"
import { useAuth } from "@/contexts/AuthContext"
import { matchesService } from "@/services/matches.service"

// ── DDragon — version et URL image dynamiques ─────────────────────────────────
let ddrVersion = "15.1.1"
const champImg = (name) => `https://ddragon.leagueoflegends.com/cdn/${ddrVersion}/img/champion/${name}.png`

// Mapping DDragon tags → positions LoL (approximation standard)
const TAG_TO_ROLES = {
  Fighter:  ["Top", "Jungle"],
  Tank:     ["Top", "Jungle", "Support"],
  Mage:     ["Mid", "Support"],
  Assassin: ["Mid", "Jungle"],
  Marksman: ["ADC"],
  Support:  ["Support"],
}

// ── Séquence officielle LoL (20 actions) ─────────────────────────────────────
const DRAFT_SEQUENCE = [
  // Phase 1 — Bans (6)
  { team: "blue", action: "ban"  },
  { team: "red",  action: "ban"  },
  { team: "blue", action: "ban"  },
  { team: "red",  action: "ban"  },
  { team: "blue", action: "ban"  },
  { team: "red",  action: "ban"  },
  // Phase 1 — Picks (6)
  { team: "blue", action: "pick" },
  { team: "red",  action: "pick" },
  { team: "red",  action: "pick" },
  { team: "blue", action: "pick" },
  { team: "blue", action: "pick" },
  { team: "red",  action: "pick" },
  // Phase 2 — Bans (4)
  { team: "blue", action: "ban"  },
  { team: "red",  action: "ban"  },
  { team: "blue", action: "ban"  },
  { team: "red",  action: "ban"  },
  // Phase 2 — Picks (4)
  { team: "red",  action: "pick" },
  { team: "blue", action: "pick" },
  { team: "blue", action: "pick" },
  { team: "red",  action: "pick" },
]

const PICK_ROLES = ["Top", "Jungle", "Mid", "ADC", "Support"]

// ── BanSlot ───────────────────────────────────────────────────────────────────
// champion : string = champion banni | null + filled = ban raté (croix) | undefined = slot vide
function BanSlot({ champion, filled, isActive, team }) {
  const activeRing = team === "blue" ? "ring-2 ring-blue-400 animate-pulse" : "ring-2 ring-red-400 animate-pulse"
  const border     = team === "blue" ? "border-blue-500/40" : "border-red-500/40"

  return (
    <div className={["w-10 h-10 rounded shrink-0 overflow-hidden", isActive ? activeRing : ""].join(" ")}>
      {champion ? (
        <img src={champImg(champion)} alt={champion} className="w-full h-full object-cover grayscale opacity-50" />
      ) : filled ? (
        // Ban raté : croix blanche
        <div className={["w-full h-full border-2 bg-surface-2 rounded flex items-center justify-center", border].join(" ")}>
          <X className="w-4 h-4 text-white/70" />
        </div>
      ) : (
        // Slot pas encore atteint
        <div className={["w-full h-full border-2 bg-surface-2 rounded", border].join(" ")} />
      )}
    </div>
  )
}

// ── PickSlot ──────────────────────────────────────────────────────────────────
function PickSlot({ champion, role, playerName, isActive, team }) {
  const isBlue     = team === "blue"
  const activeRing = isBlue ? "ring-2 ring-blue-400/70 animate-pulse" : "ring-2 ring-red-400/70 animate-pulse"
  const bg         = isBlue ? "bg-blue-950/30" : "bg-red-950/30"
  const border     = isBlue ? "border-blue-500/20" : "border-red-500/20"

  return (
    <div className={[
      "flex items-center gap-2 px-2.5 py-2 rounded-lg border transition-all",
      bg, border,
      isActive ? activeRing : "",
    ].join(" ")}>
      {isBlue ? (
        <>
          {/* Icône champion ou placeholder rôle */}
          <div className="w-10 h-10 rounded overflow-hidden shrink-0 bg-surface-2 flex items-center justify-center">
            {champion
              ? <img src={champImg(champion)} alt={champion} className="w-full h-full object-cover" />
              : <RoleIcon role={role} className="w-5 h-5 opacity-40" />
            }
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex items-center gap-1">
              <RoleIcon role={role} className="w-3 h-3 opacity-60" />
              <span className="text-[10px] text-text-dim font-medium">{role}</span>
            </div>
            <span className="text-xs text-white font-semibold truncate">
              {champion ?? playerName ?? "—"}
            </span>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-0.5 min-w-0 flex-1 items-end">
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-text-dim font-medium">{role}</span>
              <RoleIcon role={role} className="w-3 h-3 opacity-60" />
            </div>
            <span className="text-xs text-white font-semibold truncate">
              {champion ?? playerName ?? "—"}
            </span>
          </div>
          <div className="w-10 h-10 rounded overflow-hidden shrink-0 bg-surface-2 flex items-center justify-center">
            {champion
              ? <img src={champImg(champion)} alt={champion} className="w-full h-full object-cover" />
              : <RoleIcon role={role} className="w-5 h-5 opacity-40" />
            }
          </div>
        </>
      )}
    </div>
  )
}

// ── TeamPanel ─────────────────────────────────────────────────────────────────
function TeamPanel({ team, name, tag, bans, picks, players, activeBanIdx, activePickIdx }) {
  const isBlue  = team === "blue"
  const accent  = isBlue ? "text-blue-400" : "text-red-400"
  const border  = isBlue ? "border-blue-500/20" : "border-red-500/20"
  const bg      = isBlue ? "bg-blue-950/15" : "bg-red-950/15"

  // Joueurs triés par rôle (Top → Jungle → Mid → ADC → Support)
  const getPlayer = (roleIndex) => players?.[roleIndex]?.username ?? null

  return (
    <div className={["flex flex-col gap-3 p-3 rounded-xl border h-full", bg, border].join(" ")}>
      {/* Header équipe */}
      <div className="text-center">
        <p className={["text-base font-bold truncate", accent].join(" ")}>{name}</p>
        <p className="text-[10px] text-text-dim">[{tag}] · {isBlue ? "Côté Bleu" : "Côté Rouge"}</p>
      </div>

      {/* Bans */}
      <div>
        <p className="text-[10px] text-text-dim uppercase tracking-wide mb-1.5">Bans</p>
        <div className={["flex gap-1", isBlue ? "" : "justify-end"].join(" ")}>
          {Array.from({ length: 5 }).map((_, i) => (
            <BanSlot
              key={i}
              champion={bans[i]}
              filled={i < bans.length}
              isActive={activeBanIdx === i}
              team={team}
            />
          ))}
        </div>
      </div>

      {/* Picks */}
      <div className="flex flex-col gap-1.5 flex-1">
        <p className="text-[10px] text-text-dim uppercase tracking-wide mb-0.5">Picks</p>
        {PICK_ROLES.map((role, i) => (
          <PickSlot
            key={role}
            champion={picks[i] ?? null}
            role={role}
            playerName={getPlayer(i)}
            isActive={activePickIdx === i}
            team={team}
          />
        ))}
      </div>
    </div>
  )
}

// ── ChampionCard ──────────────────────────────────────────────────────────────
function ChampionCard({ name, used, selected, onClick }) {
  return (
    <button
      onClick={() => !used && onClick(name)}
      disabled={used}
      className={[
        "flex flex-col items-center gap-1 p-1 rounded-lg transition-all focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
        used     ? "opacity-25 cursor-not-allowed grayscale"
          : selected ? "ring-2 ring-gold bg-gold/10 scale-105"
          : "hover:ring-2 hover:ring-gold/50 hover:bg-surface-2 hover:scale-105",
      ].join(" ")}
    >
      <img
        src={champImg(name)}
        alt={name}
        className="w-14 h-14 rounded object-cover"
        draggable={false}
      />
      <span className="text-[10px] text-text-dim leading-tight text-center w-full truncate px-0.5">
        {name}
      </span>
    </button>
  )
}

// ── DraftPage ─────────────────────────────────────────────────────────────────
export default function DraftPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { authFetch } = useAuth()
  const { match, blueTeam, redTeam, tournamentId } = location.state ?? {}
  const draftSaved = useRef(false)

  const [step, setStep]           = useState(0)
  const [blueBans, setBlueBans]   = useState([])
  const [redBans, setRedBans]     = useState([])
  const [bluePicks, setBluePicks] = useState([])
  const [redPicks, setRedPicks]   = useState([])
  const [pending, setPending]     = useState(null)
  const [timer, setTimer]         = useState(30)
  const [search, setSearch]       = useState("")
  const [roleFilter, setRoleFilter] = useState("ALL")

  // Champions chargés depuis DDragon
  const [champions, setChampions]     = useState([])
  const [champsByRole, setChampsByRole] = useState({})
  const [loadingChamps, setLoadingChamps] = useState(true)

  useEffect(() => {
    const MERAKI_ROLE_MAP = { Top: "Top", Jungle: "Jungle", Middle: "Mid", Mid: "Mid", Bottom: "ADC", Support: "Support" }

    const ddrPromise = fetch("https://ddragon.leagueoflegends.com/api/versions.json")
      .then((r) => r.json())
      .then((versions) => {
        ddrVersion = versions[0]
        return fetch(`https://ddragon.leagueoflegends.com/cdn/${ddrVersion}/data/fr_FR/champion.json`)
      })
      .then((r) => r.json())

    const merakiPromise = fetch("https://cdn.merakianalytics.com/riot/lol/resources/latest/en-US/champions.json")
      .then((r) => r.json())
      .catch(() => null)

    Promise.all([ddrPromise, merakiPromise])
      .then(([ddrData, merakiData]) => {
        const champData = Object.values(ddrData.data)
        const allNames  = champData.map((c) => c.id).sort()

        const byRole = { Top: [], Jungle: [], Mid: [], ADC: [], Support: [] }

        if (merakiData) {
          for (const champ of Object.values(merakiData)) {
            const ddrId = champData.find((c) => c.key === String(champ.id))?.id ?? champ.name.replace(/[^a-zA-Z0-9]/g, "")
            if (!allNames.includes(ddrId)) continue
            for (const pos of champ.positions ?? []) {
              const role = MERAKI_ROLE_MAP[pos]
              if (role && !byRole[role].includes(ddrId)) byRole[role].push(ddrId)
            }
          }
        } else {
          for (const champ of champData) {
            const added = new Set()
            for (const tag of champ.tags) {
              for (const role of TAG_TO_ROLES[tag] ?? []) {
                if (!added.has(role)) { byRole[role].push(champ.id); added.add(role) }
              }
            }
          }
        }

        setChampions(allNames)
        setChampsByRole(byRole)
        setLoadingChamps(false)
      })
      .catch(() => setLoadingChamps(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const isDone  = step >= DRAFT_SEQUENCE.length
  const current = isDone ? null : DRAFT_SEQUENCE[step]

  const usedSet = new Set([...blueBans, ...redBans, ...bluePicks, ...redPicks])

  const activeBlueBanIdx  = current?.team === "blue" && current?.action === "ban"  ? blueBans.length  : -1
  const activeRedBanIdx   = current?.team === "red"  && current?.action === "ban"  ? redBans.length   : -1
  const activeBluePickIdx = current?.team === "blue" && current?.action === "pick" ? bluePicks.length : -1
  const activeRedPickIdx  = current?.team === "red"  && current?.action === "pick" ? redPicks.length  : -1

  // Sauvegarde le draft en base quand la draft est terminée
  useEffect(() => {
    if (!isDone || draftSaved.current || !match?.id) return
    draftSaved.current = true
    matchesService.saveDraft(authFetch, match.id, {
      bluePicks, redPicks, blueBans, redBans,
    }).catch(() => {})
  }, [isDone]) // eslint-disable-line react-hooks/exhaustive-deps

  // Effet 1 : countdown — reset à 30 à chaque nouveau step
  useEffect(() => {
    if (isDone) return
    setTimer(30)
    const interval = setInterval(() => setTimer((t) => Math.max(0, t - 1)), 1000)
    return () => clearInterval(interval)
  }, [step, isDone])

  // Effet 2 : auto-skip quand le timer atteint 0 (séparé pour éviter les appels setState imbriqués)
  useEffect(() => {
    if (isDone || timer > 0) return
    if (current?.action === "ban") {
      if (current.team === "blue") setBlueBans((p) => [...p, null])
      else                         setRedBans((p)  => [...p, null])
    } else if (current?.action === "pick") {
      const available = champions.filter((c) => !usedSet.has(c))
      const random    = available[Math.floor(Math.random() * available.length)]
      if (random) {
        if (current.team === "blue") setBluePicks((p) => [...p, random])
        else                         setRedPicks((p)  => [...p, random])
      }
    }
    setPending(null)
    setStep((s) => s + 1)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer])

  // TODO WebSocket : remplacer par socket.emit('draft:action', { step, champion })
  const dispatchAction = useCallback((champion) => {
    if (!current || !champion) return
    const { team, action } = current
    if (action === "ban") {
      if (team === "blue") setBlueBans((p) => [...p, champion])
      else                 setRedBans((p)  => [...p, champion])
    } else {
      if (team === "blue") setBluePicks((p) => [...p, champion])
      else                 setRedPicks((p)  => [...p, champion])
    }
    setPending(null)
    setStep((s) => s + 1)
  }, [current])

  const visibleChampions = filterChampions(champions, { search, roleFilter, roleMap: champsByRole })

  if (!match || !blueTeam || !redTeam) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Aucun match sélectionné.</p>
          <Button onClick={() => navigate("/tournois", { state: { openTournamentId: tournamentId } })}>Retour</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col select-none overflow-hidden">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-surface shrink-0">
        <button
          onClick={() => navigate("/tournois", { state: { openTournamentId: tournamentId } })}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none rounded"
          aria-label="Retour au bracket du tournoi"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Retour au bracket
        </button>

        <div className="flex flex-col items-center">
          <span className="text-xs text-text-dim uppercase tracking-widest font-semibold">
            {isDone ? "Draft terminée" : getPhaseLabel(step)}
          </span>
          {!isDone && current && (
            <span className={["text-sm font-bold", current.team === "blue" ? "text-blue-400" : "text-red-400"].join(" ")}>
              {current.team === "blue" ? blueTeam.name : redTeam.name}
              {" — "}{current.action === "ban" ? "Ban" : "Pick"}
            </span>
          )}
          {isDone && <span className="text-sm font-bold text-gold">Draft terminée !</span>}
        </div>

        <div className="w-24" />
      </div>

      {/* ── Corps ── */}
      <div className="flex flex-1 gap-3 p-3 min-h-0">

        {/* Côté Bleu */}
        <div className="w-64 shrink-0">
          <TeamPanel
            team="blue"
            name={blueTeam.name}
            tag={blueTeam.tag}
            bans={blueBans}
            picks={bluePicks}
            players={blueTeam.players ?? []}
            activeBanIdx={activeBlueBanIdx}
            activePickIdx={activeBluePickIdx}
          />
        </div>

        {/* ── Centre ── */}
        <div className="flex-1 flex flex-col gap-2 min-w-0">

          {/* Timer central */}
          {!isDone && (
            <div className="flex justify-center shrink-0">
              <div
                role="timer"
                aria-live="polite"
                aria-atomic="true"
                aria-label={`Temps restant : ${timer} secondes`}
                className={[
                  "w-20 h-20 rounded-full border-4 flex items-center justify-center font-black text-4xl transition-colors",
                  timer <= 5  ? "border-danger text-danger animate-pulse"
                    : timer <= 10 ? "border-warning text-warning"
                    : "border-border text-white",
                ].join(" ")}
              >
                {timer}
              </div>
            </div>
          )}

          {/* Aperçu champion sélectionné + bouton confirmer */}
          <div className={[
            "flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border shrink-0 transition-all",
            pending
              ? current?.action === "ban" ? "border-danger/40 bg-danger/5" : "border-gold/40 bg-gold/5"
              : "border-border bg-surface",
          ].join(" ")}>
            <div className="flex items-center gap-3">
              {pending ? (
                <>
                  <img src={champImg(pending)} alt={pending} className="w-10 h-10 rounded object-cover" />
                  <div>
                    <p className="text-white font-bold text-sm">{pending}</p>
                    <p className={["text-xs font-medium", current?.action === "ban" ? "text-danger" : "text-gold"].join(" ")}>
                      {current?.action === "ban" ? "Sera banni" : "Sera pick"}
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-text-dim text-sm">
                  {isDone ? "La draft est terminée." : "Sélectionne un champion…"}
                </p>
              )}
            </div>
            {pending && !isDone && (
              <Button
                size="sm"
                onClick={() => dispatchAction(pending)}
                className={current?.action === "ban" ? "bg-danger hover:bg-danger/80 border-0 text-white" : ""}
              >
                {current?.action === "ban" ? "Confirmer le ban" : "Confirmer le pick"}
              </Button>
            )}
            {isDone && (
              <Button size="sm" onClick={() => navigate("/tournois", { state: { openTournamentId: tournamentId } })}>Retour au bracket</Button>
            )}
          </div>

          {/* Filtres par rôle + recherche */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              onClick={() => setRoleFilter("ALL")}
              aria-pressed={roleFilter === "ALL"}
              className={[
                "px-3 py-1 rounded-full text-xs font-medium border transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                roleFilter === "ALL"
                  ? "bg-gold text-background border-gold"
                  : "border-border text-muted-foreground hover:text-white hover:border-text-dim",
              ].join(" ")}
            >
              Tous
            </button>
            {["Top","Jungle","Mid","ADC","Support"].map((role) => (
              <button
                key={role}
                onClick={() => setRoleFilter(role)}
                aria-pressed={roleFilter === role}
                className={[
                  "flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                  roleFilter === role
                    ? "bg-surface-2 text-white border-gold"
                    : "border-border text-muted-foreground hover:text-white hover:border-text-dim",
                ].join(" ")}
              >
                <RoleIcon role={role} className="w-3.5 h-3.5" aria-hidden="true" />
                {role}
              </button>
            ))}

            <div className="relative flex-1 min-w-32">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-text-dim pointer-events-none" />
              <Input
                placeholder="Rechercher…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-7 text-xs"
              />
            </div>
          </div>

          {/* Grille de champions */}
          <div className="flex-1 overflow-y-auto">
            {loadingChamps ? (
              <div className="flex items-center justify-center h-32 text-text-dim text-sm">
                Chargement des champions…
              </div>
            ) : (
              <div
                className="grid gap-1"
                style={{ gridTemplateColumns: "repeat(auto-fill, minmax(68px, 1fr))" }}
              >
                {visibleChampions.map((name) => (
                  <ChampionCard
                    key={name}
                    name={name}
                    used={usedSet.has(name)}
                    selected={pending === name}
                    onClick={(n) => !isDone && setPending(n)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Côté Rouge */}
        <div className="w-64 shrink-0">
          <TeamPanel
            team="red"
            name={redTeam.name}
            tag={redTeam.tag}
            bans={redBans}
            picks={redPicks}
            players={redTeam.players ?? []}
            activeBanIdx={activeRedBanIdx}
            activePickIdx={activeRedPickIdx}
          />
        </div>
      </div>
    </div>
  )
}
