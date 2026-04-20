import { Dialog } from "@base-ui/react/dialog"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { X, Crown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { containsProfanity } from "@/lib/profanityFilter"

// Noms et tags déjà pris (mock — viendra de l'API)
const TAKEN_NAMES = ["team phoenix", "neon wolves", "iron vanguard", "storm riders", "arcane order", "void seekers"]
const TAKEN_TAGS  = ["PHX", "NWF", "IVG", "STR", "ARC", "VSK"]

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

export default function CreateTeamDialog({ open, onOpenChange }) {
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  const nameValue = watch("name", "")
  const tagValue  = watch("tag", "")

  // Aperçu du nom affiché
  const displayName = nameValue || "Nom de l'équipe"
  const displayTag  = tagValue  || "TAG"

  function onSubmit(data) {
    const team = {
      ...data,
      tag: data.tag.toUpperCase(),
      captainRole: "captain", // RG : créateur = capitaine
    }
    console.log("Équipe créée :", team)
    // TODO: appel API POST /api/teams
    reset()
    onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity duration-200" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md bg-surface border border-border rounded-xl shadow-2xl data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity duration-200">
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
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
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
                    onChange: (e) => {
                      e.target.value = e.target.value.toUpperCase()
                    },
                  })}
                />
                <FieldError message={errors.tag?.message} />
                <p className="text-xs text-text-dim mt-1">2–5 majuscules, unique — affiché entre [crochets] (RG-009)</p>
              </div>

              {/* Info RG-011 */}
              <div className="rounded-lg border border-border bg-surface-2 px-4 py-3 text-xs text-text-dim leading-relaxed">
                ⚠️ Il faudra <span className="text-white">exactement 5 membres</span> pour pouvoir s'inscrire à un tournoi (RG-011).
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2 border-t border-border mt-1">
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
