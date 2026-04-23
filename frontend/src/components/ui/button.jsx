import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all duration-150 outline-none select-none cursor-pointer focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 active:translate-y-px [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Fond gold plein — action principale
        primary:
          "bg-primary text-primary-foreground font-semibold hover:bg-gold-hover active:bg-gold-dark",
        // Texte seul, sans fond ni bordure
        ghost:
          "bg-transparent text-foreground hover:text-white",
        // Bordure subtile, fond transparent
        outline:
          "border border-border bg-transparent text-foreground hover:border-text-dim hover:text-white",
        // Bordure + texte Hextech cyan
        accent:
          "border border-hextech bg-transparent text-hextech hover:bg-hextech/10",
        // Variante danger (non utilisée dans le Figma mais utile)
        destructive:
          "border border-danger bg-transparent text-danger hover:bg-danger/10",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm:      "h-7 px-3 text-xs rounded",
        lg:      "h-11 px-6 text-base",
        icon:    "size-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
)

function Button({ className, variant = "primary", size = "default", ...props }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
