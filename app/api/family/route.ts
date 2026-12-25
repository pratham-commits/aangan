import { NextResponse } from "next/server";
import { createFamilyForUser, currentUser, joinFamilyByCode } from "@/lib/archive/family";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { action?: string; name?: string; code?: string };
  try {
    if (body.action === "join") {
      const familyId = await joinFamilyByCode(user, body.code ?? "");
      return NextResponse.json({ familyId });
    }
    const familyId = await createFamilyForUser(user, body.name ?? "");
    return NextResponse.json({ familyId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save this family.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
