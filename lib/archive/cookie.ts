import "server-only";
import { cookies } from "next/headers";

const COOKIE = "aangan_archive";
const ID = /^[a-f0-9]{32}$/;

/** One private archive per browser. Recordings are never shared across visitors. */
export async function archiveId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(COOKIE)?.value;
  if (existing && ID.test(existing)) return existing;
  const id = crypto.randomUUID().replaceAll("-", "");
  jar.set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 180,
  });
  return id;
}

export async function existingArchiveId(): Promise<string | null> {
  const jar = await cookies();
  const existing = jar.get(COOKIE)?.value;
  return existing && ID.test(existing) ? existing : null;
}
