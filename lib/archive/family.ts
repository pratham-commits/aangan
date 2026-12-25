import "server-only";
import { cookies } from "next/headers";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";

const COOKIE = "aangan_family";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type Household = {
  familyId: string;
  speakerId: string;
  listenerId: string;
};

export type SignedInUser = {
  id: string;
  email: string | null;
};

function admin() {
  if (!adminConfigured()) throw new Error("Supabase secret key is not configured");
  return createAdminClient();
}

export async function currentUser(): Promise<SignedInUser | null> {
  if (!supabaseConfigured()) return null;
  try {
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return { id: data.user.id, email: data.user.email ?? null };
  } catch {
    return null;
  }
}

async function readFamilyCookie(): Promise<string | null> {
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  return value && UUID.test(value) ? value : null;
}

export async function writeFamilyCookie(familyId: string) {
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

async function membership(userId: string) {
  const { data } = await admin()
    .from("family_members")
    .select("family_id, person_id, role")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();
  return data;
}

function personName(email: string | null) {
  const local = (email ?? "").split("@")[0]?.trim();
  return local && local.length <= 80 ? local : "Family member";
}

async function ensureRolePeople(familyId: string) {
  const existing = await peopleFor(familyId);
  if (existing && existing.speakerId !== existing.listenerId) return existing;
  const client = admin();
  const { data: people } = await client.from("people").select("id, is_elder").eq("family_id", familyId);
  const rows = people ?? [];
  const inserts = [];
  if (!rows.some((p) => p.is_elder)) {
    inserts.push({
      family_id: familyId,
      display_name: "Speaker",
      relation_label: "The person recording",
      primary_lang: "gu-IN",
      is_elder: true,
    });
  }
  if (rows.filter((p) => !p.is_elder).length === 0 && inserts.length < 2) {
    inserts.push({
      family_id: familyId,
      display_name: "Listener",
      relation_label: "The person listening",
      primary_lang: "en-IN",
      is_elder: false,
    });
  }
  if (inserts.length) await client.from("people").insert(inserts);
  const household = await peopleFor(familyId);
  if (!household) throw new Error("Could not open this household");
  return household;
}

async function addMember(familyId: string, user: SignedInUser, role: "admin" | "member") {
  const client = admin();
  const existing = await membership(user.id);
  if (existing?.family_id === familyId) return existing;
  if (existing) throw new Error("This account already belongs to a family.");
  const { data: person, error: personError } = await client
    .from("people")
    .insert({
      family_id: familyId,
      display_name: personName(user.email),
      relation_label: role === "admin" ? "Started this family" : "Joined this family",
      primary_lang: "en-IN",
      is_elder: false,
    })
    .select("id")
    .single();
  if (personError || !person) throw new Error("Could not add this person");
  const { error } = await client.from("family_members").insert({
    family_id: familyId,
    user_id: user.id,
    person_id: person.id,
    role,
  });
  if (error) throw new Error("Could not join this family");
  return { family_id: familyId, person_id: person.id, role };
}

/** Existing household for this browser or signed-in family. Does not create one. */
export async function existingHousehold(): Promise<Household | null> {
  const user = await currentUser();
  if (user) {
    const member = await membership(user.id);
    if (member) {
      await writeFamilyCookie(member.family_id);
      return peopleFor(member.family_id);
    }
  }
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
  if (existing) return ensureRolePeople(existing.familyId);
  const client = admin();
  const { data: family, error } = await client.from("families").insert({ name: "This household" }).select("id").single();
  if (error || !family) throw new Error("Could not open this household");
  await ensureRolePeople(family.id);
  await writeFamilyCookie(family.id);
  const user = await currentUser();
  if (user && !(await familyIdForUser(user.id))) await claimCookieFamily(user);
  const household = await peopleFor(family.id);
  if (!household) throw new Error("Could not open this household");
  return household;
}

export async function familyIdForUser(userId: string): Promise<string | null> {
  const member = await membership(userId);
  return member?.family_id ?? null;
}

async function claimCookieFamily(user: SignedInUser): Promise<string | null> {
  const familyId = await readFamilyCookie();
  if (!familyId) return null;
  const client = admin();
  const { data: family } = await client.from("families").select("id").eq("id", familyId).maybeSingle();
  if (!family) return null;
  const { count } = await client
    .from("family_members")
    .select("user_id", { count: "exact", head: true })
    .eq("family_id", familyId);
  if ((count ?? 0) > 0) return null;
  await ensureRolePeople(familyId);
  await addMember(familyId, user, "admin");
  await client.from("families").update({ created_by: user.id }).eq("id", familyId);
  await writeFamilyCookie(familyId);
  return familyId;
}

export async function createFamilyForUser(user: SignedInUser, name: string): Promise<string> {
  const trimmed = name.trim();
  if (trimmed.length < 1 || trimmed.length > 80) throw new Error("Name the family in 80 characters or fewer.");
  const already = await familyIdForUser(user.id);
  if (already) {
    await admin().from("families").update({ name: trimmed }).eq("id", already);
    await writeFamilyCookie(already);
    return already;
  }
  const claimed = await claimCookieFamily(user);
  if (claimed) {
    await admin().from("families").update({ name: trimmed, created_by: user.id }).eq("id", claimed);
    return claimed;
  }
  const client = admin();
  const { data: family, error } = await client
    .from("families")
    .insert({ name: trimmed, created_by: user.id })
    .select("id")
    .single();
  if (error || !family) throw new Error("Could not create this family");
  await ensureRolePeople(family.id);
  await addMember(family.id, user, "admin");
  await writeFamilyCookie(family.id);
  return family.id;
}

/** After sign-in: keep an existing family, or claim this browser's unclaimed household. */
export async function settleSignedInUser(user: SignedInUser): Promise<string | null> {
  const existing = await familyIdForUser(user.id);
  if (existing) {
    await writeFamilyCookie(existing);
    return existing;
  }
  return claimCookieFamily(user);
}

export async function joinFamilyByCode(user: SignedInUser, code: string): Promise<string> {
  const invite = code.trim().toLowerCase();
  if (!/^[a-f0-9]{12}$/.test(invite)) throw new Error("That invite link is not valid.");
  const already = await familyIdForUser(user.id);
  const { data: family } = await admin().from("families").select("id").eq("invite_code", invite).maybeSingle();
  if (!family) throw new Error("That invite link is not valid.");
  if (already && already !== family.id) throw new Error("This account already belongs to a family.");
  if (already === family.id) {
    await writeFamilyCookie(family.id);
    return family.id;
  }
  await addMember(family.id, user, "member");
  await writeFamilyCookie(family.id);
  return family.id;
}

export async function familyNameForInvite(code: string): Promise<string | null> {
  const invite = code.trim().toLowerCase();
  if (!/^[a-f0-9]{12}$/.test(invite)) return null;
  const { data } = await admin().from("families").select("name").eq("invite_code", invite).maybeSingle();
  return data?.name ?? null;
}
