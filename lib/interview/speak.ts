import "server-only";
import { speak } from "@/lib/sarvam/tts";
import { VOICES } from "@/lib/sarvam/voices";
import type { Lang } from "@/lib/sarvam/languages";

export async function speakInterview(text: string, lang: Lang) {
  const audio = await speak({
    text,
    language: lang,
    speaker: VOICES[lang].interviewer,
    pace: 0.88,
    codec: "mp3",
  });
  return {
    text,
    mime: "audio/mpeg",
    audioBase64: audio.toString("base64"),
    label: "Aangan's interviewer, a labelled voice. Not a family member.",
  };
}
