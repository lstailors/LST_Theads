"use client"

import { useEffect, useState, useCallback } from "react"
import { supabase } from "@/lib/supabase"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { DataTable } from "@/components/ui/data-table"
import { Pagination } from "@/components/ui/pagination"
import { TableSkeleton } from "@/components/ui/skeleton"
import { formatCurrency } from "@/lib/utils"
import { Search } from "lucide-react"

interface Fabric {
  id: string
  fabric_name: string
  mill_brand: string | null
  composition: string | null
  weight_oz: number | null
  color: string | null
  pattern: string | null
  price_per_yard: number | null
  yards_in_stock: number | null
  status: string | null
}

const PAGE_SIZE = 25

export default function FabricsPage() {
  const [fabrics, setFabrics] = useState<Fabric[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [millFilter, setMillFilter] = useState("")
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [mills, setMills] = useState<string[]>([])

  const fetchFabrics = useCallback(async () => {
    setLoading(true)
    try {
      let query = supabase
        .from("fabrics")
        .select("*", { count: "exact" })
        .order("fabric_name", { ascending: true })
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

      if (search) {
        query = query.or(`fabric_name.ilike.%${search}%,composition.ilike.%${search}%,color.ilike.%${search}%`)
      }
      if (millFilter) {
        query = query.eq("mill_brand", millFilter)
      }

      const { data, count } = await query
      setFabrics((data as Fabric[]) || [])
      setTotalCount(count || 0)
    } catch (err) {
      console.error("Error fetching fabrics:", err)
    } finally {
      setLoading(false)
    }
  }, [search, millFilter, page])

  useEffect(() => {
    fetchFabrics()
  }, [fetchFabrics])

  useEffect(() => {
    async function fetchMills() {
      const { data } = await supabase
        .from("fabrics")
        .select("mill_brand")
        .not("mill_brand", "is", null)
      if (data) {
        const unique = Array.from(new Set(data.map((d) => d.mill_brand).filter(Boolean))) as string[]
        setMills(unique.sort())
      }
    }
    fetchMills()
  }, [])

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const columns = [
    {
      key: "fabric_name",
      header: "Name",
      render: (f: Fabric) => <span className="text-text-primary font-medium">{f.fabric_name}</span>,
    },
    {
      key: "mill_brand",
      header: "Mill/Brand",
      className: "hidden md:table-cell",
      render: (f: Fabric) => f.mill_brand || "—",
    },
    {
      key: "composition",
      header: "Composition",
      className: "hidden lg:table-cell",
      render: (f: Fabric) => f.composition || "—",
    },
    {
      key: "weight_oz",
      header: "Weight",
      className: "hidden lg:table-cell",
      render: (f: Fabric) => f.weight_oz ? `${f.weight_oz} oz` : "—",
    },
    {
      key: "color",
      header: "Color",
      render: (f: Fabric) => f.color || "—",
    },
    {
      key: "pattern",
      header: "Pattern",
      className: "hidden sm:table-cell",
      render: (f: Fabric) => f.pattern || "—",
    },
    {
      key: "price_per_yard",
      header: "$/Yard",
      render: (f: Fabric) => <span className="font-mono">{formatCurrency(f.price_per_yard)}</span>,
    },
    {
      key: "yards_in_stock",
      header: "In Stock",
      render: (f: Fabric) => {
        const qty = f.yards_in_stock
        const color = qty && qty > 0 ? "text-accent-green" : "text-accent-red"
        return <span className={`font-mono ${color}`}>{qty != null ? `${qty} yd` : "—"}</span>
      },
    },
  ]

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold mb-6">Fabrics</h1>

      <Card className="mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-dim" />
            <Input
              placeholder="Search name, composition, color..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="pl-9"
            />
          </div>
          <Select value={millFilter} onChange={(e) => { setMillFilter(e.target.value); setPage(1) }}>
            <option value="">All Mills</option>
            {mills.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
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
            <DataTable columns={columns} data={fabrics} />
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Card>

      <p className="text-xs text-text-dim mt-3">{totalCount} fabrics total</p>
    </div>
  )
}
