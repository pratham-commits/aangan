import { NextResponse } from "next/server";
import { matchStories } from "@/lib/archive/match";
import { listStories } from "@/lib/archive/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { q?: string };
  const q = (body.q ?? "").trim();
  if (!q) return NextResponse.json({ error: "Ask a question." }, { status: 400 });
  const stories = await listStories();
  if (!stories.length) {
    return NextResponse.json({
      status: "empty",
      message: "Nobody in the family has talked about this yet.",
      detail: "A story appears only after a real recording.",
    });
  }
  const hits = matchStories(stories, q);
  if (!hits.length) {
    return NextResponse.json({
      status: "empty",
      message: "Nobody in the family has talked about this yet.",
      detail: "A story appears only after a real recording.",
    });
  }
  return NextResponse.json({
    status: "found",
    framing: "This is from a recording kept for this household.",
    results: hits,
  });
}
