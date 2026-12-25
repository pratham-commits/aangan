// Sarvam product: Saaras v4 (speech-to-text, REST) — https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api.md
import "server-only";
import { sarvamJSON } from "./client";
import type { Lang } from "./languages";

export type SttMode = "transcribe" | "translate" | "verbatim" | "translit" | "codemix";

export type SttResult = {
  request_id: string;
  transcript: string;
  language_code: string | null;
  language_probability?: number;
  words?: { text: string; start: number; end: number }[];
};

export async function transcribe(
  audio: Blob,
  opts: {
    mode?: SttMode;
    language?: Lang | "unknown";
    keyterms?: string[];
    wordTimestamps?: boolean;
    filename?: string;
  },
): Promise<SttResult> {
  const filename = opts.filename ?? "clip.webm";
  const cleanType = filename.endsWith(".mp4")
    ? "audio/mp4"
    : filename.endsWith(".wav")
      ? "audio/wav"
      : filename.endsWith(".mp3")
        ? "audio/mpeg"
        : "audio/webm";
  // Browser MediaRecorder labels clips `audio/webm;codecs=opus`. Sarvam wants a plain audio type.
  const file = new Blob([await audio.arrayBuffer()], { type: cleanType });
  const form = new FormData();
  form.append("file", file, filename);
  form.append("model", "saaras:v4");
  form.append("mode", opts.mode ?? "transcribe");
  if (opts.language && opts.language !== "unknown") form.append("language_code", opts.language);
  // NOTE(spec-drift): REST docs encode keyterms as a JSON array string in one multipart field.
  if (opts.keyterms?.length) {
    form.append(
      "keyterms",
      JSON.stringify(opts.keyterms.slice(0, 50).map((k) => k.slice(0, 64))),
    );
  }
  if (opts.wordTimestamps && opts.mode !== "translate") {
    // NOTE(spec-drift): word timestamps use timestamp_granularity, not with_timestamps. Not available in translate mode.
    form.append("timestamp_granularity", "word");
  }
  return sarvamJSON<SttResult>("/speech-to-text", {
    form,
    product: "saaras",
    model: "saaras:v4",
    timeoutMs: 20_000,
  });
}

export async function transcribeBoth(audio: Blob, language: Lang, keyterms: string[]) {
  const [native, english] = await Promise.all([
    transcribe(audio, { mode: "transcribe", language, keyterms }),
    language === "en-IN" ? null : transcribe(audio, { mode: "translate", language, keyterms }),
  ]);
  return {
    native: native.transcript,
    english: english?.transcript ?? native.transcript,
    detected: native.language_code,
  };
}
