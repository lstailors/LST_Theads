"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { getStatusColor, timeAgo } from "@/lib/utils"
import {
  Radio,
  Crown,
  Heart,
  Settings,
  Brain,
  DollarSign,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react"

const agents = [
  { name: "Maestro", role: "Orchestrator", icon: Crown, color: "text-gold", bg: "bg-gold/10" },
  { name: "Jenny", role: "Marketing", icon: Heart, color: "text-pink-400", bg: "bg-pink-400/10" },
  { name: "Sam", role: "Operations", icon: Settings, color: "text-accent-blue", bg: "bg-accent-blue/10" },
  { name: "Mia", role: "Meeting Intelligence", icon: Brain, color: "text-accent-purple", bg: "bg-accent-purple/10" },
  { name: "Tony", role: "Financial", icon: DollarSign, color: "text-accent-green", bg: "bg-accent-green/10" },
  { name: "Sofia", role: "Client Relations", icon: Users, color: "text-orange-400", bg: "bg-orange-400/10" },
]

interface ApprovalStats {
  pending: number
  approved: number
  denied: number
  revised: number
  critical: number
  high: number
  medium: number
  low: number
}

interface ActivityItem {
  id: string
  title: string
  source_agent: string
  status: string
  category: string
  created_at: string
}

export default function MissionControlPage() {
  const [stats, setStats] = useState<ApprovalStats | null>(null)
  const [activity, setActivity] = useState<ActivityItem[]>([])
  const [supabaseConnected, setSupabaseConnected] = useState<boolean | null>(null)
  const [, setLoading] = useState(true)

  useEffect(() => {
    async function fetch() {
      try {
        // Test Supabase connection
        const { error } = await supabase.from("approval_queue").select("id", { head: true, count: "exact" })
        setSupabaseConnected(!error)

        // Fetch approval stats
        const { data: allApprovals } = await supabase
          .from("approval_queue")
          .select("status, priority")

        if (allApprovals) {
          const s: ApprovalStats = {
            pending: 0, approved: 0, denied: 0, revised: 0,
            critical: 0, high: 0, medium: 0, low: 0,
          }
          allApprovals.forEach((a) => {
            if (a.status === "pending") s.pending++
            else if (a.status === "approved") s.approved++
            else if (a.status === "denied") s.denied++
            else if (a.status === "revision_requested") s.revised++

            if (a.priority === "critical") s.critical++
            else if (a.priority === "high") s.high++
            else if (a.priority === "medium") s.medium++
            else if (a.priority === "low") s.low++
          })
          setStats(s)
        }

        // Fetch recent activity
        const { data: recentActivity } = await supabase
          .from("approval_queue")
          .select("id, title, source_agent, status, category, created_at")
          .order("created_at", { ascending: false })
          .limit(20)

        setActivity((recentActivity as ActivityItem[]) || [])
      } catch (err) {
        console.error("Error:", err)
        setSupabaseConnected(false)
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [])

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Radio className="h-6 w-6 text-gold" />
        <h1 className="font-serif text-2xl font-semibold">Mission Control</h1>
      </div>

      {/* Agent Status Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {agents.map((agent) => (
          <Card key={agent.name} className="relative">
            <div className="flex items-start gap-4">
              <div className={`w-10 h-10 rounded-lg ${agent.bg} flex items-center justify-center flex-shrink-0`}>
                <agent.icon className={`h-5 w-5 ${agent.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-text-primary">{agent.name}</h3>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-text-dim animate-pulse" />
                    <span className="text-[10px] text-text-dim">Awaiting activation</span>
                  </div>
                </div>
                <p className="text-xs text-text-dim">{agent.role}</p>
                <div className="flex gap-4 mt-2 text-xs text-text-dim">
                  <span>Tasks today: —</span>
                  <span>In queue: —</span>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Priority Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Approval Queue by Priority</CardTitle>
          </CardHeader>
          <CardContent>
            {stats ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 rounded bg-accent-red/10">
                  <p className="text-2xl font-mono font-semibold text-accent-red">{stats.critical}</p>
                  <p className="text-xs text-text-dim uppercase">Critical</p>
                </div>
                <div className="text-center p-3 rounded bg-accent-amber/10">
                  <p className="text-2xl font-mono font-semibold text-accent-amber">{stats.high}</p>
                  <p className="text-xs text-text-dim uppercase">High</p>
                </div>
                <div className="text-center p-3 rounded bg-accent-blue/10">
                  <p className="text-2xl font-mono font-semibold text-accent-blue">{stats.medium}</p>
                  <p className="text-xs text-text-dim uppercase">Medium</p>
                </div>
                <div className="text-center p-3 rounded bg-surface">
                  <p className="text-2xl font-mono font-semibold text-text-dim">{stats.low}</p>
                  <p className="text-xs text-text-dim uppercase">Low</p>
                </div>
              </div>
            ) : (
              <div className="skeleton h-32 w-full" />
            )}
          </CardContent>
        </Card>

        {/* Status Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Approval Queue by Status</CardTitle>
          </CardHeader>
          <CardContent>
            {stats ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 rounded bg-accent-amber/10">
                  <p className="text-2xl font-mono font-semibold text-accent-amber">{stats.pending}</p>
                  <p className="text-xs text-text-dim uppercase">Pending</p>
                </div>
                <div className="text-center p-3 rounded bg-accent-green/10">
                  <p className="text-2xl font-mono font-semibold text-accent-green">{stats.approved}</p>
                  <p className="text-xs text-text-dim uppercase">Approved</p>
                </div>
                <div className="text-center p-3 rounded bg-accent-red/10">
                  <p className="text-2xl font-mono font-semibold text-accent-red">{stats.denied}</p>
                  <p className="text-xs text-text-dim uppercase">Denied</p>
                </div>
                <div className="text-center p-3 rounded bg-accent-purple/10">
                  <p className="text-2xl font-mono font-semibold text-accent-purple">{stats.revised}</p>
                  <p className="text-xs text-text-dim uppercase">Revised</p>
                </div>
              </div>
            ) : (
              <div className="skeleton h-32 w-full" />
            )}
          </CardContent>
        </Card>
      </div>

      {/* System Health + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Health */}
        <Card>
          <CardHeader>
            <CardTitle>System Health</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-dim">Supabase</span>
              <div className="flex items-center gap-2">
                {supabaseConnected ? (
                  <>
                    <Wifi className="h-4 w-4 text-accent-green" />
                    <span className="text-sm text-accent-green">Connected</span>
                  </>
                ) : supabaseConnected === false ? (
                  <>
                    <WifiOff className="h-4 w-4 text-accent-red" />
                    <span className="text-sm text-accent-red">Disconnected</span>
                  </>
                ) : (
                  <span className="text-sm text-text-dim">Checking...</span>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-dim">Last Webhook</span>
              <span className="text-sm text-text-dim">—</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-dim">API Usage</span>
              <span className="text-sm text-text-dim">—</span>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity Feed */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {activity.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-2 px-3 rounded hover:bg-surface transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-text-primary truncate">{item.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-text-dim">{item.source_agent}</span>
                      <Badge className={`text-[10px] ${getStatusColor(item.status)}`}>{item.status}</Badge>
                    </div>
                  </div>
                  <span className="text-xs text-text-dim ml-4 flex-shrink-0">{timeAgo(item.created_at)}</span>
                </div>
              ))}
              {activity.length === 0 && (
                <p className="text-sm text-text-dim text-center py-4">No recent activity</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
