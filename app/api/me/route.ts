import { NextResponse } from "next/server";
import { currentUser, familyIdForUser } from "@/lib/archive/family";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ signedIn: false });
  const familyId = await familyIdForUser(user.id);
  return NextResponse.json({ signedIn: true, email: user.email, familyId });
}
