"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MetricCardSkeleton } from "@/components/ui/skeleton"
import { formatCurrency, getStatusColor, timeAgo } from "@/lib/utils"
import { RevenueChart } from "@/components/charts/revenue-chart"
import Link from "next/link"
import {
  ClipboardList,
  DollarSign,
  CheckSquare,
  AlertTriangle,
} from "lucide-react"

interface Metrics {
  activeOrders: number
  revenueThisMonth: number
  pendingApprovals: number
  overdueOrders: number
}

interface Order {
  id: string
  order_display_id: string
  status: string
  priority: string
  order_total: number
  created_at: string
  customers: { full_name: string } | null
}

interface Approval {
  id: string
  title: string
  category: string
  priority: string
  status: string
  created_at: string
  source_agent: string
}

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [recentOrders, setRecentOrders] = useState<Order[]>([])
  const [pendingApprovals, setPendingApprovals] = useState<Approval[]>([])
  const [ordersByStatus, setOrdersByStatus] = useState<{ status: string; count: number }[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const [activeRes, pendingRes, overdueRes, ordersRes, approvalsRes] =
          await Promise.all([
            supabase
              .from("orders")
              .select("id", { count: "exact", head: true })
              .not("status", "in", '("Complete","Cancelled")'),
            supabase
              .from("approval_queue")
              .select("id", { count: "exact", head: true })
              .eq("status", "pending"),
            supabase
              .from("orders")
              .select("id", { count: "exact", head: true })
              .lt("expected_delivery", new Date().toISOString())
              .not("status", "in", '("Complete","Cancelled")'),
            supabase
              .from("orders")
              .select("id, order_display_id, status, priority, order_total, created_at, customers(full_name)")
              .order("created_at", { ascending: false })
              .limit(10),
            supabase
              .from("approval_queue")
              .select("id, title, category, priority, status, created_at, source_agent")
              .eq("status", "pending")
              .order("created_at", { ascending: false })
              .limit(5),
          ])

        const now = new Date()
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
        const revenueRes = await supabase
          .from("invoices")
          .select("total")
          .gte("created_at", startOfMonth)
          .eq("status", "paid")

        const revenue = revenueRes.data?.reduce((sum, inv) => sum + (inv.total || 0), 0) || 0

        setMetrics({
          activeOrders: activeRes.count || 0,
          revenueThisMonth: revenue,
          pendingApprovals: pendingRes.count || 0,
          overdueOrders: overdueRes.count || 0,
        })

        setRecentOrders((ordersRes.data as unknown as Order[]) || [])
        setPendingApprovals((approvalsRes.data as unknown as Approval[]) || [])

        const allStatusRes = await supabase.from("orders").select("status")
        if (allStatusRes.data) {
          const counts: Record<string, number> = {}
          allStatusRes.data.forEach((o) => {
            counts[o.status] = (counts[o.status] || 0) + 1
          })
          setOrdersByStatus(
            Object.entries(counts)
              .map(([status, count]) => ({ status, count }))
              .sort((a, b) => b.count - a.count)
          )
        }
      } catch (err) {
        console.error("Dashboard fetch error:", err)
      } finally {
        setLoading(false)
      }
    }

    fetchDashboard()
  }, [])

  if (loading) {
    return (
      <div>
        <h1 className="font-serif text-2xl font-semibold mb-6">Dashboard</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <MetricCardSkeleton key={i} />
          ))}
        </div>
      </div>
    )
  }

  const metricCards = [
    {
      label: "Active Orders",
      value: metrics?.activeOrders || 0,
      icon: ClipboardList,
      color: "text-accent-blue",
      format: (v: number) => v.toLocaleString(),
    },
    {
      label: "Revenue This Month",
      value: metrics?.revenueThisMonth || 0,
      icon: DollarSign,
      color: "text-accent-green",
      format: (v: number) => formatCurrency(v),
    },
    {
      label: "Pending Approvals",
      value: metrics?.pendingApprovals || 0,
      icon: CheckSquare,
      color: "text-gold",
      format: (v: number) => v.toLocaleString(),
    },
    {
      label: "Overdue Orders",
      value: metrics?.overdueOrders || 0,
      icon: AlertTriangle,
      color: "text-accent-red",
      format: (v: number) => v.toLocaleString(),
    },
  ]

  const maxStatusCount = Math.max(...ordersByStatus.map((s) => s.count), 1)

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold mb-6">Dashboard</h1>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {metricCards.map((m) => (
          <Card key={m.label}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-text-dim uppercase tracking-wider mb-1">{m.label}</p>
                <p className={`text-2xl font-semibold font-mono ${m.color}`}>{m.format(m.value)}</p>
              </div>
              <m.icon className={`h-5 w-5 ${m.color} opacity-50`} />
            </div>
          </Card>
        ))}
      </div>

      {/* Middle Row: Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
        {ordersByStatus.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Orders by Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {ordersByStatus.slice(0, 8).map((s) => (
                  <div key={s.status} className="flex items-center gap-3">
                    <span className="text-sm text-text-dim w-28 truncate">{s.status}</span>
                    <div className="flex-1 h-5 bg-surface rounded overflow-hidden">
                      <div
                        className="h-full bg-gold/30 rounded transition-all"
                        style={{ width: `${(s.count / maxStatusCount) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-mono text-text-primary w-12 text-right">{s.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend (6 Months)</CardTitle>
          </CardHeader>
          <CardContent>
            <RevenueChart />
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recentOrders.map((order) => (
                <Link
                  key={order.id}
                  href={`/orders/${order.id}`}
                  className="flex items-center justify-between py-2 px-3 rounded hover:bg-surface transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-mono text-gold">{order.order_display_id}</span>
                      <Badge className={getStatusColor(order.status)}>{order.status}</Badge>
                    </div>
                    <p className="text-xs text-text-dim mt-0.5 truncate">
                      {order.customers?.full_name || "Unknown"} · {timeAgo(order.created_at)}
                    </p>
                  </div>
                  <span className="text-sm font-mono text-text-primary ml-4 flex-shrink-0">
                    {formatCurrency(order.order_total)}
                  </span>
                </Link>
              ))}
              {recentOrders.length === 0 && (
                <p className="text-sm text-text-dim text-center py-4">No recent orders</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pending Approvals</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {pendingApprovals.map((a) => (
                <Link
                  key={a.id}
                  href={`/approvals/${a.id}`}
                  className="flex items-center justify-between py-2 px-3 rounded hover:bg-surface transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-text-primary truncate">{a.title}</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <Badge className={getStatusColor(a.priority)}>{a.priority}</Badge>
                      <span className="text-xs text-text-dim">{a.source_agent}</span>
                      <span className="text-xs text-text-dim">· {timeAgo(a.created_at)}</span>
                    </div>
                  </div>
                </Link>
              ))}
              {pendingApprovals.length === 0 && (
                <p className="text-sm text-text-dim text-center py-4">No pending approvals</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
