"use client"

import { cn } from "@/lib/utils"
import { forwardRef } from "react"

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "gold" | "ghost" | "danger" | "success" | "outline"
  size?: "sm" | "md" | "lg"
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "md", ...props }, ref) => {
    const variants = {
      default: "bg-surface hover:bg-card text-text-primary border border-border",
      gold: "bg-gold hover:bg-gold-bright text-background font-semibold",
      ghost: "hover:bg-surface text-text-dim hover:text-text-primary",
      danger: "bg-accent-red/20 hover:bg-accent-red/30 text-accent-red border border-accent-red/30",
      success: "bg-accent-green/20 hover:bg-accent-green/30 text-accent-green border border-accent-green/30",
      outline: "border border-border hover:bg-surface text-text-primary",
    }

    const sizes = {
      sm: "px-3 py-1.5 text-xs",
      md: "px-4 py-2 text-sm",
      lg: "px-6 py-3 text-base",
    }

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-gold/50 disabled:opacity-50 disabled:pointer-events-none",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"
