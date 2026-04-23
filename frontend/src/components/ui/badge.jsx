import { cva } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        // Fond cyan Hextech
        teal:
          "bg-hextech/15 text-hextech border border-hextech/30",
        // Fond danger / rouge
        danger:
          "bg-danger/15 text-danger border border-danger/30",
        // Neutre / gris sombre
        neutral:
          "bg-surface-2 text-text-dim border border-border",
        // Contour violet (accent shadcn par défaut)
        outline:
          "bg-transparent text-foreground border border-purple-500/50",
        // Succès vert
        success:
          "bg-success/15 text-success border border-success/30",
        // Warning ambre
        warning:
          "bg-warning/15 text-warning border border-warning/30",
        // Gold — ex. rang 1
        gold:
          "bg-gold/15 text-gold border border-gold/30",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
)

function Badge({ className, variant = "neutral", ...props }) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant, className }))}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
