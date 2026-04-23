import { useState, useRef } from "react"
import { Dialog } from "@base-ui/react/dialog"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { X, Crown, UserPlus, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { containsProfanity } from "@/lib/profanityFilter"

// Noms et tags déjà pris (mock — viendra de l'API)
const TAKEN_NAMES = ["team phoenix", "neon wolves", "iron vanguard", "storm riders", "arcane order", "void seekers"]
const TAKEN_TAGS  = ["PHX", "NWF", "IVG", "STR", "ARC", "VSK"]

// Joueurs disponibles sur la plateforme (mock — viendra de l'API via recherche)
const MOCK_USERS = [
  { id: 1,  username: "PhoenixRise",  riotName: "PhoenixRise#EUW1"  },
  { id: 2,  username: "WingSpan",     riotName: "WingSpan#1234"     },
  { id: 3,  username: "AshGuard",     riotName: "AshGuard#EUW"      },
  { id: 4,  username: "NeonHowl",     riotName: "NeonHowl#2345"     },
  { id: 5,  username: "FrostFang",    riotName: "FrostFang#EUW1"    },
  { id: 6,  username: "VoidMid",      riotName: "VoidMid#EU"        },
  { id: 7,  username: "SwiftADC",     riotName: "SwiftADC#EUW"      },
  { id: 8,  username: "IronCap",      riotName: "IronCap#EUW1"      },
  { id: 9,  username: "RiftWalker",   riotName: "RiftWalker#EUW"    },
  { id: 10, username: "ThunderR",     riotName: "ThunderR#EUW"      },
  { id: 11, username: "CloudTop",     riotName: "CloudTop#2456"     },
  { id: 12, username: "LightJG",      riotName: "LightJG#EUW1"      },
  { id: 13, username: "BoltMid",      riotName: "BoltMid#EUW"       },
  { id: 14, username: "ShadowX",      riotName: "ShadowX#EUW1"      },
  { id: 15, username: "ArcaneKing",   riotName: "ArcaneKing#1337"   },
  { id: 16, username: "DriftQueen",   riotName: "DriftQueen#EUW"    },
  { id: 17, username: "BlazeMid",     riotName: "BlazeMid#EUW1"     },
  { id: 18, username: "VoidHunter",   riotName: "VoidHunter#2789"   },
  { id: 19, username: "NexusBreak",   riotName: "NexusBreak#EUW"    },
  { id: 20, username: "GoldRush",     riotName: "GoldRush#1234"     },
]

const MAX_INVITES = 4
let _nextTeamId = 10000 // capitaine + 4 = 5 membres max

const schema = z.object({
  name: z
    .string()
    .min(3, "Minimum 3 caractères")
    .max(50, "Maximum 50 caractères")
    .refine((v) => !containsProfanity(v), "Ce nom contient un terme inapproprié")
    .refine((v) => !TAKEN_NAMES.includes(v.toLowerCase().trim()), "Ce nom d'équipe est déjà pris (RG-010)"),
  tag: z
    .string()
    .min(2, "Minimum 2 caractères")
    .max(5, "Maximum 5 caractères")
    .regex(/^[A-Z]{2,5}$/, "Majuscules uniquement, pas de chiffres ni symboles")
    .refine((v) => !containsProfanity(v), "Ce tag contient un terme inapproprié")
    .refine((v) => !TAKEN_TAGS.includes(v.toUpperCase()), "Ce tag est déjà pris (RG-009)"),
})

function FieldError({ message }) {
  if (!message) return null
  return <p className="text-danger text-xs mt-1">{message}</p>
}

export default function CreateTeamDialog({ open, onOpenChange, onCreated }) {
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  const [inviteSearch, setInviteSearch]   = useState("")
  const [invitedPlayers, setInvitedPlayers] = useState([])
  const [dropdownOpen, setDropdownOpen]   = useState(false)
  const closeTimer = useRef(null)

  const nameValue = watch("name", "")
  const tagValue  = watch("tag", "")

  const displayName = nameValue || "Nom de l'équipe"
  const displayTag  = tagValue  || "TAG"

  // Filtrer les suggestions : min 2 chars, non déjà invités
  const invitedIds = new Set(invitedPlayers.map((p) => p.id))
  const suggestions = inviteSearch.trim().length >= 2
    ? MOCK_USERS.filter((u) => {
        if (invitedIds.has(u.id)) return false
        const q = inviteSearch.toLowerCase()
        return u.username.toLowerCase().includes(q) || u.riotName.toLowerCase().includes(q)
      }).slice(0, 6)
    : []

  function addPlayer(user) {
    if (invitedPlayers.length >= MAX_INVITES) return
    setInvitedPlayers((prev) => [...prev, user])
    setInviteSearch("")
    setDropdownOpen(false)
  }

  function removePlayer(id) {
    setInvitedPlayers((prev) => prev.filter((p) => p.id !== id))
  }

  function handleSearchFocus() {
    clearTimeout(closeTimer.current)
    setDropdownOpen(true)
  }

  function handleSearchBlur() {
    // Petit délai pour laisser le temps au clic sur suggestion de se déclencher
    closeTimer.current = setTimeout(() => setDropdownOpen(false), 150)
  }

  function onSubmit(data) {
    const team = {
      id:                  ++_nextTeamId,
      name:                data.name,
      tag:                 data.tag.toUpperCase(),
      captain:             "moi",
      memberCount:         1 + invitedPlayers.length,
      members:             invitedPlayers.map((p) => ({ username: p.username, role: null, isCaptain: false })),
      lookingFor:          ["Top", "Jungle", "Mid", "ADC", "Support"],
      isLookingForPlayers: true,
    }
    // TODO: POST /api/teams + POST /api/teams/:id/invites
    onCreated?.(team)
    reset()
    setInvitedPlayers([])
    setInviteSearch("")
    onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} disablePointerDismissal>
      <Dialog.Portal>
        <Dialog.Popup className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-lg bg-surface border border-border rounded-xl shadow-2xl data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity duration-200 max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            {/* Header */}
            <div className="flex items-start justify-between mb-6">
              <div>
                <Dialog.Title className="text-lg font-bold text-white">
                  Créer une équipe
                </Dialog.Title>
                <Dialog.Description className="text-sm text-muted-foreground mt-0.5">
                  Tu seras automatiquement <span className="text-gold">capitaine</span>.
                </Dialog.Description>
              </div>
              <Dialog.Close className="text-muted-foreground hover:text-white transition-colors rounded-md p-1 hover:bg-surface-2">
                <X className="size-5" />
              </Dialog.Close>
            </div>

            {/* Aperçu */}
            <div className="flex items-center gap-3 mb-6 p-3 bg-surface-2 rounded-lg border border-border">
              <Crown className="size-4 text-gold shrink-0" />
              <span className="text-white font-semibold text-sm">{displayName}</span>
              <span className="text-text-dim text-sm">[{displayTag}]</span>
              {invitedPlayers.length > 0 && (
                <span className="ml-auto text-xs text-text-dim shrink-0">
                  {1 + invitedPlayers.length} / 5 membres
                </span>
              )}
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
              {/* Nom */}
              <div>
                <label className="block text-sm text-foreground mb-1">
                  Nom de l'équipe <span className="text-gold">*</span>
                </label>
                <Input
                  placeholder="ex. Team Phoenix"
                  aria-invalid={!!errors.name}
                  {...register("name")}
                />
                <FieldError message={errors.name?.message} />
                <p className="text-xs text-text-dim mt-1">3–50 caractères, unique (RG-010)</p>
              </div>

              {/* Tag */}
              <div>
                <label className="block text-sm text-foreground mb-1">
                  Tag <span className="text-gold">*</span>
                </label>
                <Input
                  placeholder="ex. PHX"
                  maxLength={5}
                  aria-invalid={!!errors.tag}
                  {...register("tag", {
                    onChange: (e) => { e.target.value = e.target.value.toUpperCase() },
                  })}
                />
                <FieldError message={errors.tag?.message} />
                <p className="text-xs text-text-dim mt-1">2–5 majuscules, unique — affiché entre [crochets] (RG-009)</p>
              </div>

              {/* ── Inviter des joueurs ── */}
              <div className="border-t border-border pt-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <UserPlus className="size-4 text-text-dim" />
                    <span className="text-sm font-medium text-foreground">Inviter des joueurs</span>
                    <span className="text-xs text-text-dim border border-border rounded-full px-2 py-0.5">
                      optionnel
                    </span>
                  </div>
                  <span className={[
                    "text-xs font-medium",
                    invitedPlayers.length >= MAX_INVITES ? "text-warning" : "text-text-dim",
                  ].join(" ")}>
                    {invitedPlayers.length} / {MAX_INVITES}
                  </span>
                </div>

                {/* Champ de recherche */}
                {invitedPlayers.length < MAX_INVITES && (
                  <div className="relative">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-text-dim pointer-events-none" />
                      <input
                        type="text"
                        value={inviteSearch}
                        onChange={(e) => { setInviteSearch(e.target.value); setDropdownOpen(true) }}
                        onFocus={handleSearchFocus}
                        onBlur={handleSearchBlur}
                        placeholder="Pseudo ou Riot Name (ex. Player#EUW)"
                        className="w-full pl-8 pr-3 py-2 text-sm bg-surface-2 border border-border rounded-lg text-white placeholder:text-text-dim focus:border-gold focus:outline-none transition-colors"
                      />
                    </div>

                    {/* Dropdown suggestions */}
                    {dropdownOpen && suggestions.length > 0 && (
                      <div className="absolute top-full mt-1 left-0 right-0 z-10 bg-surface border border-border rounded-lg shadow-xl overflow-hidden">
                        {suggestions.map((user) => (
                          <button
                            key={user.id}
                            type="button"
                            onMouseDown={() => addPlayer(user)}
                            className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-surface-2 transition-colors text-left"
                          >
                            <span className="text-sm text-white font-medium">{user.username}</span>
                            <span className="text-xs text-text-dim">{user.riotName}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Aucun résultat */}
                    {dropdownOpen && inviteSearch.trim().length >= 2 && suggestions.length === 0 && (
                      <div className="absolute top-full mt-1 left-0 right-0 z-10 bg-surface border border-border rounded-lg shadow-xl px-3 py-3">
                        <p className="text-sm text-text-dim text-center">Aucun joueur trouvé pour "{inviteSearch}"</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Liste des joueurs invités */}
                {invitedPlayers.length > 0 && (
                  <div className="flex flex-col gap-1.5 mt-3">
                    {invitedPlayers.map((player) => (
                      <div
                        key={player.id}
                        className="flex items-center justify-between px-3 py-2 bg-surface-2 border border-border rounded-lg"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-6 h-6 rounded-full bg-gold/20 border border-gold/30 flex items-center justify-center shrink-0">
                            <span className="text-[10px] text-gold font-bold">
                              {player.username[0].toUpperCase()}
                            </span>
                          </div>
                          <span className="text-sm text-white font-medium truncate">{player.username}</span>
                          <span className="text-xs text-text-dim shrink-0">{player.riotName}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removePlayer(player.id)}
                          className="text-text-dim hover:text-danger transition-colors ml-2 shrink-0"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {invitedPlayers.length === 0 && (
                  <p className="text-xs text-text-dim mt-2">
                    Tu pourras aussi inviter des joueurs après la création depuis la page de ton équipe.
                  </p>
                )}
              </div>

              {/* Info RG-011 */}
              <div className="rounded-lg border border-border bg-surface-2 px-4 py-3 text-xs text-text-dim leading-relaxed">
                ⚠️ Il faudra <span className="text-white">exactement 5 membres titulaires</span> pour pouvoir s'inscrire à un tournoi (RG-011).
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2 border-t border-border">
                <Dialog.Close render={<Button type="button" variant="ghost">Annuler</Button>} />
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Création…" : "Créer l'équipe"}
                </Button>
              </div>
            </form>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
