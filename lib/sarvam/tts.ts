// Sarvam product: Bulbul v4 (text-to-speech) — https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul.md
import "server-only";
import { sarvamFetch, sarvamJSON } from "./client";
import type { Lang } from "./languages";

const MODEL = process.env.BULBUL_MODEL ?? "bulbul:v4-flash";

export type TtsOpts = {
  text: string;
  language: Lang;
  speaker: string;
  pace?: number;
  pitch?: number;
  loudness?: number;
  temperature?: number;
  sampleRate?: 8000 | 16000 | 22050 | 24000 | 32000 | 44100 | 48000;
  codec?: "wav" | "mp3" | "aac" | "flac" | "opus" | "linear16" | "mulaw" | "alaw";
};

function body(o: TtsOpts) {
  if (o.text.length > 2500) throw new Error("Bulbul REST max 2,500 chars — chunk first");
  return {
    text: o.text,
    language_code: o.language,
    model: MODEL,
    speaker: o.speaker,
    pace: o.pace ?? 1.0,
    pitch: o.pitch ?? 0,
    loudness: o.loudness ?? 1.0,
    temperature: o.temperature ?? 0.6,
    speech_sample_rate: o.sampleRate ?? 24000,
    output_audio_codec: o.codec ?? "mp3",
  };
}

export async function speak(o: TtsOpts): Promise<Buffer> {
  const r = await sarvamJSON<{ request_id: string; audios: string[] }>("/text-to-speech", {
    json: body(o),
    product: "bulbul",
    model: MODEL,
    timeoutMs: 20_000,
  });
  return Buffer.concat(r.audios.map((a) => Buffer.from(a, "base64")));
}

export async function speakStream(o: TtsOpts): Promise<ReadableStream<Uint8Array>> {
  if (o.text.length > 3500) throw new Error("Bulbul stream max 3,500 chars");
  const rest = body({ ...o, sampleRate: 24000, codec: "mp3" });
  const res = await sarvamFetch("/text-to-speech/stream", {
    json: { ...rest, speech_sample_rate: 24000, output_audio_codec: "mp3" },
    product: "bulbul",
    model: MODEL,
    stream: true,
    timeoutMs: 15_000,
    retries: 1,
  });
  if (!res.body) throw new Error("Bulbul stream returned no body");
  return res.body;
}

export function chunkText(text: string, maxChars = 2400): string[] {
  const parts = text.split(/(?<=[।.!?॥])\s+/u);
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if ((cur + " " + p).length > maxChars) {
      if (cur) out.push(cur);
      cur = p;
    } else {
      cur = cur ? `${cur} ${p}` : p;
    }
  }
  if (cur) out.push(cur);
  return out;
}
