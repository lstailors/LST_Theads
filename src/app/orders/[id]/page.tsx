"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { supabase } from "@/lib/supabase"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCurrency, formatDate, getStatusColor } from "@/lib/utils"
import { ArrowLeft } from "lucide-react"

interface Order {
  id: string
  order_display_id: string
  status: string
  priority: string
  order_total: number
  deposit_amount: number | null
  expected_delivery: string | null
  special_instructions: string | null
  source_channel: string | null
  created_at: string
  customer_id: string
  customers: { id: string; full_name: string; email: string; phone: string } | null
}

interface Garment {
  id: string
  garment_number: string
  garment_type: string
  construction: string | null
  status: string
  price: number
  fabrics: { fabric_name: string } | null
}

interface MfgOrder {
  id: string
  mfg_order_number: string
  status: string
  expected_ship_date: string | null
  tracking_number: string | null
  manufacturers: { company_name: string } | null
}

interface Fitting {
  id: string
  fitting_type: string
  scheduled_at: string | null
  status: string
  staff: { name: string } | null
}

export default function OrderDetailPage() {
  const params = useParams()
  const [order, setOrder] = useState<Order | null>(null)
  const [garments, setGarments] = useState<Garment[]>([])
  const [mfgOrders, setMfgOrders] = useState<MfgOrder[]>([])
  const [fittings, setFittings] = useState<Fitting[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetch() {
      try {
        const [orderRes, garmentsRes, mfgRes, fittingsRes] = await Promise.all([
          supabase
            .from("orders")
            .select("*, customers(id, full_name, email, phone)")
            .eq("id", params.id)
            .single(),
          supabase
            .from("garments")
            .select("id, garment_number, garment_type, construction, status, price, fabrics(fabric_name)")
            .eq("order_id", params.id),
          supabase
            .from("mfg_orders")
            .select("id, mfg_order_number, status, expected_ship_date, tracking_number, manufacturers(company_name)")
            .eq("order_id", params.id),
          supabase
            .from("fittings")
            .select("id, fitting_type, scheduled_at, status, staff(name)")
            .eq("order_id", params.id)
            .order("scheduled_at", { ascending: false }),
        ])

        setOrder(orderRes.data as unknown as Order)
        setGarments((garmentsRes.data as unknown as Garment[]) || [])
        setMfgOrders((mfgRes.data as unknown as MfgOrder[]) || [])
        setFittings((fittingsRes.data as unknown as Fitting[]) || [])
      } catch (err) {
        console.error("Error fetching order:", err)
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [params.id])

  if (loading) {
    return (
      <div>
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!order) {
    return <div className="text-text-dim">Order not found</div>
  }

  const balance = (order.order_total || 0) - (order.deposit_amount || 0)

  return (
    <div>
      <Link href="/orders" className="inline-flex items-center text-sm text-text-dim hover:text-text-primary mb-4">
        <ArrowLeft className="h-4 w-4 mr-1" /> Back to Orders
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold">{order.order_display_id}</h1>
          <p className="text-sm text-text-dim">{formatDate(order.created_at)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={getStatusColor(order.status)}>{order.status}</Badge>
          {order.priority && <Badge className={getStatusColor(order.priority)}>{order.priority}</Badge>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Garments */}
          <Card>
            <CardHeader>
              <CardTitle>Garments ({garments.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {garments.length === 0 ? (
                <p className="text-sm text-text-dim">No garments</p>
              ) : (
                <div className="space-y-2">
                  {garments.map((g) => (
                    <div key={g.id} className="flex items-center justify-between py-2 px-3 rounded bg-surface/50">
                      <div>
                        <span className="text-sm font-mono text-text-primary">{g.garment_number}</span>
                        <span className="text-sm text-text-dim ml-2">{g.garment_type}</span>
                        {g.construction && <span className="text-xs text-text-dim ml-2">({g.construction})</span>}
                        {g.fabrics?.fabric_name && (
                          <span className="text-xs text-text-dim ml-2">· {g.fabrics.fabric_name}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className={getStatusColor(g.status)}>{g.status}</Badge>
                        <span className="text-sm font-mono">{formatCurrency(g.price)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Manufacturing */}
          <Card>
            <CardHeader>
              <CardTitle>Manufacturing ({mfgOrders.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {mfgOrders.length === 0 ? (
                <p className="text-sm text-text-dim">No manufacturing orders</p>
              ) : (
                <div className="space-y-2">
                  {mfgOrders.map((m) => (
                    <div key={m.id} className="flex items-center justify-between py-2 px-3 rounded bg-surface/50">
                      <div>
                        <span className="text-sm font-mono text-text-primary">{m.mfg_order_number}</span>
                        <span className="text-sm text-text-dim ml-2">{m.manufacturers?.company_name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className={getStatusColor(m.status)}>{m.status}</Badge>
                        {m.expected_ship_date && (
                          <span className="text-xs font-mono text-text-dim">Ship: {formatDate(m.expected_ship_date)}</span>
                        )}
                        {m.tracking_number && (
                          <span className="text-xs font-mono text-accent-purple">{m.tracking_number}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Fittings */}
          {fittings.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Fittings ({fittings.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {fittings.map((f) => (
                    <div key={f.id} className="flex items-center justify-between py-2 px-3 rounded bg-surface/50">
                      <div>
                        <span className="text-sm text-text-primary">{f.fitting_type}</span>
                        {f.staff?.name && <span className="text-xs text-text-dim ml-2">with {f.staff.name}</span>}
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className={getStatusColor(f.status)}>{f.status}</Badge>
                        <span className="text-xs font-mono text-text-dim">{formatDate(f.scheduled_at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Summary */}
        <div className="space-y-6">
          {/* Customer */}
          {order.customers && (
            <Card>
              <CardHeader>
                <CardTitle>Customer</CardTitle>
              </CardHeader>
              <CardContent>
                <Link href={`/customers/${order.customer_id}`} className="text-gold hover:text-gold-bright font-medium">
                  {order.customers.full_name}
                </Link>
                {order.customers.email && <p className="text-sm text-text-dim mt-1">{order.customers.email}</p>}
                {order.customers.phone && <p className="text-sm text-text-dim">{order.customers.phone}</p>}
              </CardContent>
            </Card>
          )}

          {/* Order Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-text-dim">Order Total</span>
                <span className="font-mono font-semibold">{formatCurrency(order.order_total)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-dim">Deposit</span>
                <span className="font-mono">{formatCurrency(order.deposit_amount)}</span>
              </div>
              <div className="flex justify-between text-sm border-t border-border pt-2">
                <span className="text-text-dim">Balance Due</span>
                <span className="font-mono text-accent-amber">{formatCurrency(balance)}</span>
              </div>
              {order.expected_delivery && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-dim">Expected Delivery</span>
                  <span className="font-mono">{formatDate(order.expected_delivery)}</span>
                </div>
              )}
              {order.source_channel && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-dim">Source</span>
                  <span>{order.source_channel}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Special Instructions */}
          {order.special_instructions && (
            <Card>
              <CardHeader>
                <CardTitle>Special Instructions</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap">{order.special_instructions}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
