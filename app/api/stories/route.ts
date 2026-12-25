import { NextResponse } from "next/server";
import { existingArchiveId } from "@/lib/archive/cookie";
import { listStories, loadStory } from "@/lib/archive/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const archive = await existingArchiveId();
  if (!archive) return NextResponse.json({ stories: [] });
  const id = new URL(req.url).searchParams.get("id");
  if (id) {
    const story = await loadStory(archive, id);
    if (!story) return NextResponse.json({ error: "Story not found." }, { status: 404 });
    return NextResponse.json({ story });
  }
  const stories = await listStories(archive);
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
