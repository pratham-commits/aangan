import "server-only";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";
import type { NoteRecord, SessionRecord, StoryRecord } from "./types";

const BUCKET = "aangan";

function safeId(id: string) {
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(id)) throw new Error("Invalid archive id");
  return id;
}

async function bucket() {
  if (!adminConfigured()) throw new Error("Supabase secret key is not configured");
  const admin = createAdminClient();
  const { data } = await admin.storage.listBuckets();
  if (!data?.some((b) => b.name === BUCKET)) {
    const { error } = await admin.storage.createBucket(BUCKET, { public: false });
    if (error && !/already exists/i.test(error.message)) throw new Error("Could not open the private archive");
  }
  return admin.storage.from(BUCKET);
}

export async function putBytes(path: string, bytes: Buffer, contentType: string) {
  const store = await bucket();
  const { error } = await store.upload(path, bytes, { contentType, upsert: true });
  if (error) throw new Error("Could not save the recording");
}

export async function getBytes(path: string): Promise<{ bytes: Buffer; contentType: string } | null> {
  const store = await bucket();
  const { data, error } = await store.download(path);
  if (error || !data) return null;
  const bytes = Buffer.from(await data.arrayBuffer());
  return { bytes, contentType: data.type || "application/octet-stream" };
}

async function putJson(path: string, value: unknown) {
  await putBytes(path, Buffer.from(JSON.stringify(value)), "application/json");
}

async function getJson<T>(path: string): Promise<T | null> {
  const file = await getBytes(path);
  if (!file) return null;
  return JSON.parse(file.bytes.toString("utf8")) as T;
}

async function listJson<T>(prefix: string): Promise<T[]> {
  const store = await bucket();
  const { data, error } = await store.list(prefix, { limit: 100 });
  if (error || !data) return [];
  const out: T[] = [];
  for (const item of data) {
    if (!item.name.endsWith(".json")) continue;
    const row = await getJson<T>(`${prefix}/${item.name}`);
    if (row) out.push(row);
  }
  return out;
}

export function audioPath(archive: string, name: string) {
  return `${safeId(archive)}/audio/${name}`;
}

export async function saveSession(archive: string, session: SessionRecord) {
  await putJson(`${safeId(archive)}/sessions/${session.id}.json`, session);
}

export async function loadSession(archive: string, sessionId: string) {
  return getJson<SessionRecord>(`${safeId(archive)}/sessions/${safeId(sessionId)}.json`);
}

export async function saveStory(archive: string, story: StoryRecord) {
  await putJson(`${safeId(archive)}/stories/${story.id}.json`, story);
}

export async function loadStory(archive: string, storyId: string) {
  return getJson<StoryRecord>(`${safeId(archive)}/stories/${safeId(storyId)}.json`);
}

export async function listStories(archive: string) {
  const rows = await listJson<StoryRecord>(`${safeId(archive)}/stories`);
  return rows.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}

export async function saveNote(archive: string, note: NoteRecord) {
  await putJson(`${safeId(archive)}/notes/${note.id}.json`, note);
}

export async function listNotes(archive: string) {
  const rows = await listJson<NoteRecord>(`${safeId(archive)}/notes`);
  return rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function ownedPath(archive: string, path: string) {
  const prefix = `${safeId(archive)}/`;
  return path.startsWith(prefix) && !path.includes("..") && !path.includes("//");
}
