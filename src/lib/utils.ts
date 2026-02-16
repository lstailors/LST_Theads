import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount == null) return "$0.00"
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount)
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "—"
  const d = new Date(date)
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/New_York",
  })
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return "—"
  const d = new Date(date)
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  })
}

export function timeAgo(date: string | Date | null | undefined): string {
  if (!date) return "—"
  const now = new Date()
  const d = new Date(date)
  const seconds = Math.floor((now.getTime() - d.getTime()) / 1000)

  if (seconds < 60) return "just now"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  return `${months}mo ago`
}

export function getStatusColor(status: string): string {
  const s = status?.toLowerCase() || ""
  if (["active", "complete", "completed", "delivered", "approved", "paid"].includes(s)) return "bg-accent-green/20 text-accent-green"
  if (["vip", "gold", "ambassador circle"].includes(s)) return "bg-gold/20 text-gold"
  if (["pending", "in progress", "in production", "waiting fabric", "ordered"].includes(s)) return "bg-accent-amber/20 text-accent-amber"
  if (["overdue", "cancelled", "denied", "error", "delayed", "lapsed"].includes(s)) return "bg-accent-red/20 text-accent-red"
  if (["shipped", "in transit", "prospect"].includes(s)) return "bg-accent-purple/20 text-accent-purple"
  if (["pattern draft", "cutting", "sewing", "rush"].includes(s)) return "bg-accent-blue/20 text-accent-blue"
  return "bg-border text-text-dim"
}

export function getPriorityColor(priority: string): string {
  const p = priority?.toLowerCase() || ""
  if (p === "critical") return "bg-accent-red/20 text-accent-red"
  if (p === "high") return "bg-accent-amber/20 text-accent-amber"
  if (p === "medium") return "bg-accent-blue/20 text-accent-blue"
  return "bg-border text-text-dim"
}
