import { NextResponse } from "next/server";
import { existingArchiveId } from "@/lib/archive/cookie";
import { matchStories } from "@/lib/archive/match";
import { listStories } from "@/lib/archive/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { q?: string };
  const q = (body.q ?? "").trim();
  if (!q) return NextResponse.json({ error: "Ask a question." }, { status: 400 });
  const archive = await existingArchiveId();
  const stories = archive ? await listStories(archive) : [];
  if (!stories.length) {
    return NextResponse.json({
      status: "empty",
      message: "Nobody has told this story yet.",
      detail: "The archive is empty until a real recording exists. Aangan does not invent an answer.",
    });
  }
  const hits = matchStories(stories, q);
  if (!hits.length) {
    return NextResponse.json({
      status: "empty",
      message: "Nobody has told this story yet.",
      detail: "No recorded line matches that question. Aangan does not invent an answer.",
    });
  }
  return NextResponse.json({
    status: "found",
    framing: "This is from a recording kept in this browser's archive.",
    results: hits,
  });
}
