import "server-only";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";

export type SarvamCallLog = {
  endpoint: string;
  product: string;
  model?: string;
  status: number;
  latencyMs: number;
  requestId?: string;
};

/** Best-effort log. Missing table or secret must not fail the Sarvam call. */
export async function logSarvamCall(entry: SarvamCallLog): Promise<void> {
  if (!adminConfigured()) return;
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("sarvam_calls").insert({
      endpoint: entry.endpoint,
      product: entry.product,
      model: entry.model ?? null,
      status: entry.status,
      latency_ms: entry.latencyMs,
      request_id: entry.requestId ?? null,
    });
    if (error) {
      console.info("sarvam_calls insert skipped", error.code ?? "unknown");
    }
  } catch {
    console.info("sarvam_calls insert skipped");
  }
}
