"use client"

import { useState } from "react"
import { supabase } from "@/lib/supabase"
import { Modal } from "@/components/ui/modal"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"

interface NewCustomerFormProps {
  open: boolean
  onClose: () => void
  onCreated?: () => void
}

export function NewCustomerForm({ open, onClose, onCreated }: NewCustomerFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    company: "",
    status: "Prospect",
    source_channel: "",
    style_preferences: "",
    notes: "",
  })

  function update(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.full_name.trim()) {
      setError("Name is required")
      return
    }

    setLoading(true)
    setError("")

    try {
      const { error: dbError } = await supabase.from("customers").insert({
        full_name: form.full_name.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        company: form.company.trim() || null,
        status: form.status,
        source_channel: form.source_channel.trim() || null,
        style_preferences: form.style_preferences.trim() || null,
        notes: form.notes.trim() || null,
      })

      if (dbError) throw dbError

      setForm({ full_name: "", email: "", phone: "", company: "", status: "Prospect", source_channel: "", style_preferences: "", notes: "" })
      onCreated?.()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create customer")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="New Customer">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Full Name *</label>
          <Input
            value={form.full_name}
            onChange={(e) => update("full_name", e.target.value)}
            placeholder="John Smith"
            required
            autoFocus
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Email</label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="john@example.com"
            />
          </div>
          <div>
            <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Phone</label>
            <Input
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
              placeholder="(212) 555-0100"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Company</label>
          <Input
            value={form.company}
            onChange={(e) => update("company", e.target.value)}
            placeholder="Company name"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Status</label>
            <Select value={form.status} onChange={(e) => update("status", e.target.value)}>
              <option value="Prospect">Prospect</option>
              <option value="Active">Active</option>
              <option value="VIP">VIP</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Source</label>
            <Input
              value={form.source_channel}
              onChange={(e) => update("source_channel", e.target.value)}
              placeholder="Referral, Walk-in..."
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Style Preferences</label>
          <textarea
            value={form.style_preferences}
            onChange={(e) => update("style_preferences", e.target.value)}
            placeholder="Preferred fabrics, styles, fit preferences..."
            className="w-full h-20 bg-surface border border-border rounded-md px-3 py-2 text-sm text-text-primary placeholder:text-text-dim focus:outline-none focus:ring-2 focus:ring-gold/50 resize-none"
          />
        </div>

        <div>
          <label className="block text-xs text-text-dim uppercase tracking-wider mb-1.5">Notes</label>
          <textarea
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
            placeholder="Additional notes..."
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
            {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Creating...</> : "Create Customer"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
