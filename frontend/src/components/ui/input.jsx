import { cn } from "@/lib/utils"

function Input({ className, type, ...props }) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        // Base
        "flex h-9 w-full rounded-md px-3 py-1 text-sm text-foreground",
        "bg-surface border border-border",
        "placeholder:text-text-dim",
        "transition-colors duration-150 outline-none",
        // Hover
        "hover:border-text-dim/60",
        // Focus — bordure gold
        "focus:border-gold focus:ring-1 focus:ring-gold/25",
        // Disabled
        "disabled:cursor-not-allowed disabled:opacity-40 disabled:bg-muted",
        // Erreur
        "aria-invalid:border-danger aria-invalid:ring-1 aria-invalid:ring-danger/25",
        className
      )}
      {...props}
    />
  )
}

export { Input }
