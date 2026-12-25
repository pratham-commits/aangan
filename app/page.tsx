import { CourtyardRoom } from "@/components/CourtyardRoom";
import { SiteHeader } from "@/components/SiteHeader";
import { listStories } from "@/lib/archive/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const stories = await listStories();
  return (
    <div className="mx-auto max-w-[880px] px-5 py-6 md:px-8">
      <SiteHeader />
      <CourtyardRoom
        stories={stories.map((story) => ({
          id: story.id,
          title: story.title,
          recordedAt: story.recordedAt,
          lines: story.lines,
        }))}
      />
    </div>
  );
}
