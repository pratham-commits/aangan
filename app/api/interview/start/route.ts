import { NextResponse } from "next/server";
import { archiveId } from "@/lib/archive/cookie";
import { saveSession } from "@/lib/archive/store";
import { CONSENT } from "@/lib/interview/copy";
import { speakInterview } from "@/lib/interview/speak";
import { isLang } from "@/lib/sarvam/languages";
import { SarvamError } from "@/lib/sarvam/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { lang?: string };
  const lang = body.lang && isLang(body.lang) ? body.lang : "gu-IN";
  try {
    const archive = await archiveId();
    const id = crypto.randomUUID();
    const spoken = await speakInterview(CONSENT[lang], lang);
    await saveSession(archive, {
      id,
      lang,
      status: "consent",
      startedAt: new Date().toISOString(),
      turns: [{ role: "interviewer", kind: "consent", text: CONSENT[lang] }],
    });
    return NextResponse.json({ sessionId: id, lang, phase: "consent", ...spoken });
  } catch (e) {
    if (e instanceof SarvamError) {
      return NextResponse.json(
        { error: e.status === 402 ? "Sarvam credits are empty. The conversation did not start." : "The interviewer could not speak just now." },
        { status: e.status === 402 ? 402 : 502 },
      );
    }
    const message = e instanceof Error ? e.message : "Could not start";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
