"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { Modal } from "@/components/ui/modal"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"

interface NewOrderFormProps {
  open: boolean
  onClose: () => void
  onCreated?: () => void
}

interface CustomerOption {
  id: string
  full_name: string
}

export function NewOrderForm({ open, onClose, onCreated }: NewOrderFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [customers, setCustomers] = useState<CustomerOption[]>([])
  const [customerSearch, setCustomerSearch] = useState("")
  const [form, setForm] = useState({
    customer_id: "",
    status: "New",
    priority: "Medium",
    order_total: "",
    deposit_amount: "",
    expected_delivery: "",
    special_instructions: "",
    source_channel: "",
  })

  useEffect(() => {
    async function searchCustomers() {
      if (!customerSearch || customerSearch.length < 2) {
        setCustomers([])
        return
      }
      const { data } = await supabase
        .from("customers")
        .select("id, full_name")
        .ilike("full_name", `%${customerSearch}%`)
        .limit(10)
      setCustomers((data as CustomerOption[]) || [])
    }
    const timer = setTimeout(searchCustomers, 300)
    return () => clearTimeout(timer)
  }, [customerSearch])

  function update(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.customer_id) {
      setError("Please select a customer")
      return
    }

    setLoading(true)
    setError("")

    try {
      const { error: dbError } = await supabase.from("orders").insert({
        customer_id: form.customer_id,
        status: form.status,
        priority: form.priority,
        order_total: form.order_total ? parseFloat(form.order_total) : 0,
        deposit_amount: form.deposit_amount ? parseFloat(form.deposit_amount) : null,
        expected_delivery: form.expected_delivery || null,
        special_instructions: form.special_instructions.trim() || null,
        source_channel: form.source_channel.trim() || null,
      })

      if (dbError) throw dbError

      setForm({ customer_id: "", status: "New", priority: "Medium", order_total: "", deposit_amount: "", expected_delivery: "", special_instructions: "", source_channel: "" })
      setCustomerSearch("")
      onCreated?.()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create order")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="New Order" className="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Customer Selection */}
        <div>
          <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Customer *</label>
          {form.customer_id ? (
            <div className="flex items-center justify-between bg-surface border border-border rounded-md px-3 py-2">
              <span className="text-sm text-text-primary">
                {customers.find((c) => c.id === form.customer_id)?.full_name || customerSearch}
              </span>
              <button
                type="button"
                onClick={() => { update("customer_id", ""); setCustomerSearch("") }}
                className="text-xs text-text-dim hover:text-accent-red"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="relative">
              <Input
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search customer by name..."
                autoFocus
              />
              {customers.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-card border border-border rounded-md shadow-lg max-h-48 overflow-y-auto">
                  {customers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        update("customer_id", c.id)
                        setCustomerSearch(c.full_name)
                      }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-surface transition-colors"
                    >
                      {c.full_name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Status</label>
            <Select value={form.status} onChange={(e) => update("status", e.target.value)}>
              <option value="New">New</option>
              <option value="In Progress">In Progress</option>
              <option value="Pending">Pending</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Priority</label>
            <Select value={form.priority} onChange={(e) => update("priority", e.target.value)}>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Order Total ($)</label>
            <Input
              type="number"
              step="0.01"
              value={form.order_total}
              onChange={(e) => update("order_total", e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div>
            <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Deposit ($)</label>
            <Input
              type="number"
              step="0.01"
              value={form.deposit_amount}
              onChange={(e) => update("deposit_amount", e.target.value)}
              placeholder="0.00"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Expected Delivery</label>
            <Input
              type="date"
              value={form.expected_delivery}
              onChange={(e) => update("expected_delivery", e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Source Channel</label>
            <Input
              value={form.source_channel}
              onChange={(e) => update("source_channel", e.target.value)}
              placeholder="Walk-in, Phone..."
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Special Instructions</label>
          <textarea
            value={form.special_instructions}
            onChange={(e) => update("special_instructions", e.target.value)}
            placeholder="Any special requirements..."
            className="w-full h-20 bg-surface border border-border rounded-md px-3 py-2 text-sm text-text-primary placeholder:text-text-dim focus:outline-none focus:ring-2 focus:ring-gold/50 resize-none"
          />
        </div>

        {error && (
          <div className="bg-accent-red/10 border border-accent-red/30 rounded-md px-3 py-2 text-sm text-accent-red">
            {error}
          </div>
        )}

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="gold" disabled={loading}>
            {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Creating...</> : "Create Order"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
