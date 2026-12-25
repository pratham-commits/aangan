import { redirect } from "next/navigation";
import { currentUser, familyIdForUser } from "@/lib/archive/family";
import { createAdminClient } from "@/lib/supabase/admin";
import { NewFamilyForm } from "./form";

export const dynamic = "force-dynamic";

export default async function NewFamilyPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/new");
  const familyId = await familyIdForUser(user.id);
  if (familyId) {
    const { data } = await createAdminClient().from("families").select("name").eq("id", familyId).maybeSingle();
    if (data?.name && data.name !== "This household") redirect(`/f/${familyId}`);
  }
  return <NewFamilyForm email={user.email} />;
}
