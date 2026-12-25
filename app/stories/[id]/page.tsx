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
  const [mode, setMode] = useState<"native" | "english">("native");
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
      <div className="mx-auto max-w-[880px] px-6 py-8">
        <SiteHeader />
        <p className="mt-10 text-ink-2">Opening the recording.</p>
      </div>
    );
  }
  if (!story) {
    return (
      <div className="mx-auto max-w-[880px] px-6 py-8">
        <SiteHeader />
        <h1 className="mt-10 font-display text-[40px]">Nobody has told this story yet.</h1>
        <p className="mt-6">
          <Link href="/stories" className="text-indigo underline-offset-4 hover:underline">
            Back to stories
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[880px] px-6 py-8">
      <SiteHeader />
      <p className="label-strip mt-10">
        Story · told in the speaker&apos;s own voice · {new Date(story.recordedAt).toLocaleDateString("en-IN")}
      </p>
      <h1 className="mt-3 font-display text-[40px] leading-tight">{story.title}</h1>
      <p className="mt-4 text-ink-2">The voice on this page is the recording. It is not a clone.</p>

      <div className="mt-8 border border-rule bg-card p-5">
        <audio
          ref={audio}
          className="w-full"
          controls
          src={current ? `/api/audio?path=${encodeURIComponent(current.clip)}` : undefined}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onEnded={() => {
            if (line < story.lines.length - 1) {
              setLine((n) => n + 1);
              setTime(0);
              queueMicrotask(() => audio.current?.play().catch(() => undefined));
            }
          }}
        />
        <div className="mt-4 flex gap-3 text-sm">
          <button type="button" className={mode === "native" ? "underline" : "text-ink-2"} onClick={() => setMode("native")}>
            Native
          </button>
          <button type="button" className={mode === "english" ? "underline" : "text-ink-2"} onClick={() => setMode("english")}>
            English
          </button>
        </div>
        {current ? (
          <div className="mt-6">
            {mode === "native" ? (
              <p lang={htmlLang(story.lang)} className="text-[26px] leading-relaxed">
                {current.words.length
                  ? current.words.map((w, i) => (
                      <span
                        key={`${w.t}-${i}`}
                        className={i === activeWord ? "text-ink underline decoration-sindoor decoration-2 underline-offset-4" : i < activeWord ? "text-ink-2" : "text-ink-3"}
                      >
                        {w.t}{" "}
                      </span>
                    ))
                  : current.native}
              </p>
            ) : (
              <p className="text-[26px] leading-relaxed">{current.native}</p>
            )}
            <p className="mt-3 text-[18px] text-ink-2">{current.en}</p>
          </div>
        ) : null}
      </div>

      <ol className="mt-8 space-y-3">
        {story.lines.map((item, i) => (
          <li key={item.clip}>
            <button
              type="button"
              className="w-full border-b border-rule py-3 text-left"
              onClick={() => {
                setLine(i);
                setTime(0);
              }}
            >
              <span className="text-ink-3">{i + 1}. </span>
              {item.native}
              <span className="mt-1 block text-sm text-ink-2">{item.en}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
