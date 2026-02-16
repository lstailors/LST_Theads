"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/auth"
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Shirt,
  Factory,
  Scissors,
  Receipt,
  Radio,
  CheckSquare,
  Activity,
  MessageSquare,
  Menu,
  X,
  LogOut,
} from "lucide-react"
import { useState } from "react"

const businessLinks = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/orders", label: "Orders", icon: ClipboardList },
  { href: "/garments", label: "Garments", icon: Shirt },
  { href: "/manufacturing", label: "Manufacturing", icon: Factory },
  { href: "/fabrics", label: "Fabrics", icon: Scissors },
  { href: "/financials", label: "Invoices & Payments", icon: Receipt },
]

const maestroLinks = [
  { href: "/mission-control", label: "Mission Control", icon: Radio },
  { href: "/approvals", label: "Approval Queue", icon: CheckSquare },
  { href: "/agent-log", label: "Agent Activity", icon: Activity },
  { href: "/chat", label: "Chat", icon: MessageSquare },
]

export function Sidebar() {
  const pathname = usePathname()
  const { user, signOut } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/"
    return pathname.startsWith(href)
  }

  const nav = (
    <>
      <div className="p-5 border-b border-border">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gold rounded flex items-center justify-center">
            <span className="text-background font-serif font-bold text-sm">LS</span>
          </div>
          <div>
            <h1 className="font-serif text-base font-semibold text-text-primary leading-tight">L&S Tailors</h1>
            <p className="text-[10px] text-text-dim uppercase tracking-widest">Mission Control</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        <div className="px-4 mb-2">
          <span className="text-[10px] font-semibold text-text-dim uppercase tracking-widest">Business</span>
        </div>
        {businessLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 px-4 py-2.5 mx-2 rounded-md text-sm transition-colors",
              isActive(link.href)
                ? "bg-gold/10 text-gold"
                : "text-text-dim hover:text-text-primary hover:bg-surface"
            )}
          >
            <link.icon className="h-4 w-4 flex-shrink-0" />
            {link.label}
          </Link>
        ))}

        <div className="px-4 mt-6 mb-2">
          <span className="text-[10px] font-semibold text-text-dim uppercase tracking-widest">Maestro</span>
        </div>
        {maestroLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 px-4 py-2.5 mx-2 rounded-md text-sm transition-colors",
              isActive(link.href)
                ? "bg-gold/10 text-gold"
                : "text-text-dim hover:text-text-primary hover:bg-surface"
            )}
          >
            <link.icon className="h-4 w-4 flex-shrink-0" />
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center">
            <span className="text-gold text-xs font-semibold">C</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-text-primary truncate">
              {user?.email?.split("@")[0] || "Admin"}
            </p>
            <p className="text-xs text-text-dim">Owner</p>
          </div>
          <button
            onClick={signOut}
            className="text-text-dim hover:text-accent-red transition-colors p-1"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  )

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden bg-card border border-border rounded-md p-2"
      >
        {mobileOpen ? <X className="h-5 w-5 text-text-primary" /> : <Menu className="h-5 w-5 text-text-primary" />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 h-screen w-60 bg-surface border-r border-border flex flex-col z-40 transition-transform lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {nav}
      </aside>
    </>
  )
}
