"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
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
    <div className="mx-auto max-w-[880px] px-5 py-6 md:px-8">
      <SiteHeader />
      <h1 className="mt-10 font-display text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">Stories</h1>
      {stories === null ? <div className="mt-8 h-16 animate-pulse bg-wash-deep" /> : null}
      {stories && stories.length === 0 ? (
        <EmptyState
          line="Nobody has told this story yet."
          sentence="A story appears here only after a real recording."
          actionHref="/interview"
          actionLabel="Start a conversation"
        />
      ) : null}
      <ul className="mt-6">
        {stories?.map((story) => (
          <li key={story.id} className="border-t border-rule py-4">
            <Link href={`/stories/${story.id}`} className="font-display text-[22px] leading-7">
              {story.title}
            </Link>
            <p className="meta mt-1">{new Date(story.recordedAt).toLocaleDateString("en-IN")}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
