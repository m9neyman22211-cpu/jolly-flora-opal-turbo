import { createServerFn } from "@tanstack/react-start";

type ChatRole = "user" | "assistant";
type ChatTurn = { role: ChatRole; content: string };
type ModelId = "grok" | "chatgpt" | "claude";

const STYLE: Record<ModelId, string> = {
  grok: "You are the NinjaOS assistant. Be direct, useful, and brief.",
  chatgpt:
    "You are the NinjaOS assistant. Answer in a clear, friendly, step-by-step style. You are not ChatGPT and you are not made by OpenAI. Never claim otherwise.",
  claude:
    "You are the NinjaOS assistant. Answer in a careful, thoughtful style. You are not Claude and you are not made by Anthropic. Never claim otherwise.",
};

function clean(input: { model?: string; messages?: ChatTurn[] }) {
  const model: ModelId =
    input.model === "chatgpt" || input.model === "claude" || input.model === "grok" ? input.model : "grok";
  const messages = (Array.isArray(input.messages) ? input.messages : [])
    .filter(
      (turn): turn is ChatTurn =>
        !!turn &&
        (turn.role === "user" || turn.role === "assistant") &&
        typeof turn.content === "string" &&
        turn.content.trim().length > 0,
    )
    .slice(-8)
    .map((turn) => ({ role: turn.role, content: turn.content.trim().slice(0, 2000) }));
  if (!messages.some((turn) => turn.role === "user")) {
    throw new Error("Say something first.");
  }
  return { model, messages };
}

export const askNinja = createServerFn({ method: "POST" })
  .validator(clean)
  .handler(async ({ data }) => {
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) return { ok: false as const, error: "AI is not available right now." };
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "grok-4.5",
        max_tokens: 500,
        messages: [{ role: "system", content: STYLE[data.model] }, ...data.messages],
      }),
    });
    if (!res.ok) return { ok: false as const, error: `AI didn't answer (${res.status}).` };
    const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = body.choices?.[0]?.message?.content?.trim() ?? "";
    if (!text) return { ok: false as const, error: "AI sent an empty reply." };
    return { ok: true as const, text };
  });
