"use client"

import { useEffect, useState, useCallback } from "react"
import { supabase } from "@/lib/supabase"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { DataTable } from "@/components/ui/data-table"
import { Pagination } from "@/components/ui/pagination"
import { TableSkeleton } from "@/components/ui/skeleton"
import { getStatusColor, formatDate } from "@/lib/utils"
import { Search, AlertTriangle, Truck } from "lucide-react"

interface MfgOrder {
  id: string
  mfg_order_number: string
  status: string
  expected_ship_date: string | null
  tracking_number: string | null
  created_at: string
  orders: {
    id: string
    order_display_id: string
    customers: { full_name: string } | null
  } | null
  manufacturers: { company_name: string } | null
}

const PAGE_SIZE = 25

export default function ManufacturingPage() {
  const [mfgOrders, setMfgOrders] = useState<MfgOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [overdueCount, setOverdueCount] = useState(0)
  const [shippingThisWeek, setShippingThisWeek] = useState(0)

  const fetchMfgOrders = useCallback(async () => {
    setLoading(true)
    try {
      let query = supabase
        .from("mfg_orders")
        .select(
          "id, mfg_order_number, status, expected_ship_date, tracking_number, created_at, orders(id, order_display_id, customers(full_name)), manufacturers(company_name)",
          { count: "exact" }
        )
        .order("created_at", { ascending: false })
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

      if (search) {
        query = query.ilike("mfg_order_number", `%${search}%`)
      }
      if (statusFilter) {
        query = query.eq("status", statusFilter)
      }

      const { data, count } = await query
      setMfgOrders((data as unknown as MfgOrder[]) || [])
      setTotalCount(count || 0)

      // Fetch alert counts
      const now = new Date()
      const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

      const [overdueRes, shippingRes] = await Promise.all([
        supabase
          .from("mfg_orders")
          .select("id", { count: "exact", head: true })
          .lt("expected_ship_date", now.toISOString())
          .not("status", "in", '("Complete","Delivered","Shipped")'),
        supabase
          .from("mfg_orders")
          .select("id", { count: "exact", head: true })
          .gte("expected_ship_date", now.toISOString())
          .lte("expected_ship_date", weekFromNow.toISOString()),
      ])

      setOverdueCount(overdueRes.count || 0)
      setShippingThisWeek(shippingRes.count || 0)
    } catch (err) {
      console.error("Error fetching mfg orders:", err)
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, page])

  useEffect(() => {
    fetchMfgOrders()
  }, [fetchMfgOrders])

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const columns = [
    {
      key: "mfg_order_number",
      header: "Mfg Order #",
      render: (m: MfgOrder) => <span className="font-mono text-gold">{m.mfg_order_number}</span>,
    },
    {
      key: "customer",
      header: "Customer",
      render: (m: MfgOrder) => m.orders?.customers?.full_name || "—",
    },
    {
      key: "status",
      header: "Status",
      render: (m: MfgOrder) => <Badge className={getStatusColor(m.status)}>{m.status}</Badge>,
    },
    {
      key: "factory",
      header: "Factory",
      className: "hidden md:table-cell",
      render: (m: MfgOrder) => m.manufacturers?.company_name || "—",
    },
    {
      key: "expected_ship_date",
      header: "Expected Ship",
      render: (m: MfgOrder) => {
        const isOverdue = m.expected_ship_date && new Date(m.expected_ship_date) < new Date() && !["Complete", "Delivered", "Shipped"].includes(m.status)
        return (
          <span className={`font-mono text-xs ${isOverdue ? "text-accent-red font-semibold" : ""}`}>
            {formatDate(m.expected_ship_date)}
          </span>
        )
      },
    },
    {
      key: "tracking_number",
      header: "Tracking",
      className: "hidden lg:table-cell",
      render: (m: MfgOrder) => m.tracking_number ? (
        <span className="font-mono text-xs text-accent-purple">{m.tracking_number}</span>
      ) : "—",
    },
    {
      key: "days",
      header: "Days",
      className: "hidden lg:table-cell",
      render: (m: MfgOrder) => {
        const days = Math.floor((Date.now() - new Date(m.created_at).getTime()) / (1000 * 60 * 60 * 24))
        return <span className="font-mono text-xs">{days}d</span>
      },
    },
  ]

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold mb-6">Manufacturing</h1>

      {/* Alert Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <Card className={overdueCount > 0 ? "border-accent-red/50" : ""}>
          <div className="flex items-center gap-3">
            <AlertTriangle className={`h-5 w-5 ${overdueCount > 0 ? "text-accent-red" : "text-text-dim"}`} />
            <div>
              <p className="text-xs text-text-dim uppercase">Overdue Orders</p>
              <p className={`text-xl font-mono font-semibold ${overdueCount > 0 ? "text-accent-red" : "text-text-primary"}`}>
                {overdueCount}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <Truck className="h-5 w-5 text-accent-purple" />
            <div>
              <p className="text-xs text-text-dim uppercase">Shipping This Week</p>
              <p className="text-xl font-mono font-semibold text-accent-purple">{shippingThisWeek}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-dim" />
            <Input
              placeholder="Search mfg order #..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="">All Statuses</option>
            <option value="Ordered">Ordered</option>
            <option value="Pattern Draft">Pattern Draft</option>
            <option value="Cutting">Cutting</option>
            <option value="Sewing">Sewing</option>
            <option value="In Production">In Production</option>
            <option value="Waiting Fabric">Waiting Fabric</option>
            <option value="Shipped">Shipped</option>
            <option value="In Transit">In Transit</option>
            <option value="Delivered">Delivered</option>
            <option value="Complete">Complete</option>
            <option value="Delayed">Delayed</option>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {loading ? (
          <div className="p-5">
            <TableSkeleton rows={10} cols={6} />
          </div>
        ) : (
          <>
            <DataTable columns={columns} data={mfgOrders} />
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Card>

      <p className="text-xs text-text-dim mt-3">{totalCount.toLocaleString()} manufacturing orders total</p>
    </div>
  )
}
