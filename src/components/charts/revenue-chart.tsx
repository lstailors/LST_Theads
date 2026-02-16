"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { formatCurrency } from "@/lib/utils"
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts"

interface MonthData {
  month: string
  revenue: number
}

export function RevenueChart() {
  const [data, setData] = useState<MonthData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchRevenue() {
      try {
        // Get last 6 months
        const months: MonthData[] = []
        const now = new Date()

        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
          const start = d.toISOString()
          const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59).toISOString()

          const { data: invoices } = await supabase
            .from("invoices")
            .select("total")
            .gte("created_at", start)
            .lte("created_at", end)
            .eq("status", "paid")

          const revenue = invoices?.reduce((sum, inv) => sum + (inv.total || 0), 0) || 0

          months.push({
            month: d.toLocaleString("en-US", { month: "short", year: "2-digit" }),
            revenue,
          })
        }

        setData(months)
      } catch (err) {
        console.error("Error fetching revenue trend:", err)
      } finally {
        setLoading(false)
      }
    }

    fetchRevenue()
  }, [])

  if (loading) {
    return <div className="skeleton h-64 w-full rounded" />
  }

  if (data.every((d) => d.revenue === 0)) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-text-dim">
        No revenue data available
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#252B3B" />
        <XAxis
          dataKey="month"
          tick={{ fill: "#7A7568", fontSize: 12 }}
          axisLine={{ stroke: "#252B3B" }}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: "#7A7568", fontSize: 12 }}
          axisLine={{ stroke: "#252B3B" }}
          tickLine={false}
          tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "#1A1F2B",
            border: "1px solid #252B3B",
            borderRadius: "8px",
            color: "#E8E4DC",
            fontSize: "13px",
          }}
          formatter={(value: number) => [formatCurrency(value), "Revenue"]}
          labelStyle={{ color: "#7A7568" }}
        />
        <Line
          type="monotone"
          dataKey="revenue"
          stroke="#34D399"
          strokeWidth={2}
          dot={{ fill: "#34D399", r: 4 }}
          activeDot={{ fill: "#6EE7B7", r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
