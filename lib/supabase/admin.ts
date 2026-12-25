import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

function secretKey(): string {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ""
  );
}

export function adminConfigured(): boolean {
  return Boolean(supabaseUrl() && secretKey());
}

/** Service-role client. Server only. Callers must scope every query by family. */
export function createAdminClient(): SupabaseClient {
  const url = supabaseUrl();
  const key = secretKey();
  if (!url || !key) {
    throw new Error("Supabase URL or secret key is missing");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
