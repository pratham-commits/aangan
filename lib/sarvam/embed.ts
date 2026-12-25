// Sarvam product: Embeddings (embeddinggemma-2) — https://docs.sarvam.ai/api/token-factory/embeddings-api.md
import "server-only";
import { sarvamJSON } from "./client";

const DOC = (title: string | null, text: string) => `title: ${title ?? "none"} | text: ${text}`;
const QUERY = (q: string) => `task: search result | query: ${q}`;

async function embed(inputs: string[]) {
  const r = await sarvamJSON<{ data: { index: number; embedding: number[] }[] }>("/v2/embeddings", {
    product: "embeddings",
    model: "embeddinggemma-2",
    json: { model: "embeddinggemma-2", input: inputs },
  });
  return r.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
}

export const embedSegments = (segs: { title: string; textEn: string; textNative: string }[]) =>
  embed(segs.map((s) => DOC(s.title, `${s.textEn}\n${s.textNative}`)));

export const embedQuery = async (q: string) => (await embed([QUERY(q)]))[0];

export const embedRaw = embed;
