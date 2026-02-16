"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { WifiOff } from "lucide-react"

export function ConnectionStatus() {
  const [connected, setConnected] = useState(true)

  useEffect(() => {
    async function check() {
      try {
        const { error } = await supabase.from("customers").select("id", { head: true, count: "exact" })
        setConnected(!error)
      } catch {
        setConnected(false)
      }
    }
    check()

    const interval = setInterval(check, 30000)
    return () => clearInterval(interval)
  }, [])

  if (connected) return null

  return (
    <div className="fixed bottom-4 right-4 z-50 bg-accent-red/90 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 text-sm">
      <WifiOff className="h-4 w-4" />
      Unable to connect to database
    </div>
  )
}
