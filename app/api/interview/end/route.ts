import { NextResponse } from "next/server";
import { archiveId } from "@/lib/archive/cookie";
import { loadSession, saveSession, saveStory } from "@/lib/archive/store";
import type { StoryLine } from "@/lib/archive/types";
import { GOODBYE } from "@/lib/interview/copy";
import { speakInterview } from "@/lib/interview/speak";
import { SarvamError } from "@/lib/sarvam/errors";
import { translate } from "@/lib/sarvam/translate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { sessionId?: string };
  if (!body.sessionId) return NextResponse.json({ error: "Missing conversation." }, { status: 400 });
  try {
    const archive = await archiveId();
    const session = await loadSession(archive, body.sessionId);
    if (!session) return NextResponse.json({ error: "This conversation was not found." }, { status: 404 });

    const answers = session.turns.filter((t) => t.role === "elder" && t.kind === "answer" && t.clip && t.text.trim());
    // Consent is the first elder answer. A story needs speech after that.
    const storyAnswers = session.status === "consent" ? [] : answers.slice(1);
    let storyId: string | null = null;
    if (storyAnswers.length) {
      const lines: StoryLine[] = [];
      for (const turn of storyAnswers) {
        const en =
          session.lang === "en-IN"
            ? turn.text
            : await translate(turn.text, session.lang, "en-IN", "casual");
        lines.push({
          clip: turn.clip!,
          native: turn.text,
          en,
          words: turn.words ?? [],
        });
      }
      storyId = crypto.randomUUID();
      const title = lines[0].en.split(/\s+/).slice(0, 7).join(" ") || "A recorded conversation";
      await saveStory(archive, {
        id: storyId,
        sessionId: session.id,
        lang: session.lang,
        title,
        recordedAt: new Date().toISOString(),
        lines,
      });
    }

    session.status = "ended";
    session.turns.push({ role: "interviewer", kind: "goodbye", text: GOODBYE[session.lang] });
    await saveSession(archive, session);
    const spoken = await speakInterview(GOODBYE[session.lang], session.lang);
    return NextResponse.json({
      phase: "ended",
      storyId,
      kept: Boolean(storyId),
      ...spoken,
    });
  } catch (e) {
    if (e instanceof SarvamError) {
      return NextResponse.json({ error: "The goodbye could not be spoken." }, { status: e.status === 402 ? 402 : 502 });
    }
    const message = e instanceof Error ? e.message : "Could not end";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
