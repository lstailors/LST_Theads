"use client"

import { cn } from "@/lib/utils"
import { forwardRef } from "react"

type InputProps = React.InputHTMLAttributes<HTMLInputElement>

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "flex h-9 w-full rounded-md border border-border bg-surface px-3 py-1 text-sm text-text-primary placeholder:text-text-dim focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold/50 transition-colors",
          className
        )}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"
