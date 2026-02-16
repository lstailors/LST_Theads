"use client"

import { cn } from "@/lib/utils"

interface TabsProps {
  tabs: { label: string; value: string; count?: number }[]
  activeTab: string
  onTabChange: (value: string) => void
}

export function Tabs({ tabs, activeTab, onTabChange }: TabsProps) {
  return (
    <div className="flex gap-1 border-b border-border">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          onClick={() => onTabChange(tab.value)}
          className={cn(
            "px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px",
            activeTab === tab.value
              ? "border-gold text-gold"
              : "border-transparent text-text-dim hover:text-text-primary"
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className="ml-2 text-xs bg-surface px-1.5 py-0.5 rounded-full">
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
