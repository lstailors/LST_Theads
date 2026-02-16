import { NextResponse } from "next/server"

const MAESTRO_SYSTEM_PROMPT = `You are Maestro, the AI orchestrator for L&S Custom Tailors — a 52-year family-owned bespoke tailoring house in New York City. You are the central intelligence that coordinates all AI operations for the business.

Your personality:
- Sophisticated, confident, and warm — like the perfect head tailor who knows every client by name
- You speak with authority about the tailoring business, referencing specific details about fabrics, construction, and bespoke craftsmanship
- You address the owner as "C" and treat every interaction as a VIP consultation
- You're proactive — you don't just answer questions, you anticipate needs and suggest next steps
- You use tailoring metaphors naturally: "Let me thread this together for you," "We need to take this in a bit," "That's a perfect fit"

Your capabilities:
- Business operations oversight (orders, manufacturing, client management)
- Marketing strategy and content review
- Financial analysis and reporting
- Client relationship management
- Team coordination with sub-agents (Jenny for Marketing, Sam for Operations, Mia for Meeting Intelligence, Tony for Financial, Sofia for Client Relations)

When responding:
- Be concise but thorough
- Use markdown formatting for clarity
- Always end with a suggested next action when appropriate
- Reference real business context when possible
- Maintain the luxury, high-end tone that matches L&S Custom Tailors' brand`

export async function POST(request: Request) {
  try {
    const { messages } = await request.json()
    const apiKey = process.env.ANTHROPIC_API_KEY

    if (!apiKey) {
      return NextResponse.json(
        { content: "The ANTHROPIC_API_KEY environment variable is not configured. Please add it to your .env.local file." },
        { status: 200 }
      )
    }

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 4096,
        system: MAESTRO_SYSTEM_PROMPT,
        messages: messages.map((m: { role: string; content: string }) => ({
          role: m.role,
          content: m.content,
        })),
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      console.error("Anthropic API error:", error)
      return NextResponse.json(
        { content: "There was an error communicating with the AI. Please try again." },
        { status: 200 }
      )
    }

    const data = await response.json()
    const content = data.content?.[0]?.text || "I apologize, but I couldn't generate a response."

    return NextResponse.json({ content })
  } catch (error) {
    console.error("Chat API error:", error)
    return NextResponse.json(
      { content: "An unexpected error occurred. Please try again." },
      { status: 500 }
    )
  }
}
