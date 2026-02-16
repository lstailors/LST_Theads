"use client"

import { useEffect, useState, useCallback } from "react"
import { supabase } from "@/lib/supabase"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select } from "@/components/ui/select"
import { DataTable } from "@/components/ui/data-table"
import { Pagination } from "@/components/ui/pagination"
import { TableSkeleton } from "@/components/ui/skeleton"
import { getStatusColor, formatDateTime } from "@/lib/utils"
import { Activity } from "lucide-react"

interface LogEntry {
  id: string
  source_agent: string
  category: string
  title: string
  status: string
  priority: string
  created_at: string
}

const PAGE_SIZE = 25

export default function AgentLogPage() {
  const [entries, setEntries] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [agentFilter, setAgentFilter] = useState("")
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  const fetchEntries = useCallback(async () => {
    setLoading(true)
    try {
      // Try agent_activity_log first, fall back to approval_queue
      let query = supabase
        .from("approval_queue")
        .select("id, source_agent, category, title, status, priority, created_at", { count: "exact" })
        .order("created_at", { ascending: false })
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

      if (agentFilter) {
        query = query.eq("source_agent", agentFilter)
      }

      const { data, count } = await query
      setEntries((data as LogEntry[]) || [])
      setTotalCount(count || 0)
    } catch (err) {
      console.error("Error fetching agent log:", err)
    } finally {
      setLoading(false)
    }
  }, [agentFilter, page])

  useEffect(() => {
    fetchEntries()
  }, [fetchEntries])

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel("agent-log-changes")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "approval_queue" }, () => {
        fetchEntries()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchEntries])

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const columns = [
    {
      key: "created_at",
      header: "Timestamp",
      render: (e: LogEntry) => <span className="font-mono text-xs text-text-dim">{formatDateTime(e.created_at)}</span>,
    },
    {
      key: "source_agent",
      header: "Agent",
      render: (e: LogEntry) => <span className="text-sm font-medium">{e.source_agent || "—"}</span>,
    },
    {
      key: "category",
      header: "Type",
      className: "hidden sm:table-cell",
      render: (e: LogEntry) => <Badge className="bg-surface text-text-dim">{e.category}</Badge>,
    },
    {
      key: "title",
      header: "Summary",
      render: (e: LogEntry) => <span className="text-sm text-text-primary truncate block max-w-xs">{e.title}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (e: LogEntry) => <Badge className={getStatusColor(e.status)}>{e.status}</Badge>,
    },
  ]

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Activity className="h-6 w-6 text-gold" />
        <h1 className="font-serif text-2xl font-semibold">Agent Activity Log</h1>
      </div>

      <Card className="mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={agentFilter} onChange={(e) => { setAgentFilter(e.target.value); setPage(1) }}>
            <option value="">All Agents</option>
            <option value="Maestro">Maestro</option>
            <option value="Jenny">Jenny</option>
            <option value="Sam">Sam</option>
            <option value="Mia">Mia</option>
            <option value="Tony">Tony</option>
            <option value="Sofia">Sofia</option>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {loading ? (
          <div className="p-5">
            <TableSkeleton rows={10} cols={5} />
          </div>
        ) : (
          <>
            <DataTable columns={columns} data={entries} />
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Card>

      <p className="text-xs text-text-dim mt-3">{totalCount.toLocaleString()} log entries total</p>
    </div>
  )
}
