"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { supabase } from "@/lib/supabase"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCurrency, formatDate, getStatusColor } from "@/lib/utils"
import { ArrowLeft, Mail, Phone, Building, Tag } from "lucide-react"

interface Customer {
  id: string
  customer_number: string
  full_name: string
  company: string | null
  email: string | null
  phone: string | null
  status: string
  vip_tier: string | null
  style_preferences: string | null
  fit_notes: string | null
  referral_code: string | null
  source_channel: string | null
  notes: string | null
  created_at: string
}

interface Order {
  id: string
  order_display_id: string
  status: string
  order_total: number
  created_at: string
}

interface Garment {
  id: string
  garment_number: string
  garment_type: string
  status: string
  price: number
}

export default function CustomerDetailPage() {
  const params = useParams()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [garments, setGarments] = useState<Garment[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetch() {
      try {
        const [custRes, ordersRes] = await Promise.all([
          supabase.from("customers").select("*").eq("id", params.id).single(),
          supabase
            .from("orders")
            .select("id, order_display_id, status, order_total, created_at")
            .eq("customer_id", params.id)
            .order("created_at", { ascending: false }),
        ])

        setCustomer(custRes.data as Customer)
        setOrders((ordersRes.data as Order[]) || [])

        if (ordersRes.data && ordersRes.data.length > 0) {
          const orderIds = ordersRes.data.map((o) => o.id)
          const garmentRes = await supabase
            .from("garments")
            .select("id, garment_number, garment_type, status, price")
            .in("order_id", orderIds)
          setGarments((garmentRes.data as Garment[]) || [])
        }
      } catch (err) {
        console.error("Error fetching customer:", err)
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

  if (!customer) {
    return <div className="text-text-dim">Customer not found</div>
  }

  const lifetimeValue = orders.reduce((sum, o) => sum + (o.order_total || 0), 0)

  return (
    <div>
      <Link href="/customers" className="inline-flex items-center text-sm text-text-dim hover:text-text-primary mb-4">
        <ArrowLeft className="h-4 w-4 mr-1" /> Back to Customers
      </Link>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold">{customer.full_name}</h1>
          <p className="text-sm text-text-dim font-mono">{customer.customer_number}</p>
        </div>
        <div className="flex items-center gap-2">
          {customer.status && <Badge className={getStatusColor(customer.status)}>{customer.status}</Badge>}
          {customer.vip_tier && <Badge className={getStatusColor(customer.vip_tier)}>{customer.vip_tier}</Badge>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Orders and Garments */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Orders ({orders.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {orders.length === 0 ? (
                <p className="text-sm text-text-dim">No orders found</p>
              ) : (
                <div className="space-y-2">
                  {orders.map((o) => (
                    <Link
                      key={o.id}
                      href={`/orders/${o.id}`}
                      className="flex items-center justify-between py-2 px-3 rounded hover:bg-surface transition-colors"
                    >
                      <div>
                        <span className="text-sm font-mono text-gold">{o.order_display_id}</span>
                        <Badge className={`ml-2 ${getStatusColor(o.status)}`}>{o.status}</Badge>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-mono">{formatCurrency(o.order_total)}</span>
                        <p className="text-xs text-text-dim">{formatDate(o.created_at)}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Garments ({garments.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {garments.length === 0 ? (
                <p className="text-sm text-text-dim">No garments found</p>
              ) : (
                <div className="space-y-2">
                  {garments.map((g) => (
                    <div key={g.id} className="flex items-center justify-between py-2 px-3 rounded bg-surface/50">
                      <div>
                        <span className="text-sm font-mono text-text-primary">{g.garment_number}</span>
                        <span className="text-sm text-text-dim ml-2">{g.garment_type}</span>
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
        </div>

        {/* Right: Info */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Contact</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {customer.email && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-text-dim" />
                  <a href={`mailto:${customer.email}`} className="text-accent-blue hover:underline">{customer.email}</a>
                </div>
              )}
              {customer.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-text-dim" />
                  <a href={`tel:${customer.phone}`} className="text-text-primary">{customer.phone}</a>
                </div>
              )}
              {customer.company && (
                <div className="flex items-center gap-2 text-sm">
                  <Building className="h-4 w-4 text-text-dim" />
                  <span>{customer.company}</span>
                </div>
              )}
              {customer.source_channel && (
                <div className="flex items-center gap-2 text-sm">
                  <Tag className="h-4 w-4 text-text-dim" />
                  <span>{customer.source_channel}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-text-dim">Orders</span>
                <span className="font-mono">{orders.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-dim">Lifetime Value</span>
                <span className="font-mono text-accent-green">{formatCurrency(lifetimeValue)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-dim">Member Since</span>
                <span className="font-mono">{formatDate(customer.created_at)}</span>
              </div>
              {customer.referral_code && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-dim">Referral Code</span>
                  <span className="font-mono text-gold">{customer.referral_code}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {(customer.style_preferences || customer.fit_notes) && (
            <Card>
              <CardHeader>
                <CardTitle>Style & Fit</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {customer.style_preferences && (
                  <div>
                    <p className="text-xs text-text-dim uppercase mb-1">Style Preferences</p>
                    <p className="text-sm">{customer.style_preferences}</p>
                  </div>
                )}
                {customer.fit_notes && (
                  <div>
                    <p className="text-xs text-text-dim uppercase mb-1">Fit Notes</p>
                    <p className="text-sm">{customer.fit_notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {customer.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap">{customer.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
