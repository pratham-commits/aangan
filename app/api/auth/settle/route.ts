import { NextResponse } from "next/server";
import { safeNext } from "@/lib/auth/redirect";
import { currentUser, familyIdForUser, settleSignedInUser } from "@/lib/archive/family";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { next?: string };
  const next = safeNext(body.next);
  const familyId = (await settleSignedInUser(user)) ?? (await familyIdForUser(user.id));
  if (next) return NextResponse.json({ path: next });
  if (familyId) return NextResponse.json({ path: `/f/${familyId}` });
  return NextResponse.json({ path: "/new" });
}
