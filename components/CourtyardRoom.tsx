"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import type { StoryLine } from "@/lib/archive/types";

export type CourtyardStory = {
  id: string;
  title: string;
  recordedAt: string;
  teller?: string;
  lines: Pick<StoryLine, "clip" | "native" | "en">[];
};

function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  const whole = Math.round(seconds);
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function initialOf(name: string) {
  const letter = name.trim().slice(0, 1);
  return letter || "";
}

export function CourtyardRoom({ title, stories }: { title?: string; stories: CourtyardStory[] }) {
  const newest = stories[0];
  const rest = stories.slice(1);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(newest?.id ?? null);
  const [duration, setDuration] = useState<Record<string, string>>({});

  const active = stories.find((story) => story.id === activeId) ?? newest;

  useEffect(() => {
    setActiveId(newest?.id ?? null);
  }, [newest?.id]);

  function play(story: CourtyardStory) {
    const el = audio.current;
    const clip = story.lines[0]?.clip;
    if (!el || !clip) return;
    setActiveId(story.id);
    if (playingId === story.id && !el.paused) {
      el.pause();
      return;
    }
    el.src = `/api/audio?path=${encodeURIComponent(clip)}`;
    el.play().catch(() => undefined);
    setPlayingId(story.id);
  }

  return (
    <main className="mt-10">
      {title ? <h1 className="font-display text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">{title}</h1> : null}
      {!newest || !active ? (
        <EmptyState
          line="Nobody has told a story yet."
          sentence="A story appears here only after a real recording."
          actionHref="/interview"
          actionLabel="Start a conversation"
        />
      ) : (
        <>
          <section className={`mt-8 px-5 py-6 ${playingId === active.id ? "bg-listen" : "bg-raised"}`}>
            <p className="meta">
              {active.teller ? `${active.teller} · ` : ""}
              {new Date(active.recordedAt).toLocaleDateString("en-IN")}
              {duration[active.id] ? ` · ${duration[active.id]}` : ""}
            </p>
            <h2 className="mt-2 font-display text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">{active.title}</h2>
            <p className="mt-3 text-ink-2">Told in the speaker&apos;s own voice.</p>
            {playingId === active.id && active.lines[0] ? (
              <div className="mt-4">
                <p className="text-[22px] leading-[1.7]">{active.lines[0].native}</p>
                <p className="mt-2 text-ink-2">{active.lines[0].en}</p>
              </div>
            ) : null}
            <div className="mt-5 flex items-center gap-4">
              <button
                type="button"
                className="flex h-12 min-w-12 items-center justify-center rounded-full bg-peacock px-4 text-[15px] text-foam"
                onClick={() => play(active)}
              >
                {playingId === active.id ? "Pause" : "Play"}
              </button>
              <Link href={`/stories/${active.id}`} className="inline-flex min-h-12 items-center text-ink-2">
                Open the recording
              </Link>
            </div>
            <audio
              ref={audio}
              className="hidden"
              onLoadedMetadata={(e) => {
                const label = formatDuration(e.currentTarget.duration);
                if (label && activeId) setDuration((prev) => ({ ...prev, [activeId]: label }));
              }}
              onEnded={() => setPlayingId(null)}
              onPause={() => setPlayingId(null)}
            />
          </section>
          <ul className="mt-4">
            {rest.map((story) => (
              <li key={story.id} className="flex items-center gap-4 border-t border-rule py-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-wash-deep font-display italic text-ink-2">
                  {story.teller ? initialOf(story.teller) : ""}
                </span>
                <div className="min-w-0 flex-1">
                  {story.teller ? <p className="text-[15px] leading-[22px] text-ink-2">{story.teller}</p> : null}
                  <Link href={`/stories/${story.id}`} className="font-display text-[22px] leading-7">
                    {story.title}
                  </Link>
                  <p className="meta mt-1">
                    {new Date(story.recordedAt).toLocaleDateString("en-IN")}
                    {duration[story.id] ? ` · ${duration[story.id]}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-peacock text-[15px] text-foam"
                  onClick={() => play(story)}
                  aria-label={`Play ${story.title}`}
                >
                  Play
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
