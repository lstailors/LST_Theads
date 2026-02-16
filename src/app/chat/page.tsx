"use client"

import { useEffect, useState, useRef } from "react"
import { supabase } from "@/lib/supabase"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Send, MessageSquare, Plus, Loader2 } from "lucide-react"
import ReactMarkdown from "react-markdown"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  created_at: string
  conversation_id: string
}

interface Conversation {
  id: string
  title: string
  created_at: string
}

export default function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConversation, setActiveConversation] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchConversations()
  }, [])

  useEffect(() => {
    if (activeConversation) {
      fetchMessages(activeConversation)
    }
  }, [activeConversation])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  async function fetchConversations() {
    try {
      const { data } = await supabase
        .from("chat_messages")
        .select("conversation_id, content, created_at")
        .eq("role", "user")
        .order("created_at", { ascending: false })

      if (data) {
        const convMap = new Map<string, Conversation>()
        data.forEach((m) => {
          if (!convMap.has(m.conversation_id)) {
            convMap.set(m.conversation_id, {
              id: m.conversation_id,
              title: m.content.substring(0, 50) + (m.content.length > 50 ? "..." : ""),
              created_at: m.created_at,
            })
          }
        })
        setConversations(Array.from(convMap.values()))
      }
    } catch {
      // Table might not exist yet
    }
  }

  async function fetchMessages(conversationId: string) {
    try {
      const { data } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true })

      setMessages((data as Message[]) || [])
    } catch {
      setMessages([])
    }
  }

  async function handleSend() {
    if (!input.trim() || sending) return

    const convId = activeConversation || crypto.randomUUID()
    if (!activeConversation) setActiveConversation(convId)

    const userMessage = input.trim()
    setInput("")
    setSending(true)

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: userMessage,
      created_at: new Date().toISOString(),
      conversation_id: convId,
    }
    setMessages((prev) => [...prev, userMsg])

    try {
      // Save user message
      await supabase.from("chat_messages").insert({
        role: "user",
        content: userMessage,
        conversation_id: convId,
      })

      // Call API route
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMsg].map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      })

      const data = await res.json()
      const assistantContent = data.content || "Sorry, I couldn't generate a response."

      const assistantMsg: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: assistantContent,
        created_at: new Date().toISOString(),
        conversation_id: convId,
      }
      setMessages((prev) => [...prev, assistantMsg])

      // Save assistant message
      await supabase.from("chat_messages").insert({
        role: "assistant",
        content: assistantContent,
        conversation_id: convId,
      })

      fetchConversations()
    } catch (err) {
      console.error("Chat error:", err)
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Sorry, there was an error processing your message. Please check that the ANTHROPIC_API_KEY is configured.",
          created_at: new Date().toISOString(),
          conversation_id: convId,
        },
      ])
    } finally {
      setSending(false)
    }
  }

  function startNewConversation() {
    setActiveConversation(null)
    setMessages([])
  }

  return (
    <div className="flex h-[calc(100vh-5rem)] gap-4">
      {/* Conversation Sidebar */}
      <div className={`${sidebarOpen ? "block" : "hidden"} md:block w-64 flex-shrink-0`}>
        <Card className="h-full flex flex-col overflow-hidden">
          <div className="p-3 border-b border-border">
            <Button variant="gold" size="sm" className="w-full" onClick={startNewConversation}>
              <Plus className="h-4 w-4 mr-2" /> New Chat
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => { setActiveConversation(conv.id); setSidebarOpen(false) }}
                className={`w-full text-left px-3 py-2 text-sm border-b border-border/50 transition-colors truncate ${
                  activeConversation === conv.id ? "bg-gold/10 text-gold" : "text-text-dim hover:bg-surface hover:text-text-primary"
                }`}
              >
                {conv.title}
              </button>
            ))}
            {conversations.length === 0 && (
              <p className="text-xs text-text-dim text-center py-4">No conversations yet</p>
            )}
          </div>
        </Card>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Card className="flex-1 flex flex-col overflow-hidden">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <MessageSquare className="h-12 w-12 text-gold/30 mb-4" />
                <h2 className="font-serif text-xl font-semibold text-text-primary mb-2">Chat with Maestro</h2>
                <p className="text-sm text-text-dim max-w-md">
                  Ask Maestro about your business operations, draft communications, or get insights about your tailoring house.
                </p>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-3 ${
                    msg.role === "user"
                      ? "bg-gold/20 text-text-primary"
                      : "bg-surface text-text-primary"
                  }`}
                >
                  {msg.role === "assistant" ? (
                    <div className="prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div className="bg-surface rounded-lg px-4 py-3 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-gold" />
                  <span className="text-sm text-text-dim">Maestro is thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <div className="p-4 border-t border-border">
            <div className="flex gap-2">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="md:hidden px-3 py-2 bg-surface border border-border rounded-md text-text-dim"
              >
                <MessageSquare className="h-4 w-4" />
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                placeholder="Message Maestro..."
                className="flex-1 bg-surface border border-border rounded-md px-4 py-2 text-sm text-text-primary placeholder:text-text-dim focus:outline-none focus:ring-2 focus:ring-gold/50"
                disabled={sending}
              />
              <Button variant="gold" onClick={handleSend} disabled={!input.trim() || sending}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
