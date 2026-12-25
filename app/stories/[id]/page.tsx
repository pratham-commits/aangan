"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import type { StoryRecord } from "@/lib/archive/types";
import { htmlLang } from "@/lib/sarvam/languages";

export default function StoryPage() {
  const params = useParams<{ id: string }>();
  const [story, setStory] = useState<StoryRecord | null | undefined>(undefined);
  const [line, setLine] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetch(`/api/stories?id=${encodeURIComponent(params.id)}`)
      .then(async (r) => {
        if (!r.ok) {
          setStory(null);
          return;
        }
        const data = await r.json();
        setStory(data.story);
      })
      .catch(() => setStory(null));
  }, [params.id]);

  const current = story?.lines[line];
  const activeWord = useMemo(() => {
    if (!current?.words.length) return -1;
    return current.words.findIndex((w) => time >= w.s && time < w.e);
  }, [current, time]);

  if (story === undefined) {
    return (
      <div className="mx-auto max-w-[880px] px-5 py-6 md:px-8">
        <SiteHeader />
        <div className="mt-10 h-16 animate-pulse bg-wash-deep" />
      </div>
    );
  }
  if (!story) {
    return (
      <div className="mx-auto max-w-[880px] px-5 py-6 md:px-8">
        <SiteHeader />
        <p className="empty-line mt-10">Nobody has told this story yet.</p>
        <p className="mt-4 text-ink-2">A story appears here only after a real recording.</p>
        <p className="mt-6">
          <Link href="/stories" className="inline-flex min-h-12 items-center text-ink">
            Back to stories
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[880px] px-5 py-6 md:px-8">
      <SiteHeader />
      <p className="meta mt-10">
        Told in the speaker&apos;s own voice · {new Date(story.recordedAt).toLocaleDateString("en-IN")}
      </p>
      <h1 className="mt-3 font-display text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">{story.title}</h1>

      <div className={`mt-8 px-5 py-6 ${playing ? "bg-listen" : "bg-raised"}`}>
        <audio
          ref={audio}
          className="w-full"
          controls
          src={current ? `/api/audio?path=${encodeURIComponent(current.clip)}` : undefined}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onEnded={() => {
            setPlaying(false);
            if (line < story.lines.length - 1) {
              setLine((n) => n + 1);
              setTime(0);
              queueMicrotask(() => audio.current?.play().catch(() => undefined));
            }
          }}
        />
        {current ? (
          <div className="mt-6">
            <p lang={htmlLang(story.lang)} className="text-[26px] leading-[1.7]">
              {current.words.length
                ? current.words.map((w, i) => (
                    <span
                      key={`${w.t}-${i}`}
                      className={
                        i === activeWord
                          ? "text-ink underline decoration-peacock decoration-2 underline-offset-4"
                          : i < activeWord
                            ? "text-ink-2"
                            : "text-ink-3"
                      }
                    >
                      {w.t}{" "}
                    </span>
                  ))
                : current.native}
            </p>
            <p className="mt-3 text-ink-2">{current.en}</p>
          </div>
        ) : null}
      </div>

      <ol className="mt-8">
        {story.lines.map((item, i) => (
          <li key={item.clip} className="border-t border-rule">
            <button
              type="button"
              className="w-full py-3 text-left"
              onClick={() => {
                setLine(i);
                setTime(0);
              }}
            >
              <span lang={htmlLang(story.lang)}>{item.native}</span>
              <span className="mt-1 block text-[15px] leading-[22px] text-ink-2">{item.en}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
