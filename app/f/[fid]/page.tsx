import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { currentUser, familyIdForUser } from "@/lib/archive/family";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function CourtyardPage({ params }: { params: Promise<{ fid: string }> }) {
  const { fid } = await params;
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/f/${fid}`)}`);
  const memberFamily = await familyIdForUser(user.id);
  if (!memberFamily || memberFamily !== fid) redirect(memberFamily ? `/f/${memberFamily}` : "/new");

  const admin = createAdminClient();
  const { data: family } = await admin.from("families").select("id, name, invite_code").eq("id", fid).maybeSingle();
  if (!family) redirect("/new");

  const { data: members } = await admin
    .from("family_members")
    .select("role, person_id")
    .eq("family_id", fid);
  const personIds = (members ?? []).map((m) => m.person_id).filter((id): id is string => Boolean(id));
  const { data: people } = personIds.length
    ? await admin.from("people").select("id, display_name").in("id", personIds)
    : { data: [] as { id: string; display_name: string }[] };
  const names = new Map((people ?? []).map((p) => [p.id, p.display_name]));

  const { data: stories } = await admin
    .from("stories")
    .select("id, title_en, recorded_at, lines, teller_id")
    .eq("family_id", fid)
    .eq("status", "ready")
    .order("recorded_at", { ascending: false });
  const realStories = (stories ?? []).filter((story) => Array.isArray(story.lines) && story.lines.length > 0);
  const tellerIds = [...new Set(realStories.map((s) => s.teller_id))];
  const { data: tellers } = tellerIds.length
    ? await admin.from("people").select("id, display_name").in("id", tellerIds)
    : { data: [] as { id: string; display_name: string }[] };
  const tellerName = new Map((tellers ?? []).map((p) => [p.id, p.display_name]));

  return (
    <div className="mx-auto max-w-[880px] px-6 py-8">
      <SiteHeader />
      <p className="label-strip mt-10">Courtyard</p>
      <h1 className="mt-3 font-display text-[40px] leading-tight">{family.name}</h1>
      <p className="mt-4 max-w-[60ch] text-ink-2">
        Only stories this family has actually recorded appear here. Aangan does not invent transcripts.
      </p>

      <section className="mt-10 border border-rule bg-card p-5">
        <p className="label-strip">Invite</p>
        <p className="mt-3 text-ink-2">Share this link with someone who should hear the same recordings.</p>
        <p className="mt-3 break-all font-mono text-sm">/join/{family.invite_code}</p>
        <ul className="mt-4 space-y-1 text-sm text-ink-2">
          {(members ?? []).map((member) => (
            <li key={`${member.person_id}-${member.role}`}>
              {member.person_id ? names.get(member.person_id) ?? "Family member" : "Family member"}
              {member.role === "admin" ? " · started this family" : ""}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <p className="label-strip">Stories</p>
        {realStories.length === 0 ? (
          <div className="mt-6">
            <p className="font-display text-[32px] italic">Nobody has told this story yet.</p>
            <p className="mt-4 max-w-[60ch] text-ink-2">
              A story appears here only after a real recording. The demo family is not used as a stand-in.
            </p>
            <p className="mt-6">
              <Link href="/interview" className="text-indigo underline-offset-4 hover:underline">
                Start a conversation
              </Link>
            </p>
          </div>
        ) : (
          <ul className="mt-6 space-y-4">
            {realStories.map((story) => (
              <li key={story.id} className="border border-rule bg-card p-5 shadow-lift">
                <p className="label-strip">
                  {tellerName.get(story.teller_id) ?? "Speaker"} · {new Date(story.recorded_at).toLocaleDateString("en-IN")}
                </p>
                <Link href={`/stories/${story.id}`} className="mt-2 block font-display text-[28px] hover:underline">
                  {story.title_en}
                </Link>
                <p className="mt-2 text-sm text-ink-2">{story.lines.length} recorded lines</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form action="/api/auth/signout" method="post" className="mt-12">
        <button type="submit" className="text-indigo underline-offset-4 hover:underline">
          Sign out
        </button>
      </form>
    </div>
  );
}
