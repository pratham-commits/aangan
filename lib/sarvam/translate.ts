// Sarvam products: Mayura + Sarvam Translate — https://docs.sarvam.ai/api/api-guides-tutorials/text-processing/translation.md
import "server-only";
import { sarvamJSON } from "./client";
import { LANGS, type Lang } from "./languages";
import { chunkText } from "./tts";

type Style = "casual" | "formal";

export async function translate(
  text: string,
  from: Lang | "auto",
  to: Lang,
  style: Style = "casual",
  speakerGender?: "Male" | "Female",
): Promise<string> {
  if (!text.trim() || from === to) return text;
  // NOTE(spec-drift): `auto` is documented for mayura:v1 only. Sarvam Translate needs an explicit source.
  const useMayura =
    style === "casual" && (from === "auto" || LANGS[from]?.mayura) && LANGS[to]?.mayura;
  if (from === "auto" && !useMayura) {
    throw new Error("Automatic source language is only supported by Mayura");
  }
  const model = useMayura ? "mayura:v1" : "sarvam-translate:v1";
  const max = useMayura ? 950 : 1900;
  const chunks = chunkText(text, max);
  const out: string[] = [];
  for (const c of chunks) {
    const r = await sarvamJSON<{ translated_text: string }>("/translate", {
      product: model.split(":")[0],
      model,
      timeoutMs: 15_000,
      json: {
        input: c,
        source_language_code: from,
        target_language_code: to,
        model,
        ...(useMayura ? { mode: "modern-colloquial" } : {}),
        ...(speakerGender ? { speaker_gender: speakerGender } : {}),
      },
    });
    out.push(r.translated_text);
  }
  return out.join(" ");
}
