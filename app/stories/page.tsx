"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

type Row = { id: string; title: string; recordedAt: string; lines: number };

export default function StoriesPage() {
  const [stories, setStories] = useState<Row[] | null>(null);

  useEffect(() => {
    fetch("/api/stories")
      .then((r) => r.json())
      .then((d) => setStories(d.stories ?? []))
      .catch(() => setStories([]));
  }, []);

  return (
    <div className="mx-auto max-w-[880px] px-6 py-8">
      <SiteHeader />
      <p className="label-strip mt-10">Stories</p>
      <h1 className="mt-3 font-display text-[40px]">Recordings for this household.</h1>
      {stories === null ? <p className="mt-6 text-ink-2">Looking for recordings.</p> : null}
      {stories && stories.length === 0 ? (
        <div className="mt-8">
          <p className="font-display text-[32px] italic">Nobody has told this story yet.</p>
          <p className="mt-4 max-w-[60ch] text-ink-2">
            A story appears here only after a real recording. Aangan does not invent transcripts.
          </p>
          <p className="mt-6">
            <Link href="/interview" className="text-indigo underline-offset-4 hover:underline">
              Start a conversation
            </Link>
          </p>
        </div>
      ) : null}
      <ul className="mt-8 space-y-4">
        {stories?.map((story) => (
          <li key={story.id} className="border border-rule bg-card p-5 shadow-lift">
            <p className="label-strip">Story · {new Date(story.recordedAt).toLocaleDateString("en-IN")}</p>
            <Link href={`/stories/${story.id}`} className="mt-2 block font-display text-[28px] hover:underline">
              {story.title}
            </Link>
            <p className="mt-2 text-sm text-ink-2">{story.lines} recorded lines</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
