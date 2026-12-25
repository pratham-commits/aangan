import { NextResponse } from "next/server";
import { listStories, loadStory } from "@/lib/archive/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (id) {
    const story = await loadStory(id);
    if (!story) return NextResponse.json({ error: "Story not found." }, { status: 404 });
    return NextResponse.json({ story });
  }
  const stories = await listStories();
  return NextResponse.json({
    stories: stories.map((s) => ({
      id: s.id,
      title: s.title,
      lang: s.lang,
      recordedAt: s.recordedAt,
      lines: s.lines.length,
    })),
  });
}
