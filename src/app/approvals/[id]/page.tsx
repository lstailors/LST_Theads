"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { supabase } from "@/lib/supabase"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getStatusColor, getPriorityColor, formatDateTime, timeAgo } from "@/lib/utils"
import { ArrowLeft, Check, X, Edit3, MessageSquare } from "lucide-react"

interface ApprovalItem {
  id: string
  title: string
  summary: string | null
  content: string | null
  content_html: string | null
  category: string
  priority: string
  status: string
  source_agent: string
  created_at: string
  updated_at: string | null
  metadata: Record<string, unknown> | null
  linked_customer_id: string | null
  linked_order_id: string | null
  customers?: { full_name: string } | null
  orders?: { order_display_id: string } | null
}

interface Decision {
  id: string
  decided_by_name: string
  decision: string
  note: string | null
  revision_instructions: string | null
  created_at: string
}

interface Comment {
  id: string
  author_name: string
  author_type: string
  comment_text: string
  created_at: string
}

export default function ApprovalDetailPage() {
  const params = useParams()
  const [approval, setApproval] = useState<ApprovalItem | null>(null)
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [showReviseInput, setShowReviseInput] = useState(false)
  const [revisionInstructions, setRevisionInstructions] = useState("")
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    async function fetch() {
      try {
        const [approvalRes, decisionsRes, commentsRes] = await Promise.all([
          supabase
            .from("approval_queue")
            .select("*, customers(full_name), orders(order_display_id)")
            .eq("id", params.id)
            .single(),
          supabase
            .from("approval_decisions")
            .select("*")
            .eq("approval_id", params.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("approval_comments")
            .select("*")
            .eq("approval_id", params.id)
            .order("created_at", { ascending: true }),
        ])

        setApproval(approvalRes.data as unknown as ApprovalItem)
        setDecisions((decisionsRes.data as Decision[]) || [])
        setComments((commentsRes.data as Comment[]) || [])
      } catch (err) {
        console.error("Error fetching approval:", err)
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [params.id])

  async function handleAction(decision: "approved" | "denied" | "revised") {
    if (!approval) return
    setActionLoading(true)
    try {
      await supabase.from("approval_decisions").insert({
        approval_id: approval.id,
        decided_by_name: "C",
        decision,
        revision_instructions: decision === "revised" ? revisionInstructions : null,
        note: decision === "denied" ? "Denied by admin" : null,
      })

      // Update approval status
      const newStatus = decision === "revised" ? "revision_requested" : decision
      await supabase
        .from("approval_queue")
        .update({ status: newStatus })
        .eq("id", approval.id)

      setApproval({ ...approval, status: newStatus })
      setShowReviseInput(false)
      setRevisionInstructions("")

      // Refresh decisions
      const { data } = await supabase
        .from("approval_decisions")
        .select("*")
        .eq("approval_id", params.id)
        .order("created_at", { ascending: false })
      setDecisions((data as Decision[]) || [])
    } catch (err) {
      console.error("Error submitting decision:", err)
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div>
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!approval) {
    return <div className="text-text-dim">Approval not found</div>
  }

  const isPending = approval.status === "pending" || approval.status === "awaiting_second_approval"

  return (
    <div>
      <Link href="/approvals" className="inline-flex items-center text-sm text-text-dim hover:text-text-primary mb-4">
        <ArrowLeft className="h-4 w-4 mr-1" /> Back to Approvals
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold">{approval.title}</h1>
          <p className="text-sm text-text-dim mt-1">
            From {approval.source_agent} · {timeAgo(approval.created_at)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={getPriorityColor(approval.priority)}>{approval.priority}</Badge>
          <Badge className={getStatusColor(approval.status)}>{approval.status}</Badge>
          <Badge className="bg-surface text-text-dim">{approval.category}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Main Content */}
          <Card>
            <CardContent>
              {approval.summary && (
                <p className="text-sm text-text-dim mb-4 italic">{approval.summary}</p>
              )}
              {approval.content_html ? (
                <div
                  className="prose prose-invert prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: approval.content_html }}
                />
              ) : approval.content ? (
                <div className="text-sm whitespace-pre-wrap">{approval.content}</div>
              ) : (
                <p className="text-text-dim text-sm">No content available</p>
              )}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          {isPending && (
            <Card>
              <CardContent>
                {showReviseInput ? (
                  <div className="space-y-3">
                    <p className="text-sm font-medium">Revision Instructions</p>
                    <textarea
                      value={revisionInstructions}
                      onChange={(e) => setRevisionInstructions(e.target.value)}
                      placeholder="Describe what changes are needed..."
                      className="w-full h-32 bg-surface border border-border rounded-md px-3 py-2 text-sm text-text-primary placeholder:text-text-dim focus:outline-none focus:ring-2 focus:ring-gold/50 resize-none"
                    />
                    <div className="flex gap-2">
                      <Button
                        variant="gold"
                        size="sm"
                        onClick={() => handleAction("revised")}
                        disabled={!revisionInstructions.trim() || actionLoading}
                      >
                        Submit Revision
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setShowReviseInput(false)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button
                      variant="success"
                      onClick={() => handleAction("approved")}
                      disabled={actionLoading}
                      className="flex-1"
                    >
                      <Check className="h-4 w-4 mr-2" /> Approve
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowReviseInput(true)}
                      className="flex-1"
                    >
                      <Edit3 className="h-4 w-4 mr-2" /> Revise
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => handleAction("denied")}
                      disabled={actionLoading}
                      className="flex-1"
                    >
                      <X className="h-4 w-4 mr-2" /> Deny
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Decision History */}
          {decisions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Decision History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {decisions.map((d) => (
                    <div key={d.id} className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
                      <Badge className={getStatusColor(d.decision)}>{d.decision}</Badge>
                      <div className="flex-1">
                        <p className="text-sm">
                          <span className="font-medium">{d.decided_by_name}</span>
                          <span className="text-text-dim ml-2">{formatDateTime(d.created_at)}</span>
                        </p>
                        {d.note && <p className="text-sm text-text-dim mt-1">{d.note}</p>}
                        {d.revision_instructions && (
                          <p className="text-sm text-accent-amber mt-1">Revision: {d.revision_instructions}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Comments */}
          {comments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>
                  <MessageSquare className="h-4 w-4 inline mr-2" />
                  Comments ({comments.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {comments.map((c) => (
                    <div key={c.id} className="py-2 border-b border-border/50 last:border-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium">{c.author_name}</span>
                        <Badge className="bg-surface text-text-dim text-[10px]">{c.author_type}</Badge>
                        <span className="text-xs text-text-dim">{timeAgo(c.created_at)}</span>
                      </div>
                      <p className="text-sm">{c.comment_text}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Context Panel */}
        <div className="space-y-6">
          {approval.customers && (
            <Card>
              <CardHeader>
                <CardTitle>Linked Customer</CardTitle>
              </CardHeader>
              <CardContent>
                <Link
                  href={`/customers/${approval.linked_customer_id}`}
                  className="text-gold hover:text-gold-bright font-medium"
                >
                  {approval.customers.full_name}
                </Link>
              </CardContent>
            </Card>
          )}

          {approval.orders && (
            <Card>
              <CardHeader>
                <CardTitle>Linked Order</CardTitle>
              </CardHeader>
              <CardContent>
                <Link
                  href={`/orders/${approval.linked_order_id}`}
                  className="text-gold hover:text-gold-bright font-mono"
                >
                  {approval.orders.order_display_id}
                </Link>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-text-dim">Created</span>
                <span className="font-mono text-xs">{formatDateTime(approval.created_at)}</span>
              </div>
              {approval.updated_at && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-dim">Updated</span>
                  <span className="font-mono text-xs">{formatDateTime(approval.updated_at)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-text-dim">Agent</span>
                <span>{approval.source_agent}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-dim">Category</span>
                <span>{approval.category}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
