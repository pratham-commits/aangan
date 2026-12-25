import { EmptyState } from "@/components/EmptyState";
import { SiteHeader } from "@/components/SiteHeader";

export default function DemoPage() {
  return (
    <div className="mx-auto max-w-[720px] px-5 py-6 md:px-8">
      <SiteHeader />
      <h1 className="mt-10 font-display text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">Demo family</h1>
      <EmptyState
        line="Nobody has told this story yet."
        sentence="A story appears here only after a real recording."
        actionHref="/"
        actionLabel="Back to Aangan"
      />
    </div>
  );
}
