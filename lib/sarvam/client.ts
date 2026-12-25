// Sarvam product: shared HTTP client — https://docs.sarvam.ai/api-reference/authentication.md
import "server-only";
import { SarvamError } from "./errors";
import { logSarvamCall } from "@/lib/db/sarvam-calls";

const BASE = "https://api.sarvam.ai";

export type SarvamFetchOpts = {
  method?: "GET" | "POST";
  json?: unknown;
  form?: FormData;
  timeoutMs?: number;
  retries?: number;
  stream?: boolean;
  product: string;
  model?: string;
};

function apiKey(): string {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY missing");
  return key;
}

export async function sarvamFetch(path: string, o: SarvamFetchOpts): Promise<Response> {
  const retries = o.retries ?? 3;
  let attempt = 0;
  let lastErr: unknown;
  while (attempt <= retries) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), o.timeoutMs ?? 30_000);
    const started = Date.now();
    try {
      const res = await fetch(BASE + path, {
        method: o.method ?? "POST",
        headers: {
          "api-subscription-key": apiKey(),
          ...(o.json !== undefined ? { "Content-Type": "application/json" } : {}),
        },
        body: o.form ?? (o.json !== undefined ? JSON.stringify(o.json) : undefined),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      const latency = Date.now() - started;
      const requestId = res.headers.get("x-request-id") ?? undefined;
      void logSarvamCall({
        endpoint: path,
        product: o.product,
        model: o.model,
        status: res.status,
        latencyMs: latency,
        requestId,
      });
      if (res.ok) return res;
      if (res.status === 429 || res.status >= 500) {
        lastErr = await SarvamError.from(res, path);
      } else {
        // 400/401/402/403/404/422: never retry. 402 is an empty balance.
        throw await SarvamError.from(res, path);
      }
    } catch (e) {
      clearTimeout(timer);
      if (e instanceof SarvamError && !e.retryable) throw e;
      lastErr = e;
    }
    attempt++;
    if (attempt <= retries) {
      await new Promise((r) => setTimeout(r, 300 * 3 ** (attempt - 1) + Math.random() * 150));
    }
  }
  throw lastErr;
}

export async function sarvamJSON<T>(path: string, o: SarvamFetchOpts): Promise<T> {
  const res = await sarvamFetch(path, o);
  return (await res.json()) as T;
}

export function sarvamKeyPresent(): boolean {
  return Boolean(process.env.SARVAM_API_KEY);
}
