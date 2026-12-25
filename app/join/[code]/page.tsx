import Link from "next/link";
import { currentUser, familyIdForUser, familyNameForInvite } from "@/lib/archive/family";
import { createAdminClient } from "@/lib/supabase/admin";
import { JoinForm } from "./form";

export const dynamic = "force-dynamic";

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const name = await familyNameForInvite(code);
  const user = await currentUser();
  const familyId = user ? await familyIdForUser(user.id) : null;
  const inviteFamily = name
    ? (await createAdminClient().from("families").select("id").eq("invite_code", code.trim().toLowerCase()).maybeSingle()).data
    : null;

  return (
    <div className="mx-auto max-w-[520px] px-5 py-16">
      <Link href="/" className="font-display text-[22px] italic text-ink">
        Aangan
      </Link>
      {!name ? (
        <>
          <h1 className="mt-8 font-display text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">That invite link is not valid.</h1>
          <p className="mt-6">
            <Link href="/" className="inline-flex min-h-12 items-center text-ink">
              Back to Aangan
            </Link>
          </p>
        </>
      ) : (
        <>
          <h1 className="mt-8 font-display text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">Join {name}.</h1>
          <p className="mt-4 text-ink-2">The courtyard shows only stories this family has actually recorded.</p>
          {!user ? (
            <p className="mt-8">
              <Link
                href={`/login?next=${encodeURIComponent(`/join/${code}`)}`}
                className="inline-flex h-12 items-center bg-ink px-5 text-[15px] text-foam"
              >
                Sign in to join
              </Link>
            </p>
          ) : familyId && inviteFamily && familyId === inviteFamily.id ? (
            <JoinForm code={code} alreadyIn={familyId} />
          ) : (
            <JoinForm code={code} />
          )}
        </>
      )}
    </div>
  );
}
