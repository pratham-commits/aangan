import { NextResponse } from "next/server";
import { supabaseConfigured, supabaseUrl } from "@/lib/supabase/env";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const url = supabaseUrl();
  let supabaseReachable = false;
  if (url) {
    try {
      const res = await fetch(`${url}/auth/v1/health`, { cache: "no-store" });
      supabaseReachable = res.ok || res.status === 401;
    } catch {
      supabaseReachable = false;
    }
  }
  let tablesReachable = false;
  if (adminConfigured()) {
    try {
      const admin = createAdminClient();
      const families = await admin.from("families").select("id").limit(1);
      const sessions = await admin.from("sessions").select("id").limit(1);
      const stories = await admin.from("stories").select("id").limit(1);
      const notes = await admin.from("notes").select("id").limit(1);
      tablesReachable = !families.error && !sessions.error && !stories.error && !notes.error;
    } catch {
      tablesReachable = false;
    }
  }
  return NextResponse.json({
    ok: true,
    sarvamKeyPresent: Boolean(process.env.SARVAM_API_KEY),
    supabasePublicConfigured: supabaseConfigured(),
    supabaseSecretConfigured: adminConfigured(),
    supabaseReachable,
    tablesReachable,
  });
}
