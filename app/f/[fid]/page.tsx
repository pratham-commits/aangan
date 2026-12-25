import { redirect } from "next/navigation";
import { CourtyardRoom } from "@/components/CourtyardRoom";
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

  const { data: members } = await admin.from("family_members").select("role, person_id").eq("family_id", fid);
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

  return (
    <div className="mx-auto max-w-[880px] px-5 py-6 md:px-8">
      <SiteHeader />
      <CourtyardRoom
        title={family.name}
        stories={realStories.map((story) => ({
          id: story.id,
          title: story.title_en,
          recordedAt: story.recorded_at,
          teller: names.get(story.teller_id),
          lines: story.lines,
        }))}
      />

      <section className="mt-12 border-t border-rule pt-6">
        <p className="text-ink-2">Share this link with someone who should hear the same recordings.</p>
        <p className="mt-3 break-all text-[15px] leading-[22px] text-ink">/join/{family.invite_code}</p>
        <ul className="mt-4 space-y-1 text-[15px] leading-[22px] text-ink-2">
          {(members ?? []).map((member) => (
            <li key={`${member.person_id}-${member.role}`}>
              {member.person_id ? names.get(member.person_id) ?? "Family member" : "Family member"}
              {member.role === "admin" ? " · started this family" : ""}
            </li>
          ))}
        </ul>
      </section>

      <form action="/api/auth/signout" method="post" className="mt-10">
        <button type="submit" className="inline-flex min-h-12 items-center text-ink">
          Sign out
        </button>
      </form>
    </div>
  );
}
