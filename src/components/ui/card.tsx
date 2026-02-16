import { cn } from "@/lib/utils"

interface CardProps {
  children: React.ReactNode
  className?: string
}

export function Card({ children, className }: CardProps) {
  return (
    <div className={cn("bg-card rounded-lg border border-border p-5", className)}>
      {children}
    </div>
  )
}

export function CardHeader({ children, className }: CardProps) {
  return <div className={cn("mb-4", className)}>{children}</div>
}

export function CardTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h3 className={cn("text-sm font-medium text-text-dim uppercase tracking-wider", className)}>{children}</h3>
}

export function CardContent({ children, className }: CardProps) {
  return <div className={cn("", className)}>{children}</div>
}
