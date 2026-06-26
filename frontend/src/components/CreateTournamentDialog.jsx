import { Dialog } from "@base-ui/react/dialog"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { tournamentsService } from "@/services/tournaments.service"

const schema = z
  .object({
    nom: z.string().min(3, "Minimum 3 caractères"),
    format_bracket: z.enum(["SINGLE_ELIMINATION", "DOUBLE_ELIMINATION"], {
      error: "Format de bracket requis",
    }),
    max_teams: z.coerce
      .number({ error: "Requis" })
      .refine((v) => [4, 8, 16, 32].includes(v), "Doit être 4, 8, 16 ou 32"),
    format_serie: z.enum(["BO1", "BO3", "BO5"], { error: "Format de série requis" }),
    start_time: z
      .string()
      .min(1, "Date de début requise")
      .refine((v) => new Date(v) > new Date(), "Doit être dans le futur (RG-028)"),
    end_time: z.string().min(1, "Date de fin requise"),
    cashprize: z.preprocess(
      (v) => (v === "" || v == null ? undefined : Number(v)),
      z.number().positive("Doit être positif").optional()
    ),
    inscription_price: z.preprocess(
      (v) => (v === "" || v == null ? undefined : Number(v)),
      z.number().min(0, "Doit être ≥ 0").optional()
    ),
  })
  .refine((d) => new Date(d.end_time) > new Date(d.start_time), {
    message: "Doit être après la date de début (RG-029)",
    path: ["end_time"],
  })

function FieldError({ message }) {
  if (!message) return null
  return <p className="text-danger text-xs mt-1">{message}</p>
}

function Label({ children, required }) {
  return (
    <label className="block text-sm text-foreground mb-1">
      {children}
      {required && <span className="text-gold ml-1">*</span>}
    </label>
  )
}

function Select({ className, children, ...props }) {
  return (
    <select
      className={cn(
        "flex h-9 w-full rounded-md px-3 py-1 text-sm text-foreground",
        "bg-surface border border-border",
        "transition-colors duration-150 outline-none",
        "hover:border-text-dim/60",
        "focus:border-gold focus:ring-1 focus:ring-gold/25",
        "disabled:cursor-not-allowed disabled:opacity-40",
        "aria-invalid:border-danger aria-invalid:ring-1 aria-invalid:ring-danger/25",
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
}

export default function CreateTournamentDialog({ open, onOpenChange, onCreated }) {
  const { authFetch } = useAuth()
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      format_bracket: "SINGLE_ELIMINATION",
      format_serie: "BO1",
    },
  })

  async function onSubmit(data) {
    try {
      const tournament = await tournamentsService.create(authFetch, {
        format:             data.format_bracket,
        seriesFormat:       data.format_serie,
        maxTeams:           Number(data.max_teams),
        startDate:          new Date(data.start_time).toISOString(),
        endTime:            new Date(data.end_time).toISOString(),
        cashprize:          data.cashprize ?? undefined,
        participationPrice: data.inscription_price ?? undefined,
      })
      onCreated?.(tournament)
      reset()
      onOpenChange(false)
    } catch (err) {
      setError("root", { message: err.message })
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} disablePointerDismissal>
      <Dialog.Portal>
        <Dialog.Popup className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-lg max-h-[90vh] overflow-y-auto bg-surface border border-border rounded-xl shadow-2xl data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity duration-200">
          <div className="p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <Dialog.Title className="text-lg font-bold text-white">
                  Créer un tournoi
                </Dialog.Title>
                <Dialog.Description className="text-sm text-muted-foreground mt-0.5">
                  Le tournoi sera créé avec le statut <span className="text-gold">À venir</span>.
                </Dialog.Description>
              </div>
              <Dialog.Close
                className="text-muted-foreground hover:text-white transition-colors rounded-md p-1 hover:bg-surface-2"
              >
                <X className="size-5" />
              </Dialog.Close>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
              {/* Nom */}
              <div>
                <Label required>Nom du tournoi</Label>
                <Input
                  placeholder="ex. Rift Cup #1"
                  aria-invalid={!!errors.nom}
                  {...register("nom")}
                />
                <FieldError message={errors.nom?.message} />
              </div>

              {/* Format bracket + Max teams */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label required>Format de bracket</Label>
                  <Select aria-invalid={!!errors.format_bracket} {...register("format_bracket")}>
                    <option value="SINGLE_ELIMINATION">Single Élimination</option>
                  </Select>
                  <FieldError message={errors.format_bracket?.message} />
                </div>
                <div>
                  <Label required>Nombre d'équipes</Label>
                  <Select aria-invalid={!!errors.max_teams} {...register("max_teams")}>
                    <option value="">Choisir…</option>
                    <option value="4">4 équipes</option>
                    <option value="8">8 équipes</option>
                    <option value="16">16 équipes</option>
                  </Select>
                  <FieldError message={errors.max_teams?.message} />
                </div>
              </div>

              {/* Format série */}
              <div>
                <Label required>Format de série</Label>
                <Select aria-invalid={!!errors.format_serie} {...register("format_serie")}>
                  <option value="BO1">BO1 — Best of 1</option>
                </Select>
                <FieldError message={errors.format_serie?.message} />
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label required>Date de début</Label>
                  <Input
                    type="datetime-local"
                    aria-invalid={!!errors.start_time}
                    {...register("start_time")}
                  />
                  <FieldError message={errors.start_time?.message} />
                </div>
                <div>
                  <Label required>Date de fin</Label>
                  <Input
                    type="datetime-local"
                    aria-invalid={!!errors.end_time}
                    {...register("end_time")}
                  />
                  <FieldError message={errors.end_time?.message} />
                </div>
              </div>

              {/* Cashprize + Inscription (optionnels) */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Cashprize (€)</Label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="Optionnel"
                    aria-invalid={!!errors.cashprize}
                    {...register("cashprize")}
                  />
                  <FieldError message={errors.cashprize?.message} />
                </div>
                <div>
                  <Label>Prix d'inscription (€)</Label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="Optionnel"
                    aria-invalid={!!errors.inscription_price}
                    {...register("inscription_price")}
                  />
                  <FieldError message={errors.inscription_price?.message} />
                </div>
              </div>

              {errors.root && (
                <p className="text-danger text-sm text-center">{errors.root.message}</p>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2 border-t border-border mt-2">
                <Dialog.Close render={<Button type="button" variant="ghost">Annuler</Button>} />
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Création…" : "Créer le tournoi"}
                </Button>
              </div>
            </form>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
