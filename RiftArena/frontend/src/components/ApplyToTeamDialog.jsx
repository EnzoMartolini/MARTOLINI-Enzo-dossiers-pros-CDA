import { Dialog } from "@base-ui/react/dialog"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import RoleIcon from "@/components/ui/RoleIcon"
import { ROLES } from "@/data/mockTeams"

const ROLE_COLORS = {
  Top:     "text-warning  bg-warning/10  border-warning/30",
  Jungle:  "text-success  bg-success/10  border-success/30",
  Mid:     "text-hextech  bg-hextech/10  border-hextech/30",
  ADC:     "text-danger   bg-danger/10   border-danger/30",
  Support: "text-gold     bg-gold/10     border-gold/30",
}

const schema = z.object({
  role: z.string().min(1, "Choisis un poste"),
})

function FieldError({ message }) {
  if (!message) return null
  return <p className="text-danger text-xs mt-1">{message}</p>
}

export default function ApplyToTeamDialog({ team, open, onOpenChange, hasPendingRequest, onApply }) {
  const takenRoles = team?.members.map((m) => m.role) ?? []

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  const selectedRole = watch("role")

  function onSubmit(data) {
    onApply?.({ teamId: team.id, teamName: team.name, role: data.role })
    reset()
    onOpenChange(false)
  }

  function handleClose() {
    reset()
    onOpenChange(false)
  }

  if (!team) return null

  return (
    <Dialog.Root open={open} onOpenChange={handleClose}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity duration-200" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md bg-surface border border-border rounded-xl shadow-2xl data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity duration-200">
          <div className="p-6">
            {/* Header */}
            <div className="flex items-start justify-between mb-6">
              <div>
                <Dialog.Title className="text-lg font-bold text-white">
                  Rejoindre {team.name}
                </Dialog.Title>
                <Dialog.Description className="text-sm text-muted-foreground mt-0.5">
                  Envoie une demande au capitaine <span className="text-gold">@{team.captain}</span>.
                </Dialog.Description>
              </div>
              <Dialog.Close className="text-muted-foreground hover:text-white transition-colors rounded-md p-1 hover:bg-surface-2">
                <X className="size-5" />
              </Dialog.Close>
            </div>

            {hasPendingRequest ? (
              /* RG-012 : demande déjà en attente */
              <div className="flex flex-col gap-4">
                <div className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning leading-relaxed">
                  Tu as déjà une demande en attente (RG-012).<br />
                  Annule-la depuis ton <span className="font-semibold">profil → Équipe</span> avant d'en envoyer une nouvelle.
                </div>
                <div className="flex justify-end pt-2 border-t border-border">
                  <Dialog.Close render={<Button type="button" variant="ghost">Fermer</Button>} />
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
                {/* Sélection du poste */}
                <div>
                  <p className="text-sm text-foreground mb-3">
                    Choisis ton poste <span className="text-gold">*</span>
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {ROLES.map((role) => {
                      const isTaken = takenRoles.includes(role)
                      const isSelected = selectedRole === role
                      return (
                        <label
                          key={role}
                          className={[
                            "flex flex-col items-center gap-2 py-3 px-1 rounded-lg border cursor-pointer transition-colors text-center select-none",
                            isTaken
                              ? "opacity-40 cursor-not-allowed border-border bg-surface-2"
                              : isSelected
                              ? `${ROLE_COLORS[role]} border-current`
                              : "border-border hover:border-text-dim bg-transparent",
                          ].join(" ")}
                        >
                          <input
                            type="radio"
                            value={role}
                            disabled={isTaken}
                            className="sr-only"
                            {...register("role")}
                          />
                          <RoleIcon role={role} className="w-5 h-5" />
                          <span className={[
                            "text-xs font-semibold leading-none",
                            isTaken ? "text-text-dim" : isSelected ? "" : "text-muted-foreground",
                          ].join(" ")}>
                            {role}
                          </span>
                          {isTaken && (
                            <span className="text-[9px] text-text-dim leading-none -mt-1">Pris</span>
                          )}
                        </label>
                      )
                    })}
                  </div>
                  <FieldError message={errors.role?.message} />
                </div>

                {/* Avertissement RG-012 */}
                <div className="rounded-lg border border-border bg-surface-2 px-4 py-3 text-xs text-text-dim leading-relaxed">
                  ⚠️ Tu ne peux avoir qu'<span className="text-white">une seule demande en attente</span> à la fois (RG-012).
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-2 border-t border-border">
                  <Dialog.Close render={<Button type="button" variant="ghost">Annuler</Button>} />
                  <Button type="submit" disabled={isSubmitting}>
                    Envoyer la demande
                  </Button>
                </div>
              </form>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
