"use client"

import { useEffect, useState, useCallback } from "react"
import { supabase } from "@/lib/supabase"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs } from "@/components/ui/tabs"
import { DataTable } from "@/components/ui/data-table"
import { Pagination } from "@/components/ui/pagination"
import { TableSkeleton, MetricCardSkeleton } from "@/components/ui/skeleton"
import { getStatusColor, formatCurrency, formatDate } from "@/lib/utils"

interface Invoice {
  id: string
  invoice_display_id: string
  invoice_type: string | null
  subtotal: number | null
  tax: number | null
  total: number | null
  status: string
  created_at: string
  customers: { full_name: string } | null
}

interface Expense {
  id: string
  date: string
  category: string | null
  amount: number | null
  payment_method: string | null
  receipt_path: string | null
  suppliers: { company_name: string } | null
}

interface SummaryMetrics {
  revenueMTD: number
  expensesMTD: number
  grossMargin: number
  outstandingAR: number
}

const PAGE_SIZE = 25

export default function FinancialsPage() {
  const [activeTab, setActiveTab] = useState("invoices")
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [metrics, setMetrics] = useState<SummaryMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      if (activeTab === "invoices") {
        const { data, count } = await supabase
          .from("invoices")
          .select("id, invoice_display_id, invoice_type, subtotal, tax, total, status, created_at, customers(full_name)", { count: "exact" })
          .order("created_at", { ascending: false })
          .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

        setInvoices((data as unknown as Invoice[]) || [])
        setTotalCount(count || 0)
      } else {
        const { data, count } = await supabase
          .from("expenses")
          .select("id, date, category, amount, payment_method, receipt_path, suppliers(company_name)", { count: "exact" })
          .order("date", { ascending: false })
          .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

        setExpenses((data as unknown as Expense[]) || [])
        setTotalCount(count || 0)
      }
    } catch (err) {
      console.error("Error fetching financials:", err)
    } finally {
      setLoading(false)
    }
  }, [activeTab, page])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    async function fetchMetrics() {
      const now = new Date()
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

      const [invoicesRes, expensesRes, arRes] = await Promise.all([
        supabase
          .from("invoices")
          .select("total")
          .gte("created_at", startOfMonth)
          .eq("status", "paid"),
        supabase
          .from("expenses")
          .select("amount")
          .gte("date", startOfMonth.split("T")[0]),
        supabase
          .from("invoices")
          .select("total")
          .in("status", ["sent", "pending", "overdue"]),
      ])

      const revenue = invoicesRes.data?.reduce((s, i) => s + (i.total || 0), 0) || 0
      const exp = expensesRes.data?.reduce((s, e) => s + (e.amount || 0), 0) || 0
      const ar = arRes.data?.reduce((s, i) => s + (i.total || 0), 0) || 0

      setMetrics({
        revenueMTD: revenue,
        expensesMTD: exp,
        grossMargin: revenue - exp,
        outstandingAR: ar,
      })
    }
    fetchMetrics()
  }, [])

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const invoiceColumns = [
    {
      key: "invoice_display_id",
      header: "Invoice #",
      render: (i: Invoice) => <span className="font-mono text-gold">{i.invoice_display_id}</span>,
    },
    {
      key: "customer",
      header: "Customer",
      render: (i: Invoice) => i.customers?.full_name || "—",
    },
    {
      key: "invoice_type",
      header: "Type",
      className: "hidden md:table-cell",
      render: (i: Invoice) => i.invoice_type || "—",
    },
    {
      key: "subtotal",
      header: "Subtotal",
      className: "hidden lg:table-cell",
      render: (i: Invoice) => <span className="font-mono">{formatCurrency(i.subtotal)}</span>,
    },
    {
      key: "tax",
      header: "Tax",
      className: "hidden lg:table-cell",
      render: (i: Invoice) => <span className="font-mono">{formatCurrency(i.tax)}</span>,
    },
    {
      key: "total",
      header: "Total",
      render: (i: Invoice) => <span className="font-mono font-semibold">{formatCurrency(i.total)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (i: Invoice) => <Badge className={getStatusColor(i.status)}>{i.status}</Badge>,
    },
    {
      key: "created_at",
      header: "Date",
      className: "hidden md:table-cell",
      render: (i: Invoice) => <span className="font-mono text-xs">{formatDate(i.created_at)}</span>,
    },
  ]

  const expenseColumns = [
    {
      key: "date",
      header: "Date",
      render: (e: Expense) => <span className="font-mono text-xs">{formatDate(e.date)}</span>,
    },
    {
      key: "supplier",
      header: "Supplier",
      render: (e: Expense) => e.suppliers?.company_name || "—",
    },
    {
      key: "category",
      header: "Category",
      render: (e: Expense) => e.category ? <Badge className="bg-surface text-text-dim">{e.category}</Badge> : "—",
    },
    {
      key: "amount",
      header: "Amount",
      render: (e: Expense) => <span className="font-mono font-semibold text-accent-red">{formatCurrency(e.amount)}</span>,
    },
    {
      key: "payment_method",
      header: "Method",
      className: "hidden md:table-cell",
      render: (e: Expense) => e.payment_method || "—",
    },
  ]

  const tabs = [
    { label: "Invoices", value: "invoices" },
    { label: "Expenses", value: "expenses" },
  ]

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold mb-6">Invoices & Payments</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {metrics ? (
          <>
            <Card>
              <p className="text-xs text-text-dim uppercase tracking-wider mb-1">Revenue MTD</p>
              <p className="text-2xl font-mono font-semibold text-accent-green">{formatCurrency(metrics.revenueMTD)}</p>
            </Card>
            <Card>
              <p className="text-xs text-text-dim uppercase tracking-wider mb-1">Expenses MTD</p>
              <p className="text-2xl font-mono font-semibold text-accent-red">{formatCurrency(metrics.expensesMTD)}</p>
            </Card>
            <Card>
              <p className="text-xs text-text-dim uppercase tracking-wider mb-1">Gross Margin</p>
              <p className={`text-2xl font-mono font-semibold ${metrics.grossMargin >= 0 ? "text-accent-green" : "text-accent-red"}`}>
                {formatCurrency(metrics.grossMargin)}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-text-dim uppercase tracking-wider mb-1">Outstanding AR</p>
              <p className="text-2xl font-mono font-semibold text-accent-amber">{formatCurrency(metrics.outstandingAR)}</p>
            </Card>
          </>
        ) : (
          [1, 2, 3, 4].map((i) => <MetricCardSkeleton key={i} />)
        )}
      </div>

      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={(v) => { setActiveTab(v); setPage(1) }}
      />

      <Card className="overflow-hidden p-0 mt-4">
        {loading ? (
          <div className="p-5">
            <TableSkeleton rows={10} cols={6} />
          </div>
        ) : (
          <>
            {activeTab === "invoices" ? (
              <DataTable columns={invoiceColumns} data={invoices} />
            ) : (
              <DataTable columns={expenseColumns} data={expenses} />
            )}
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  )
}
