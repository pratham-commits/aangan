import { afterEach, describe, expect, it, vi } from "vitest";
import { chunkText } from "@/lib/sarvam/tts";
import { SarvamError } from "@/lib/sarvam/errors";

describe("chunkText", () => {
  it("keeps sentence boundaries for Devanagari and Gujarati punctuation", () => {
    const text = "પહેલું વાક્ય. બીજું વાક્ય? ત્રીજું। ચોથું॥ પાંચમું!";
    const parts = chunkText(text, 20);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.join(" ")).toContain("પહેલું");
  });
});

describe("SarvamError", () => {
  it("marks 402 as not retryable", async () => {
    const res = new Response(JSON.stringify({ error: { code: "insufficient_quota_error" } }), {
      status: 402,
    });
    const err = await SarvamError.from(res, "/translate");
    expect(err.retryable).toBe(false);
    expect(err.status).toBe(402);
  });

  it("marks 429 as retryable", async () => {
    const res = new Response("slow down", { status: 429 });
    const err = await SarvamError.from(res, "/translate");
    expect(err.retryable).toBe(true);
  });
});

describe("sarvamFetch headers", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
    delete process.env.SARVAM_API_KEY;
  });

  it("sends api-subscription-key and does not retry 400", async () => {
    process.env.SARVAM_API_KEY = "test-key-not-real";
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ detail: "bad" }), { status: 400 }));
    vi.stubGlobal("fetch", fetchMock);
    const { sarvamFetch } = await import("@/lib/sarvam/client");
    await expect(
      sarvamFetch("/translate", { json: { input: "hi" }, product: "mayura", retries: 3 }),
    ).rejects.toMatchObject({ status: 400, retryable: false });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const headers = ((fetchMock.mock.calls.at(0) as unknown as [string, RequestInit] | undefined)?.[1]
      ?.headers ?? {}) as Record<string, string>;
    expect(headers["api-subscription-key"]).toBe("test-key-not-real");
  });
});
