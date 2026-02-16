"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { DataTable } from "@/components/ui/data-table"
import { Pagination } from "@/components/ui/pagination"
import { TableSkeleton } from "@/components/ui/skeleton"
import { getStatusColor, formatCurrency } from "@/lib/utils"
import { Search } from "lucide-react"

interface Garment {
  id: string
  garment_number: string
  garment_type: string
  construction: string | null
  status: string
  price: number
  order_id: string
  orders: { order_display_id: string; customers: { full_name: string } | null } | null
  fabrics: { fabric_name: string } | null
}

const PAGE_SIZE = 25

export default function GarmentsPage() {
  const router = useRouter()
  const [garments, setGarments] = useState<Garment[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [typeFilter, setTypeFilter] = useState("")
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [garmentTypes, setGarmentTypes] = useState<string[]>([])

  const fetchGarments = useCallback(async () => {
    setLoading(true)
    try {
      let query = supabase
        .from("garments")
        .select(
          "id, garment_number, garment_type, construction, status, price, order_id, orders(order_display_id, customers(full_name)), fabrics(fabric_name)",
          { count: "exact" }
        )
        .order("garment_number", { ascending: false })
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

      if (search) {
        query = query.or(`garment_number.ilike.%${search}%,garment_type.ilike.%${search}%`)
      }
      if (statusFilter) {
        query = query.eq("status", statusFilter)
      }
      if (typeFilter) {
        query = query.eq("garment_type", typeFilter)
      }

      const { data, count } = await query
      setGarments((data as unknown as Garment[]) || [])
      setTotalCount(count || 0)
    } catch (err) {
      console.error("Error fetching garments:", err)
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, typeFilter, page])

  useEffect(() => {
    fetchGarments()
  }, [fetchGarments])

  useEffect(() => {
    async function fetchTypes() {
      const { data } = await supabase
        .from("garments")
        .select("garment_type")
        .not("garment_type", "is", null)
      if (data) {
        const unique = Array.from(new Set(data.map((d) => d.garment_type).filter(Boolean))) as string[]
        setGarmentTypes(unique.sort())
      }
    }
    fetchTypes()
  }, [])

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const columns = [
    {
      key: "garment_number",
      header: "Garment #",
      render: (g: Garment) => <span className="font-mono text-gold">{g.garment_number}</span>,
    },
    {
      key: "garment_type",
      header: "Type",
      render: (g: Garment) => <span className="text-text-primary font-medium">{g.garment_type}</span>,
    },
    {
      key: "construction",
      header: "Construction",
      className: "hidden md:table-cell",
      render: (g: Garment) => g.construction || "—",
    },
    {
      key: "customer",
      header: "Customer",
      className: "hidden sm:table-cell",
      render: (g: Garment) => g.orders?.customers?.full_name || "—",
    },
    {
      key: "order",
      header: "Order",
      className: "hidden lg:table-cell",
      render: (g: Garment) => (
        <span className="font-mono text-xs text-text-dim">{g.orders?.order_display_id || "—"}</span>
      ),
    },
    {
      key: "fabric",
      header: "Fabric",
      className: "hidden lg:table-cell",
      render: (g: Garment) => (
        <span className="text-xs text-text-dim truncate block max-w-[120px]">{g.fabrics?.fabric_name || "—"}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (g: Garment) => <Badge className={getStatusColor(g.status)}>{g.status}</Badge>,
    },
    {
      key: "price",
      header: "Price",
      render: (g: Garment) => <span className="font-mono">{formatCurrency(g.price)}</span>,
    },
  ]

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold mb-6">Garments</h1>

      <Card className="mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-dim" />
            <Input
              placeholder="Search garment # or type..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="pl-9"
            />
          </div>
          <Select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}>
            <option value="">All Types</option>
            {garmentTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </Select>
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="">All Statuses</option>
            <option value="New">New</option>
            <option value="In Progress">In Progress</option>
            <option value="Complete">Complete</option>
            <option value="Cancelled">Cancelled</option>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {loading ? (
          <div className="p-5">
            <TableSkeleton rows={10} cols={7} />
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={garments}
              onRowClick={(g) => router.push(`/orders/${g.order_id}`)}
            />
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Card>

      <p className="text-xs text-text-dim mt-3">{totalCount.toLocaleString()} garments total</p>
    </div>
  )
}
