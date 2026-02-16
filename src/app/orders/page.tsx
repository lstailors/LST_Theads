"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/data-table"
import { Pagination } from "@/components/ui/pagination"
import { TableSkeleton } from "@/components/ui/skeleton"
import { getStatusColor, getPriorityColor, formatCurrency, formatDate } from "@/lib/utils"
import { NewOrderForm } from "@/components/forms/new-order-form"
import { Search, Plus } from "lucide-react"

interface Order {
  id: string
  order_display_id: string
  status: string
  priority: string
  order_total: number
  expected_delivery: string | null
  created_at: string
  source_channel: string | null
  customers: { full_name: string } | null
}

const PAGE_SIZE = 25

export default function OrdersPage() {
  const router = useRouter()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [priorityFilter, setPriorityFilter] = useState("")
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [showNewOrder, setShowNewOrder] = useState(false)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      let query = supabase
        .from("orders")
        .select("id, order_display_id, status, priority, order_total, expected_delivery, created_at, source_channel, customers(full_name)", { count: "exact" })
        .order("created_at", { ascending: false })
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

      if (search) {
        query = query.or(`order_display_id.ilike.%${search}%`)
      }
      if (statusFilter) {
        query = query.eq("status", statusFilter)
      }
      if (priorityFilter) {
        query = query.eq("priority", priorityFilter)
      }

      const { data, count } = await query
      setOrders((data as unknown as Order[]) || [])
      setTotalCount(count || 0)
    } catch (err) {
      console.error("Error fetching orders:", err)
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, priorityFilter, page])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const columns = [
    {
      key: "order_display_id",
      header: "Order #",
      render: (o: Order) => <span className="font-mono text-gold">{o.order_display_id}</span>,
    },
    {
      key: "customer",
      header: "Customer",
      render: (o: Order) => o.customers?.full_name || "—",
    },
    {
      key: "created_at",
      header: "Date",
      className: "hidden md:table-cell",
      render: (o: Order) => <span className="font-mono text-xs">{formatDate(o.created_at)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (o: Order) => <Badge className={getStatusColor(o.status)}>{o.status}</Badge>,
    },
    {
      key: "priority",
      header: "Priority",
      className: "hidden sm:table-cell",
      render: (o: Order) => o.priority ? <Badge className={getPriorityColor(o.priority)}>{o.priority}</Badge> : "—",
    },
    {
      key: "order_total",
      header: "Total",
      render: (o: Order) => <span className="font-mono">{formatCurrency(o.order_total)}</span>,
    },
    {
      key: "expected_delivery",
      header: "Expected",
      className: "hidden lg:table-cell",
      render: (o: Order) => <span className="font-mono text-xs">{formatDate(o.expected_delivery)}</span>,
    },
  ]

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <h1 className="font-serif text-2xl font-semibold">Orders</h1>
        <Button variant="gold" size="sm" onClick={() => setShowNewOrder(true)}>
          <Plus className="h-4 w-4 mr-2" /> New Order
        </Button>
      </div>

      <Card className="mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-dim" />
            <Input
              placeholder="Search order #..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="">All Statuses</option>
            <option value="New">New</option>
            <option value="In Progress">In Progress</option>
            <option value="Pending">Pending</option>
            <option value="Complete">Complete</option>
            <option value="Cancelled">Cancelled</option>
          </Select>
          <Select value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(1) }}>
            <option value="">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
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
            <DataTable
              columns={columns}
              data={orders}
              onRowClick={(o) => router.push(`/orders/${o.id}`)}
            />
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Card>

      <p className="text-xs text-text-dim mt-3">{totalCount.toLocaleString()} orders total</p>

      <NewOrderForm
        open={showNewOrder}
        onClose={() => setShowNewOrder(false)}
        onCreated={fetchOrders}
      />
    </div>
  )
}
