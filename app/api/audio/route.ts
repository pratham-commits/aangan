import { NextResponse } from "next/server";
import { existingArchiveId } from "@/lib/archive/cookie";
import { getBytes, ownedPath } from "@/lib/archive/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const archive = await existingArchiveId();
  const path = new URL(req.url).searchParams.get("path") ?? "";
  if (!archive || !ownedPath(archive, path)) {
    return NextResponse.json({ error: "Recording not found." }, { status: 404 });
  }
  const file = await getBytes(path);
  if (!file) return NextResponse.json({ error: "Recording not found." }, { status: 404 });
  const type = path.endsWith(".mp3") ? "audio/mpeg" : path.endsWith(".mp4") ? "audio/mp4" : file.contentType || "audio/webm";
  return new NextResponse(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "private, no-store",
    },
  });
}
