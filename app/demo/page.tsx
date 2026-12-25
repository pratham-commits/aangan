import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function DemoPage() {
  return (
    <div className="mx-auto max-w-[720px] px-6 py-8">
      <SiteHeader />
      <p className="label-strip mt-10">Demo family — shared with permission</p>
      <h1 className="mt-4 font-display text-[40px] leading-tight">
        Nobody has told this story yet.
      </h1>
      <p className="mt-6 max-w-[60ch] text-[20px] leading-[30px] text-ink-2">
        The demo family is not seeded. Aangan does not invent recordings or
        transcripts. When a consented family recording exists, it will appear
        here in the teller&apos;s own voice.
      </p>
      <p className="mt-8">
        <Link href="/" className="text-indigo underline-offset-4 hover:underline">
          Back to Aangan
        </Link>
      </p>
    </div>
  );
}
