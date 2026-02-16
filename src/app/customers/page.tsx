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
import { getStatusColor } from "@/lib/utils"
import { NewCustomerForm } from "@/components/forms/new-customer-form"
import { Search, Plus } from "lucide-react"

interface Customer {
  id: string
  customer_number: string
  full_name: string
  company: string | null
  email: string | null
  phone: string | null
  status: string
  vip_tier: string | null
  source_channel: string | null
  order_count?: number
  lifetime_value?: number
}

const PAGE_SIZE = 25

export default function CustomersPage() {
  const router = useRouter()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [vipFilter, setVipFilter] = useState("")
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [showNewCustomer, setShowNewCustomer] = useState(false)

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    try {
      let query = supabase
        .from("customers")
        .select("id, customer_number, full_name, company, email, phone, status, vip_tier, source_channel", { count: "exact" })
        .order("full_name", { ascending: true })
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

      if (search) {
        query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%,company.ilike.%${search}%`)
      }
      if (statusFilter) {
        query = query.eq("status", statusFilter)
      }
      if (vipFilter) {
        query = query.eq("vip_tier", vipFilter)
      }

      const { data, count } = await query
      setCustomers((data as Customer[]) || [])
      setTotalCount(count || 0)
    } catch (err) {
      console.error("Error fetching customers:", err)
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, vipFilter, page])

  useEffect(() => {
    fetchCustomers()
  }, [fetchCustomers])

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const columns = [
    {
      key: "customer_number",
      header: "Customer #",
      className: "font-mono text-gold w-28",
      render: (c: Customer) => <span className="font-mono text-gold">{c.customer_number}</span>,
    },
    {
      key: "full_name",
      header: "Name",
      render: (c: Customer) => <span className="text-text-primary font-medium">{c.full_name}</span>,
    },
    { key: "company", header: "Company", render: (c: Customer) => c.company || "—" },
    { key: "email", header: "Email", className: "hidden md:table-cell" },
    { key: "phone", header: "Phone", className: "hidden lg:table-cell" },
    {
      key: "status",
      header: "Status",
      render: (c: Customer) => c.status ? <Badge className={getStatusColor(c.status)}>{c.status}</Badge> : "—",
    },
    {
      key: "vip_tier",
      header: "VIP Tier",
      className: "hidden lg:table-cell",
      render: (c: Customer) => c.vip_tier ? <Badge className={getStatusColor(c.vip_tier)}>{c.vip_tier}</Badge> : "—",
    },
  ]

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <h1 className="font-serif text-2xl font-semibold">Customers</h1>
        <Button variant="gold" size="sm" onClick={() => setShowNewCustomer(true)}>
          <Plus className="h-4 w-4 mr-2" /> New Customer
        </Button>
      </div>

      <Card className="mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-dim" />
            <Input
              placeholder="Search name, email, phone, company..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="VIP">VIP</option>
            <option value="Ambassador Circle">Ambassador Circle</option>
            <option value="Prospect">Prospect</option>
            <option value="Lapsed">Lapsed</option>
          </Select>
          <Select value={vipFilter} onChange={(e) => { setVipFilter(e.target.value); setPage(1) }}>
            <option value="">All VIP Tiers</option>
            <option value="Gold">Gold</option>
            <option value="Silver">Silver</option>
            <option value="Bronze">Bronze</option>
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
              data={customers}
              onRowClick={(c) => router.push(`/customers/${c.id}`)}
            />
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Card>

      <p className="text-xs text-text-dim mt-3">{totalCount.toLocaleString()} customers total</p>

      <NewCustomerForm
        open={showNewCustomer}
        onClose={() => setShowNewCustomer(false)}
        onCreated={fetchCustomers}
      />
    </div>
  )
}
