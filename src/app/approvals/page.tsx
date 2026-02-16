"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select } from "@/components/ui/select"
import { Tabs } from "@/components/ui/tabs"
import { DataTable } from "@/components/ui/data-table"
import { Pagination } from "@/components/ui/pagination"
import { TableSkeleton } from "@/components/ui/skeleton"
import { getStatusColor, timeAgo } from "@/lib/utils"
import { AlertCircle, Clock } from "lucide-react"

interface Approval {
  id: string
  title: string
  category: string
  priority: string
  status: string
  source_agent: string
  created_at: string
  updated_at: string | null
}

const PAGE_SIZE = 25

export default function ApprovalsPage() {
  const router = useRouter()
  const [approvals, setApprovals] = useState<Approval[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("pending")
  const [categoryFilter, setCategoryFilter] = useState("")
  const [priorityFilter, setPriorityFilter] = useState("")
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [pendingCount, setPendingCount] = useState(0)

  const fetchApprovals = useCallback(async () => {
    setLoading(true)
    try {
      let query = supabase
        .from("approval_queue")
        .select("id, title, category, priority, status, source_agent, created_at, updated_at", { count: "exact" })
        .order("created_at", { ascending: false })
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

      if (activeTab === "pending") {
        query = query.eq("status", "pending")
      } else if (activeTab === "awaiting_second") {
        query = query.eq("status", "awaiting_second_approval")
      }

      if (categoryFilter) query = query.eq("category", categoryFilter)
      if (priorityFilter) query = query.eq("priority", priorityFilter)

      const { data, count } = await query
      setApprovals((data as Approval[]) || [])
      setTotalCount(count || 0)

      // Get pending count for tab
      const { count: pCount } = await supabase
        .from("approval_queue")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending")
      setPendingCount(pCount || 0)
    } catch (err) {
      console.error("Error fetching approvals:", err)
    } finally {
      setLoading(false)
    }
  }, [activeTab, categoryFilter, priorityFilter, page])

  useEffect(() => {
    fetchApprovals()
  }, [fetchApprovals])

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel("approval-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "approval_queue" }, () => {
        fetchApprovals()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchApprovals])

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const tabs = [
    { label: "Pending", value: "pending", count: pendingCount },
    { label: "Awaiting Second", value: "awaiting_second" },
    { label: "All", value: "all" },
  ]

  const columns = [
    {
      key: "priority",
      header: "",
      className: "w-8",
      render: (a: Approval) => {
        const colors: Record<string, string> = {
          critical: "text-accent-red",
          high: "text-accent-amber",
          medium: "text-accent-blue",
          low: "text-text-dim",
        }
        return <AlertCircle className={`h-4 w-4 ${colors[a.priority] || "text-text-dim"}`} />
      },
    },
    {
      key: "title",
      header: "Title",
      render: (a: Approval) => <span className="text-text-primary font-medium">{a.title}</span>,
    },
    {
      key: "category",
      header: "Category",
      className: "hidden sm:table-cell",
      render: (a: Approval) => <Badge className="bg-surface text-text-dim">{a.category}</Badge>,
    },
    {
      key: "source_agent",
      header: "Agent",
      className: "hidden md:table-cell",
      render: (a: Approval) => <span className="text-sm">{a.source_agent || "—"}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (a: Approval) => <Badge className={getStatusColor(a.status)}>{a.status}</Badge>,
    },
    {
      key: "time",
      header: "Waiting",
      render: (a: Approval) => (
        <span className="text-xs text-text-dim flex items-center gap-1">
          <Clock className="h-3 w-3" /> {timeAgo(a.created_at)}
        </span>
      ),
    },
  ]

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold mb-6">Approval Queue</h1>

      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={(v) => { setActiveTab(v); setPage(1) }}
      />

      <Card className="my-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1) }}>
            <option value="">All Categories</option>
            <option value="email_draft">Email Draft</option>
            <option value="social_post">Social Post</option>
            <option value="marketing_campaign">Marketing Campaign</option>
            <option value="financial_report">Financial Report</option>
            <option value="client_communication">Client Communication</option>
            <option value="operational_change">Operational Change</option>
          </Select>
          <Select value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(1) }}>
            <option value="">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </Select>
        </div>
      </Card>

      {/* Mobile card layout */}
      <div className="sm:hidden space-y-2">
        {loading ? (
          <div className="p-5"><TableSkeleton rows={5} cols={3} /></div>
        ) : approvals.length === 0 ? (
          <Card><p className="text-sm text-text-dim text-center py-8">No approvals in queue</p></Card>
        ) : (
          approvals.map((a) => {
            const priorityColors: Record<string, string> = {
              critical: "text-accent-red",
              high: "text-accent-amber",
              medium: "text-accent-blue",
              low: "text-text-dim",
            }
            return (
              <Card
                key={a.id}
                className="cursor-pointer hover:border-gold/30 transition-colors"
                onClick={() => router.push(`/approvals/${a.id}`)}
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className={`h-4 w-4 mt-0.5 flex-shrink-0 ${priorityColors[a.priority] || "text-text-dim"}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-text-primary font-medium truncate">{a.title}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge className={getStatusColor(a.status)}>{a.status}</Badge>
                      <Badge className="bg-surface text-text-dim">{a.category}</Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 text-xs text-text-dim">
                      <span>{a.source_agent}</span>
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{timeAgo(a.created_at)}</span>
                    </div>
                  </div>
                </div>
              </Card>
            )
          })
        )}
        {!loading && <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />}
      </div>

      {/* Desktop table layout */}
      <Card className="overflow-hidden p-0 hidden sm:block">
        {loading ? (
          <div className="p-5">
            <TableSkeleton rows={10} cols={5} />
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={approvals}
              onRowClick={(a) => router.push(`/approvals/${a.id}`)}
              emptyMessage="No approvals in queue"
            />
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  )
}
