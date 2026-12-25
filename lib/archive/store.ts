import "server-only";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";
import { ensureHousehold, existingHousehold } from "./family";
import type { NoteRecord, SessionRecord, SessionTurn, StoryRecord } from "./types";
import type { Lang } from "@/lib/sarvam/languages";
import { isLang } from "@/lib/sarvam/languages";

const AUDIO_BUCKET = "audio";
const LEGACY_BUCKET = "aangan";

function admin() {
  if (!adminConfigured()) throw new Error("Supabase secret key is not configured");
  return createAdminClient();
}

function asLang(value: string | null | undefined, fallback: Lang): Lang {
  return value && isLang(value) ? value : fallback;
}

export async function putBytes(path: string, bytes: Buffer, contentType: string) {
  const { error } = await admin().storage.from(AUDIO_BUCKET).upload(path, bytes, { contentType, upsert: true });
  if (error) throw new Error("Could not save the recording");
}

export async function getBytes(path: string): Promise<{ bytes: Buffer; contentType: string } | null> {
  for (const bucket of [AUDIO_BUCKET, LEGACY_BUCKET]) {
    const { data, error } = await admin().storage.from(bucket).download(path);
    if (!error && data) {
      return { bytes: Buffer.from(await data.arrayBuffer()), contentType: data.type || "application/octet-stream" };
    }
  }
  return null;
}

export async function audioPath(name: string) {
  const household = await ensureHousehold();
  return `${household.familyId}/${name}`;
}

export async function ownedPath(path: string) {
  if (!path || path.includes("..") || path.includes("//")) return false;
  const household = await existingHousehold();
  if (household && path.startsWith(`${household.familyId}/`)) return true;
  // Older browser-bucket recordings stay readable only to that browser.
  const { existingArchiveId } = await import("./cookie");
  const archive = await existingArchiveId();
  return Boolean(archive && path.startsWith(`${archive}/`));
}

function dbStatus(status: SessionRecord["status"]) {
  return status === "ended" ? "ready" : "live";
}

export async function saveSession(session: SessionRecord) {
  const household = await ensureHousehold();
  const client = admin();
  const { error } = await client.from("sessions").upsert({
    id: session.id,
    family_id: household.familyId,
    elder_id: household.speakerId,
    lang: session.lang,
    started_at: session.startedAt,
    ended_at: session.status === "ended" ? new Date().toISOString() : null,
    status: dbStatus(session.status),
    topic_plan: { phase: session.status },
  });
  if (error) throw new Error("Could not save the conversation");
  await client.from("turns").delete().eq("session_id", session.id);
  if (!session.turns.length) return;
  const { error: turnError } = await client.from("turns").insert(
    session.turns.map((turn, idx) => ({
      session_id: session.id,
      idx,
      role: turn.role,
      text_native: turn.text,
      audio_path: turn.clip ?? null,
      prism: { kind: turn.kind, words: turn.words ?? [] },
    })),
  );
  if (turnError) throw new Error("Could not save the conversation");
}

export async function loadSession(sessionId: string): Promise<SessionRecord | null> {
  const household = await existingHousehold();
  if (!household) return null;
  const client = admin();
  const { data: session } = await client
    .from("sessions")
    .select("id, lang, started_at, status, topic_plan")
    .eq("id", sessionId)
    .eq("family_id", household.familyId)
    .maybeSingle();
  if (!session) return null;
  const { data: turns } = await client
    .from("turns")
    .select("role, text_native, audio_path, prism, idx")
    .eq("session_id", sessionId)
    .order("idx", { ascending: true });
  const phase = (session.topic_plan as { phase?: SessionRecord["status"] } | null)?.phase;
  return {
    id: session.id,
    lang: asLang(session.lang, "gu-IN"),
    status: phase ?? (session.status === "ready" ? "ended" : "talking"),
    startedAt: session.started_at,
    turns: (turns ?? []).map((turn) => {
      const meta = (turn.prism ?? {}) as { kind?: SessionTurn["kind"]; words?: SessionTurn["words"] };
      return {
        role: turn.role === "elder" ? "elder" : "interviewer",
        kind: meta.kind ?? (turn.role === "elder" ? "answer" : "question"),
        text: turn.text_native ?? "",
        clip: turn.audio_path ?? undefined,
        words: meta.words,
      };
    }),
  };
}

