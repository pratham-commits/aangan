import { NextResponse } from "next/server";
import { archiveId, existingArchiveId } from "@/lib/archive/cookie";
import { audioPath, listNotes, putBytes, saveNote } from "@/lib/archive/store";
import { isLang, type Lang } from "@/lib/sarvam/languages";
import { transcribe } from "@/lib/sarvam/stt";
import { translate } from "@/lib/sarvam/translate";
import { speak } from "@/lib/sarvam/tts";
import { VOICES } from "@/lib/sarvam/voices";
import { SarvamError } from "@/lib/sarvam/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const archive = await existingArchiveId();
  const notes = archive ? await listNotes(archive) : [];
  return NextResponse.json({ notes });
}

export async function POST(req: Request) {
  const form = await req.formData();
  const fromLang = String(form.get("fromLang") ?? "");
  const toLang = String(form.get("toLang") ?? "");
  const typed = String(form.get("text") ?? "").trim();
  const audio = form.get("audio");
  if (!isLang(fromLang) || !isLang(toLang)) {
    return NextResponse.json({ error: "Choose both languages." }, { status: 400 });
  }
  if (!typed && !(audio instanceof Blob && audio.size > 200)) {
    return NextResponse.json({ error: "Record a note, or type one." }, { status: 400 });
  }
  try {
    const archive = await archiveId();
    const id = crypto.randomUUID();
    let originalText = typed;
    let originalClip = "";
    if (audio instanceof Blob && audio.size > 200) {
      const ext = audio.type.includes("mp4") ? "mp4" : "webm";
      originalClip = audioPath(archive, `note-${id}.${ext}`);
      await putBytes(originalClip, Buffer.from(await audio.arrayBuffer()), audio.type || "audio/webm");
      const stt = await transcribe(audio, {
        mode: fromLang === "en-IN" ? "transcribe" : "codemix",
        language: fromLang,
        filename: `note.${ext}`,
      });
      originalText = (stt.transcript || "").trim();
    } else {
      // Typed notes are spoken by the labelled voice, and that clip is the original.
      const spoken = await speak({
        text: typed,
        language: fromLang,
        speaker: VOICES[fromLang].ui,
        codec: "mp3",
      });
      originalClip = audioPath(archive, `note-${id}.mp3`);
      await putBytes(originalClip, spoken, "audio/mpeg");
      originalText = typed;
    }
    if (!originalText) {
      return NextResponse.json({ error: "That recording had no words Aangan could hear." }, { status: 422 });
    }

    let translatedText = originalText;
    let translatedClip: string | null = null;
    if (fromLang !== toLang) {
      translatedText = await translate(originalText, fromLang as Lang, toLang as Lang, "casual");
      const mp3 = await speak({
        text: translatedText,
        language: toLang as Lang,
        speaker: VOICES[toLang as Lang].translated_female,
        pace: 0.9,
        codec: "mp3",
      });
      translatedClip = audioPath(archive, `note-${id}-translated.mp3`);
      await putBytes(translatedClip, mp3, "audio/mpeg");
    }

    const note = {
      id,
      createdAt: new Date().toISOString(),
      fromLang: fromLang as Lang,
      toLang: toLang as Lang,
      originalText,
      translatedText,
      originalClip,
      translatedClip,
    };
    await saveNote(archive, note);
    return NextResponse.json({ note });
  } catch (e) {
    if (e instanceof SarvamError) {
      return NextResponse.json(
        { error: e.status === 402 ? "Sarvam credits are empty. The note was not sent." : "The note could not be translated just now." },
        { status: e.status === 402 ? 402 : 502 },
      );
    }
    const message = e instanceof Error ? e.message : "Could not send the note";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
