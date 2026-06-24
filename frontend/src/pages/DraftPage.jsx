import { useState, useEffect, useRef } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { ArrowLeft, Search, X, Loader2, Wifi, WifiOff } from "lucide-react"
import { io } from "socket.io-client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import RoleIcon from "@/components/ui/RoleIcon"
import { getPhaseLabel, filterChampions } from "@/utils/draft"
import { useAuth } from "@/contexts/AuthContext"
import { API_URL } from "@/services/api"

// ── DDragon ───────────────────────────────────────────────────────────────────
let ddrVersion = "15.1.1"
const champImg = (name) => `https://ddragon.leagueoflegends.com/cdn/${ddrVersion}/img/champion/${name}.png`

const TAG_TO_ROLES = {
  Fighter:  ["Top", "Jungle"],
  Tank:     ["Top", "Jungle", "Support"],
  Mage:     ["Mid", "Support"],
  Assassin: ["Mid", "Jungle"],
  Marksman: ["ADC"],
  Support:  ["Support"],
}

const PICK_ROLES = ["Top", "Jungle", "Mid", "ADC", "Support"]

// ── BanSlot ───────────────────────────────────────────────────────────────────
function BanSlot({ champion, filled, isActive, team }) {
  const activeRing = team === "blue" ? "ring-2 ring-blue-400 animate-pulse" : "ring-2 ring-red-400 animate-pulse"
  const border     = team === "blue" ? "border-blue-500/40" : "border-red-500/40"
  return (
    <div className={["w-10 h-10 rounded shrink-0 overflow-hidden", isActive ? activeRing : ""].join(" ")}>
      {champion ? (
        <img src={champImg(champion)} alt={champion} className="w-full h-full object-cover grayscale opacity-50" />
      ) : filled ? (
        <div className={["w-full h-full border-2 bg-surface-2 rounded flex items-center justify-center", border].join(" ")}>
          <X className="w-4 h-4 text-white/70" />
        </div>
      ) : (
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
    <div className={["flex items-center gap-2 px-2.5 py-2 rounded-lg border transition-all", bg, border, isActive ? activeRing : ""].join(" ")}>
      {isBlue ? (
        <>
          <div className="w-10 h-10 rounded overflow-hidden shrink-0 bg-surface-2 flex items-center justify-center">
            {champion
              ? <img src={champImg(champion)} alt={champion} className="w-full h-full object-cover" />
              : <RoleIcon role={role} className="w-5 h-5 opacity-40" />}
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex items-center gap-1">
              <RoleIcon role={role} className="w-3 h-3 opacity-60" />
              <span className="text-[10px] text-text-dim font-medium">{role}</span>
            </div>
            <span className="text-xs text-white font-semibold truncate">{champion ?? playerName ?? "—"}</span>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-0.5 min-w-0 flex-1 items-end">
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-text-dim font-medium">{role}</span>
              <RoleIcon role={role} className="w-3 h-3 opacity-60" />
            </div>
            <span className="text-xs text-white font-semibold truncate">{champion ?? playerName ?? "—"}</span>
          </div>
          <div className="w-10 h-10 rounded overflow-hidden shrink-0 bg-surface-2 flex items-center justify-center">
            {champion
              ? <img src={champImg(champion)} alt={champion} className="w-full h-full object-cover" />
              : <RoleIcon role={role} className="w-5 h-5 opacity-40" />}
          </div>
        </>
      )}
    </div>
  )
}

// ── TeamPanel ─────────────────────────────────────────────────────────────────
function TeamPanel({ team, name, tag, bans, picks, players, activeBanIdx, activePickIdx }) {
  const isBlue = team === "blue"
  const accent = isBlue ? "text-blue-400" : "text-red-400"
  const border = isBlue ? "border-blue-500/20" : "border-red-500/20"
  const bg     = isBlue ? "bg-blue-950/15" : "bg-red-950/15"
  return (
    <div className={["flex flex-col gap-3 p-3 rounded-xl border h-full", bg, border].join(" ")}>
      <div className="text-center">
        <p className={["text-base font-bold truncate", accent].join(" ")}>{name}</p>
        <p className="text-[10px] text-text-dim">[{tag}] · {isBlue ? "Côté Bleu" : "Côté Rouge"}</p>
      </div>
      <div>
        <p className="text-[10px] text-text-dim uppercase tracking-wide mb-1.5">Bans</p>
        <div className={["flex gap-1", isBlue ? "" : "justify-end"].join(" ")}>
          {Array.from({ length: 5 }).map((_, i) => (
            <BanSlot key={i} champion={bans[i]} filled={i < bans.length} isActive={activeBanIdx === i} team={team} />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5 flex-1">
        <p className="text-[10px] text-text-dim uppercase tracking-wide mb-0.5">Picks</p>
        {PICK_ROLES.map((role, i) => (
          <PickSlot key={role} champion={picks[i] ?? null} role={role} playerName={players?.[i]?.username ?? null} isActive={activePickIdx === i} team={team} />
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
      <img src={champImg(name)} alt={name} className="w-14 h-14 rounded object-cover" draggable={false} />
      <span className="text-[10px] text-text-dim leading-tight text-center w-full truncate px-0.5">{name}</span>
    </button>
  )
}

// ── DraftPage ─────────────────────────────────────────────────────────────────
export default function DraftPage() {
  const location  = useLocation()
  const navigate  = useNavigate()
  const { accessToken } = useAuth()
  const { match, blueTeam, redTeam, tournamentId } = location.state ?? {}

  // Socket ref
  const socketRef = useRef(null)

  // Draft state from server
  const [draftState, setDraftState]   = useState(null)
  const [mySide, setMySide]           = useState(null)   // 'blue' | 'red' | null (spectator)
  const [socketStatus, setSocketStatus] = useState("connecting") // 'connecting'|'connected'|'error'
  const [draftError, setDraftError]   = useState(null)

  // Local UI state
  const [pending, setPending]         = useState(null)   // championId en cours de sélection
  const [timer, setTimer]             = useState(30)
  const [search, setSearch]           = useState("")
  const [roleFilter, setRoleFilter]   = useState("ALL")

  // Champions DDragon
  const [champions, setChampions]         = useState([])
  const [champsByRole, setChampsByRole]   = useState({})
  const [loadingChamps, setLoadingChamps] = useState(true)

  // ── Connexion Socket.io ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!match?.id || !accessToken) return

    const socket = io(API_URL, { auth: { token: accessToken }, autoConnect: true })
    socketRef.current = socket

    socket.on("connect", () => {
      setSocketStatus("connected")
      socket.emit("draft:join", { matchId: match.id })
    })

    socket.on("connect_error", () => setSocketStatus("error"))

    socket.on("draft:joined", ({ side }) => setMySide(side))

    socket.on("draft:state", (state) => {
      setDraftState(state)
      setPending(null) // Reset la sélection en attente
    })

    socket.on("draft:complete", () => {
      setTimeout(() => navigate("/tournois", { state: { openTournamentId: tournamentId } }), 3000)
    })

    socket.on("draft:error", (msg) => {
      setDraftError(msg)
      setTimeout(() => setDraftError(null), 4000)
    })

    return () => socket.disconnect()
  }, [match?.id, accessToken]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Chargement champions DDragon ─────────────────────────────────────────────
  useEffect(() => {
    const MERAKI_ROLE_MAP = { Top: "Top", Jungle: "Jungle", Middle: "Mid", Mid: "Mid", Bottom: "ADC", Support: "Support" }

    const ddrPromise = fetch("https://ddragon.leagueoflegends.com/api/versions.json")
      .then((r) => r.json())
      .then((versions) => { ddrVersion = versions[0]; return fetch(`https://ddragon.leagueoflegends.com/cdn/${ddrVersion}/data/fr_FR/champion.json`) })
      .then((r) => r.json())

    const merakiPromise = fetch("https://cdn.merakianalytics.com/riot/lol/resources/latest/en-US/champions.json")
      .then((r) => r.json()).catch(() => null)

    Promise.all([ddrPromise, merakiPromise]).then(([ddrData, merakiData]) => {
      const champData = Object.values(ddrData.data)
      const allNames  = champData.map((c) => c.id).sort()
      const byRole    = { Top: [], Jungle: [], Mid: [], ADC: [], Support: [] }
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
    }).catch(() => setLoadingChamps(false))
  }, [])

  // ── Timer — reset à chaque nouveau step ──────────────────────────────────────
  const currentStep = draftState?.step ?? 0
  useEffect(() => {
    if (!draftState || draftState.status !== "in_progress") return
    setTimer(30)
    const interval = setInterval(() => setTimer((t) => {
      if (t <= 1) {
        // Temps écoulé : jouer aléatoirement si c'est notre tour
        if (mySide === draftState.currentAction?.side) {
          const used = new Set(draftState.actions.map(a => a.championId))
          if (draftState.currentAction.type === "ban") {
            // Envoyer le premier champion disponible comme ban
            const available = champions.filter(c => !used.has(c))
            const random = available[Math.floor(Math.random() * available.length)]
            if (random) socketRef.current?.emit("draft:action", { matchId: match.id, championId: random })
          } else {
            const available = champions.filter(c => !used.has(c))
            const random = available[Math.floor(Math.random() * available.length)]
            if (random) socketRef.current?.emit("draft:action", { matchId: match.id, championId: random })
          }
        }
        return 0
      }
      return t - 1
    }), 1000)
    return () => clearInterval(interval)
  }, [currentStep, draftState?.status]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Dériver les picks/bans depuis les actions serveur ───────────────────────
  const actions  = draftState?.actions ?? []
  const blueBans  = actions.filter(a => a.side === "blue" && a.type === "ban").map(a => a.championId)
  const redBans   = actions.filter(a => a.side === "red"  && a.type === "ban").map(a => a.championId)
  const bluePicks = actions.filter(a => a.side === "blue" && a.type === "pick").map(a => a.championId)
  const redPicks  = actions.filter(a => a.side === "red"  && a.type === "pick").map(a => a.championId)

  const usedSet   = new Set(actions.map(a => a.championId))
  const current   = draftState?.currentAction ?? null
  const isDone    = draftState?.status === "completed"
  const isMyTurn  = !!mySide && current?.side === mySide && draftState?.status === "in_progress"

  const activeBlueBanIdx  = current?.side === "blue" && current?.type === "ban"  ? blueBans.length  : -1
  const activeRedBanIdx   = current?.side === "red"  && current?.type === "ban"  ? redBans.length   : -1
  const activeBluePickIdx = current?.side === "blue" && current?.type === "pick" ? bluePicks.length : -1
  const activeRedPickIdx  = current?.side === "red"  && current?.type === "pick" ? redPicks.length  : -1

  function confirmAction() {
    if (!pending || !isMyTurn) return
    socketRef.current?.emit("draft:action", { matchId: match.id, championId: pending })
  }

  const visibleChampions = filterChampions(champions, { search, roleFilter, roleMap: champsByRole })

  // ── No match state ───────────────────────────────────────────────────────────
  if (!match || !blueTeam || !redTeam) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Aucun match sélectionné.</p>
          <Button onClick={() => navigate("/tournois")}>Retour</Button>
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
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white transition-colors rounded"
        >
          <ArrowLeft className="size-4" />
          Retour au bracket
        </button>

        <div className="flex flex-col items-center">
          <span className="text-xs text-text-dim uppercase tracking-widest font-semibold">
            {isDone ? "Draft terminée" : draftState?.status === "waiting" ? "En attente…" : getPhaseLabel(currentStep)}
          </span>
          {!isDone && current && draftState?.status === "in_progress" && (
            <span className={["text-sm font-bold", current.side === "blue" ? "text-blue-400" : "text-red-400"].join(" ")}>
              {current.side === "blue" ? blueTeam.name : redTeam.name}
              {" — "}{current.type === "ban" ? "Ban" : "Pick"}
              {isMyTurn && <span className="ml-2 text-gold">(Ton tour)</span>}
            </span>
          )}
          {isDone && <span className="text-sm font-bold text-gold">Draft terminée — redirection…</span>}
        </div>

        {/* Statut socket + rôle */}
        <div className="flex items-center gap-2 text-xs">
          {socketStatus === "connected"
            ? <Wifi className="size-4 text-success" />
            : socketStatus === "error"
            ? <WifiOff className="size-4 text-danger" />
            : <Loader2 className="size-4 animate-spin text-text-dim" />}
          <span className={
            mySide === "blue" ? "text-blue-400 font-bold" :
            mySide === "red"  ? "text-red-400 font-bold"  :
            "text-text-dim"
          }>
            {mySide === "blue" ? "Côté Bleu (Capitaine)" :
             mySide === "red"  ? "Côté Rouge (Capitaine)" :
             "Spectateur"}
          </span>
        </div>
      </div>

      {/* ── Overlay : erreur ou draft error ── */}
      {draftError && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-danger/90 text-white text-sm font-medium px-5 py-2.5 rounded-xl shadow-lg">
          {draftError}
        </div>
      )}

      {/* ── Overlay : en attente de l'adversaire ── */}
      {draftState?.status === "waiting" && (
        <div className="absolute inset-0 z-40 bg-background/80 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-card border border-border rounded-2xl p-10 text-center flex flex-col items-center gap-4 shadow-2xl">
            <Loader2 className="size-10 animate-spin text-gold" />
            <p className="text-white text-lg font-bold">En attente de l'adversaire…</p>
            <div className="flex gap-6 text-sm text-text-dim">
              <span className={draftState.connectedSides.includes("blue") ? "text-blue-400" : ""}>
                {blueTeam.name} {draftState.connectedSides.includes("blue") ? "✓" : "…"}
              </span>
              <span className={draftState.connectedSides.includes("red") ? "text-red-400" : ""}>
                {redTeam.name} {draftState.connectedSides.includes("red") ? "✓" : "…"}
              </span>
            </div>
            {!mySide && <p className="text-text-dim text-xs">Vous êtes en mode spectateur</p>}
          </div>
        </div>
      )}

      {/* ── Corps ── */}
      <div className="flex flex-1 gap-3 p-3 min-h-0">

        {/* Côté Bleu */}
        <div className="w-64 shrink-0">
          <TeamPanel team="blue" name={blueTeam.name} tag={blueTeam.tag}
            bans={blueBans} picks={bluePicks} players={blueTeam.players ?? []}
            activeBanIdx={activeBlueBanIdx} activePickIdx={activeBluePickIdx} />
        </div>

        {/* ── Centre ── */}
        <div className="flex-1 flex flex-col gap-2 min-w-0">

          {/* Timer */}
          {!isDone && draftState?.status === "in_progress" && (
            <div className="flex justify-center shrink-0">
              <div className={[
                "w-20 h-20 rounded-full border-4 flex items-center justify-center font-black text-4xl transition-colors",
                timer <= 5  ? "border-danger text-danger animate-pulse"
                  : timer <= 10 ? "border-warning text-warning"
                  : "border-border text-white",
              ].join(" ")}>
                {timer}
              </div>
            </div>
          )}

          {/* Champion sélectionné + bouton confirmer */}
          <div className={[
            "flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border shrink-0 transition-all",
            pending && isMyTurn
              ? current?.type === "ban" ? "border-danger/40 bg-danger/5" : "border-gold/40 bg-gold/5"
              : "border-border bg-surface",
          ].join(" ")}>
            <div className="flex items-center gap-3">
              {pending && isMyTurn ? (
                <>
                  <img src={champImg(pending)} alt={pending} className="w-10 h-10 rounded object-cover" />
                  <div>
                    <p className="text-white font-bold text-sm">{pending}</p>
                    <p className={["text-xs font-medium", current?.type === "ban" ? "text-danger" : "text-gold"].join(" ")}>
                      {current?.type === "ban" ? "Sera banni" : "Sera pick"}
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-text-dim text-sm">
                  {isDone            ? "Draft terminée."
                   : !mySide         ? "Vous êtes spectateur."
                   : !isMyTurn       ? "Attends ton tour…"
                   : "Sélectionne un champion…"}
                </p>
              )}
            </div>
            {pending && isMyTurn && !isDone && (
              <Button size="sm" onClick={confirmAction}
                className={current?.type === "ban" ? "bg-danger hover:bg-danger/80 border-0 text-white" : ""}>
                {current?.type === "ban" ? "Confirmer le ban" : "Confirmer le pick"}
              </Button>
            )}
            {isDone && (
              <Button size="sm" onClick={() => navigate("/tournois", { state: { openTournamentId: tournamentId } })}>
                Retour au bracket
              </Button>
            )}
          </div>

          {/* Filtres rôle + recherche */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button onClick={() => setRoleFilter("ALL")}
              className={["px-3 py-1 rounded-full text-xs font-medium border transition-colors",
                roleFilter === "ALL" ? "bg-gold text-background border-gold" : "border-border text-muted-foreground hover:text-white hover:border-text-dim"
              ].join(" ")}>Tous</button>
            {["Top","Jungle","Mid","ADC","Support"].map((role) => (
              <button key={role} onClick={() => setRoleFilter(role)}
                className={["flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors",
                  roleFilter === role ? "bg-surface-2 text-white border-gold" : "border-border text-muted-foreground hover:text-white hover:border-text-dim"
                ].join(" ")}>
                <RoleIcon role={role} className="w-3.5 h-3.5" />
                {role}
              </button>
            ))}
            <div className="relative flex-1 min-w-32">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-text-dim pointer-events-none" />
              <Input placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 h-7 text-xs" />
            </div>
          </div>

          {/* Grille de champions — grisée si pas ton tour */}
          <div className={["flex-1 overflow-y-auto transition-opacity", !isMyTurn && !isDone ? "opacity-40 pointer-events-none" : ""].join(" ")}>
            {loadingChamps ? (
              <div className="flex items-center justify-center h-32 text-text-dim text-sm">
                <Loader2 className="size-4 animate-spin mr-2" /> Chargement des champions…
              </div>
            ) : (
              <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(68px, 1fr))" }}>
                {visibleChampions.map((name) => (
                  <ChampionCard key={name} name={name} used={usedSet.has(name)}
                    selected={pending === name} onClick={(n) => isMyTurn && !isDone && setPending(n)} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Côté Rouge */}
        <div className="w-64 shrink-0">
          <TeamPanel team="red" name={redTeam.name} tag={redTeam.tag}
            bans={redBans} picks={redPicks} players={redTeam.players ?? []}
            activeBanIdx={activeRedBanIdx} activePickIdx={activeRedPickIdx} />
        </div>
      </div>
    </div>
  )
}