export async function saveStory(story: StoryRecord) {
  const household = await ensureHousehold();
  const transcriptNative = story.lines.map((line) => line.native).join("\n");
  const transcriptEn = story.lines.map((line) => line.en).join("\n");
  const { error } = await admin().from("stories").upsert({
    id: story.id,
    family_id: household.familyId,
    teller_id: household.speakerId,
    session_id: story.sessionId,
    source: "interview",
    lang: story.lang,
    title_en: story.title,
    transcript_native: transcriptNative,
    transcript_en: transcriptEn,
    lines: story.lines,
    audio_path: story.lines[0]?.clip ?? `${household.familyId}/missing`,
    timing_quality: story.lines.some((line) => line.words.length) ? "exact" : "approx",
    status: "ready",
    recorded_at: story.recordedAt,
  });
  if (error) throw new Error("Could not save the story");
}

function storyFromRow(row: {
  id: string;
  session_id: string | null;
  lang: string;
  title_en: string;
  recorded_at: string;
  lines: StoryRecord["lines"] | null;
}): StoryRecord {
  return {
    id: row.id,
    sessionId: row.session_id ?? "",
    lang: asLang(row.lang, "gu-IN"),
    title: row.title_en,
    recordedAt: row.recorded_at,
    lines: Array.isArray(row.lines) ? row.lines : [],
  };
}

export async function loadStory(storyId: string) {
  const household = await existingHousehold();
  if (!household) return null;
  const { data } = await admin()
    .from("stories")
    .select("id, session_id, lang, title_en, recorded_at, lines")
    .eq("id", storyId)
    .eq("family_id", household.familyId)
    .eq("status", "ready")
    .maybeSingle();
  return data ? storyFromRow(data) : null;
}

export async function listStories() {
  const household = await existingHousehold();
  if (!household) return [];
  const { data } = await admin()
    .from("stories")
    .select("id, session_id, lang, title_en, recorded_at, lines")
    .eq("family_id", household.familyId)
    .eq("status", "ready")
    .order("recorded_at", { ascending: false });
  return (data ?? []).map(storyFromRow);
}

async function threadId(household: { familyId: string; speakerId: string; listenerId: string }) {
  const personA = household.speakerId < household.listenerId ? household.speakerId : household.listenerId;
  const personB = household.speakerId < household.listenerId ? household.listenerId : household.speakerId;
  const client = admin();
  const { data: existing } = await client
    .from("note_threads")
    .select("id")
    .eq("family_id", household.familyId)
    .eq("person_a", personA)
    .eq("person_b", personB)
    .maybeSingle();
  if (existing) return existing.id;
  const { data, error } = await client
    .from("note_threads")
    .insert({ family_id: household.familyId, person_a: personA, person_b: personB })
    .select("id")
    .single();
  if (error || !data) throw new Error("Could not open the note thread");
  return data.id;
}

export async function saveNote(note: NoteRecord) {
  const household = await ensureHousehold();
  const thread = await threadId(household);
  const { error } = await admin().from("notes").insert({
    id: note.id,
    thread_id: thread,
    sender_id: household.listenerId,
    recipient_id: household.speakerId,
    original_audio_path: note.originalClip,
    original_lang: note.fromLang,
    transcript: note.originalText,
    translated_text: note.translatedText,
    translated_lang: note.toLang,
    translated_audio_path: note.translatedClip,
    status: "ready",
    created_at: note.createdAt,
  });
  if (error) throw new Error("Could not save the note");
  await admin().from("note_threads").update({ last_note_at: note.createdAt }).eq("id", thread);
}

export async function listNotes(): Promise<NoteRecord[]> {
  const household = await existingHousehold();
  if (!household) return [];
  const client = admin();
  const { data: threads } = await client.from("note_threads").select("id").eq("family_id", household.familyId);
  const ids = (threads ?? []).map((t) => t.id);
  if (!ids.length) return [];
  const { data } = await client
    .from("notes")
    .select("id, created_at, original_lang, translated_lang, transcript, translated_text, original_audio_path, translated_audio_path")
    .in("thread_id", ids)
    .order("created_at", { ascending: true });
  return (data ?? []).map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    fromLang: asLang(row.original_lang, "en-IN"),
    toLang: asLang(row.translated_lang, "gu-IN"),
    originalText: row.transcript ?? "",
    translatedText: row.translated_text ?? row.transcript ?? "",
    originalClip: row.original_audio_path,
    translatedClip: row.translated_audio_path,
  }));
}
