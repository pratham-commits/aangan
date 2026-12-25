import { NextResponse } from "next/server";
import { archiveId } from "@/lib/archive/cookie";
import { audioPath, loadSession, putBytes, saveSession } from "@/lib/archive/store";
import { AGAIN, CONSENT, declined, SEED } from "@/lib/interview/copy";
import { speakInterview } from "@/lib/interview/speak";
import { chat } from "@/lib/sarvam/chat";
import { SarvamError } from "@/lib/sarvam/errors";
import { LANGS } from "@/lib/sarvam/languages";
import { transcribe } from "@/lib/sarvam/stt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const form = await req.formData();
  const sessionId = String(form.get("sessionId") ?? "");
  const audio = form.get("audio");
  if (!sessionId || !(audio instanceof Blob) || audio.size < 200) {
    return NextResponse.json({ error: "A recording is required." }, { status: 400 });
  }
  try {
    const archive = await archiveId();
    const session = await loadSession(archive, sessionId);
    if (!session || session.status === "ended") {
      return NextResponse.json({ error: "This conversation is no longer open." }, { status: 404 });
    }
    const ext = audio.type.includes("mp4") || audio.type.includes("m4a") ? "mp4" : audio.type.includes("wav") ? "wav" : "webm";
    const clipName = `${session.id}-${session.turns.length}.${ext}`;
    const path = audioPath(archive, clipName);
    await putBytes(path, Buffer.from(await audio.arrayBuffer()), audio.type || "audio/webm");

    const stt = await transcribe(audio, {
      mode: "transcribe",
      language: session.lang,
      wordTimestamps: true,
      filename: `answer.${ext}`,
    });
    const native = (stt.transcript || "").trim();
    const words = (stt.words ?? []).map((w) => {
      const item = w as { text?: string; word?: string; start: number; end: number };
      return { t: item.text || item.word || "", s: item.start, e: item.end };
    }).filter((w) => w.t);

    if (!native) {
      const spoken = await speakInterview(AGAIN[session.lang], session.lang);
      session.turns.push({ role: "interviewer", kind: "again", text: AGAIN[session.lang] });
      await saveSession(archive, session);
      return NextResponse.json({ phase: session.status, transcript: "", ...spoken });
    }

    session.turns.push({
      role: "elder",
      kind: "answer",
      text: native,
      clip: path,
      words,
    });

    if (session.status === "consent") {
      if (declined(native)) {
        session.status = "ended";
        await saveSession(archive, session);
        return NextResponse.json({
          phase: "ended",
          transcript: native,
          text: "The recording was not kept as a story, because consent was not given.",
          audioBase64: null,
        });
      }
      session.status = "talking";
      const spoken = await speakInterview(SEED[session.lang], session.lang);
      session.turns.push({ role: "interviewer", kind: "question", text: SEED[session.lang] });
      await saveSession(archive, session);
      return NextResponse.json({ phase: "talking", transcript: native, ...spoken });
    }

    const history = session.turns
      .filter((t) => t.kind === "question" || t.kind === "answer" || t.kind === "consent")
      .slice(-8)
      .map((t) => `${t.role === "elder" ? "Speaker" : "Interviewer"}: ${t.text}`)
      .join("\n");
    const question = (
      await chat(
        [
          {
            role: "system",
            content: `You are Aangan, a patient interviewer. Speak only ${LANGS[session.lang].english}, in native script. One question, at most 20 words. Name one concrete detail the speaker just said, then ask what happened, who was there, or how it felt. Never invent facts. Never say you are an AI. Output only the words to speak.`,
          },
          { role: "user", content: history },
        ],
        { model: "sarvam-105b-conversations", maxTokens: 90, temperature: 0.6 },
      )
    )
      .replace(/^["“]|["”]$/g, "")
      .trim();
    const spoken = await speakInterview(question || SEED[session.lang], session.lang);
    session.turns.push({ role: "interviewer", kind: "question", text: spoken.text });
    await saveSession(archive, session);
    return NextResponse.json({ phase: "talking", transcript: native, consent: CONSENT[session.lang], ...spoken });
  } catch (e) {
    if (e instanceof SarvamError) {
      console.info("interview turn sarvam", e.status, e.path);
      return NextResponse.json(
        {
          error: e.status === 402
            ? "Sarvam credits are empty. The recording was not turned into a question."
            : "The interviewer could not answer just now.",
          status: e.status,
        },
        { status: e.status === 402 ? 402 : 502 },
      );
    }
    const message = e instanceof Error ? e.message : "Turn failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
