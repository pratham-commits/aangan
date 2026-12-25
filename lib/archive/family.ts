import "server-only";
import { cookies } from "next/headers";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";

const COOKIE = "aangan_family";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type Household = {
  familyId: string;
  speakerId: string;
  listenerId: string;
};

function admin() {
  if (!adminConfigured()) throw new Error("Supabase secret key is not configured");
  return createAdminClient();
}

async function readFamilyCookie(): Promise<string | null> {
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  return value && UUID.test(value) ? value : null;
}

async function writeFamilyCookie(familyId: string) {
  const jar = await cookies();
  jar.set(COOKIE, familyId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 180,
  });
}

async function peopleFor(familyId: string): Promise<Household | null> {
  const { data, error } = await admin()
    .from("people")
    .select("id, display_name, is_elder")
    .eq("family_id", familyId);
  if (error || !data?.length) return null;
  const speaker = data.find((p) => p.is_elder) ?? data[0];
  const listener = data.find((p) => p.id !== speaker.id) ?? speaker;
  return { familyId, speakerId: speaker.id, listenerId: listener.id };
}

/** Existing household for this browser. Does not create one. */
export async function existingHousehold(): Promise<Household | null> {
  const familyId = await readFamilyCookie();
  if (!familyId) return null;
  const { data } = await admin().from("families").select("id").eq("id", familyId).maybeSingle();
  if (!data) return null;
  return peopleFor(familyId);
}

/**
 * A household row so sessions and notes can be stored.
 * Names are roles, not invented relatives. No recordings are created here.
 */
export async function ensureHousehold(): Promise<Household> {
  const existing = await existingHousehold();
  if (existing) return existing;
  const client = admin();
  const { data: family, error } = await client
    .from("families")
    .insert({ name: "This household" })
    .select("id")
    .single();
  if (error || !family) throw new Error("Could not open this household");
  const { data: people, error: peopleError } = await client
    .from("people")
    .insert([
      {
        family_id: family.id,
        display_name: "Speaker",
        relation_label: "The person recording",
        primary_lang: "gu-IN",
        is_elder: true,
      },
      {
        family_id: family.id,
        display_name: "Listener",
        relation_label: "The person listening",
        primary_lang: "en-IN",
        is_elder: false,
      },
    ])
    .select("id, is_elder");
  if (peopleError || !people || people.length < 2) throw new Error("Could not open this household");
  await writeFamilyCookie(family.id);
  const speaker = people.find((p) => p.is_elder) ?? people[0];
  const listener = people.find((p) => p.id !== speaker.id) ?? people[1];
  return { familyId: family.id, speakerId: speaker.id, listenerId: listener.id };
}
