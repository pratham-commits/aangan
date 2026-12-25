// Sarvam product: Transliterate + Language ID — https://docs.sarvam.ai/api/api-guides-tutorials/text-processing/transliteration.md
import "server-only";
import { sarvamJSON } from "./client";
import type { Lang } from "./languages";

export async function transliterate(input: string, from: Lang, to: Lang) {
  const r = await sarvamJSON<{ transliterated_text: string; source_language_code: string }>(
    "/transliterate",
    {
      product: "transliterate",
      json: { input, source_language_code: from, target_language_code: to },
    },
  );
  return r.transliterated_text;
}

export async function detectLanguage(input: string) {
  return sarvamJSON<{
    request_id: string | null;
    language_code: string | null;
    script_code: string | null;
  }>("/text-lid", { product: "text-lid", json: { input } });
}
