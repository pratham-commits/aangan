import { NextResponse } from "next/server";
import { supabaseConfigured, supabaseUrl } from "@/lib/supabase/env";
import { adminConfigured } from "@/lib/supabase/admin";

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
  return NextResponse.json({
    ok: true,
    sarvamKeyPresent: Boolean(process.env.SARVAM_API_KEY),
    supabasePublicConfigured: supabaseConfigured(),
    supabaseSecretConfigured: adminConfigured(),
    supabaseReachable,
  });
}
