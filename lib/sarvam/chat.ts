// Sarvam product: Sarvam 105B (chat completions) — https://docs.sarvam.ai/api/token-factory/chat-completions.md
import "server-only";
import { sarvamFetch, sarvamJSON } from "./client";

export type Msg = { role: "system" | "user" | "assistant"; content: string };
type Model = "sarvam-105b" | "sarvam-105b-conversations";

type ChatResponse = {
  choices: { message?: { content?: string | null } }[];
};

export async function chat(
  messages: Msg[],
  o: {
    model?: Model;
    maxTokens: number;
    temperature?: number;
    reasoning?: "low" | "medium" | "high" | null;
    json?: boolean;
  },
) {
  const model = o.model ?? "sarvam-105b";
  const r = await sarvamJSON<ChatResponse>("/v2/chat/completions", {
    product: "sarvam-105b",
    model,
    json: {
      model,
      messages,
      max_tokens: o.maxTokens,
      ...(o.temperature !== undefined ? { temperature: o.temperature } : {}),
      // NOTE(spec-drift): a live call on 25 Dec 2026 showed reasoning_effort null still thinks and can spend max_tokens on reasoning_content. "none" disables thinking.
      ...(model === "sarvam-105b"
        ? { reasoning_effort: o.reasoning === undefined ? "low" : o.reasoning ?? "none" }
        : {}),
      ...(o.json ? { response_format: { type: "json_object" } } : {}),
    },
    timeoutMs: model === "sarvam-105b" ? 60_000 : 12_000,
  });
  const content = r.choices[0]?.message?.content;
  if (!content) throw new Error("105B returned empty content");
  return content;
}

const stripFences = (s: string) => s.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();

export async function chatJSON<T>(
  messages: Msg[],
  o: Omit<Parameters<typeof chat>[1], "json">,
  validate: (x: unknown) => T,
): Promise<T> {
  let history = messages;
  for (let i = 0; i < 2; i++) {
    const txt = await chat(history, { ...o, json: true });
    try {
      return validate(JSON.parse(stripFences(txt)));
    } catch (e) {
      history = [
        ...history,
        { role: "assistant", content: txt },
        {
          role: "user",
          content: `That was not valid JSON for the schema (${String(e)}). Reply with corrected JSON only.`,
        },
      ];
    }
  }
  throw new Error("105B JSON failed twice");
}

export async function* chatStream(
  messages: Msg[],
  o: { model?: Model; maxTokens: number; temperature?: number },
) {
  const model = o.model ?? "sarvam-105b-conversations";
  const res = await sarvamFetch("/v2/chat/completions", {
    product: "sarvam-105b",
    model,
    stream: true,
    retries: 1,
    timeoutMs: 10_000,
    json: {
      model,
      messages,
      max_tokens: o.maxTokens,
      temperature: o.temperature ?? 0.6,
      stream: true,
    },
  });
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    const lines = buf.split("\n");
    buf = lines.pop()!;
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") return;
      const j = JSON.parse(data) as { choices?: { delta?: { content?: string } }[] };
      const d = j.choices?.[0]?.delta?.content;
      if (d) yield d;
    }
  }
}
