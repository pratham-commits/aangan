"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { LANGS, htmlLang, type Lang } from "@/lib/sarvam/languages";

type Phase = "idle" | "speaking" | "listening" | "thinking" | "ended";

export default function InterviewPage() {
  const [lang, setLang] = useState<Lang>("gu-IN");
  const [phase, setPhase] = useState<Phase>("idle");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [heard, setHeard] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [storyId, setStoryId] = useState<string | null>(null);
  const [replay, setReplay] = useState<{ audioBase64: string; mime: string } | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stream = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function ensureMic() {
    if (stream.current?.active) return stream.current;
    const media = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
    });
    stream.current = media;
    return media;
  }

  async function playSpoken(audioBase64: string | null, mime: string) {
    if (!audioBase64) return true;
    const el = new Audio(`data:${mime};base64,${audioBase64}`);
    setPhase("speaking");
    try {
      await el.play();
    } catch {
      setReplay({ audioBase64, mime });
      return false;
    }
    await new Promise<void>((resolve) => {
      el.onended = () => resolve();
      el.onerror = () => resolve();
    });
    setReplay(null);
    return true;
  }

  async function readJson(res: Response) {
    return res.json().catch(() => ({ error: "The interviewer could not answer just now." }));
  }

  function stopOnCredits(status: number, message: string) {
    if (status === 402) {
      setError("Sarvam credits are empty. The conversation stopped.");
      setPhase("ended");
      return true;
    }
    setError(message);
    return false;
  }

  async function start() {
    setError(null);
    setHeard("");
    setStoryId(null);
    setReplay(null);
    try {
      await ensureMic();
    } catch {
      setError("The microphone could not start. Allow the microphone and try again.");
      return;
    }
    setPhase("thinking");
    const res = await fetch("/api/interview/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang }),
    });
    const data = await readJson(res);
    if (!res.ok) {
      stopOnCredits(res.status, data.error || "Could not start.");
      if (res.status !== 402) setPhase("idle");
      return;
    }
    setSessionId(data.sessionId);
    setQuestion(data.text);
    const heardIt = await playSpoken(data.audioBase64, data.mime);
    if (heardIt) await listen();
  }

  async function listen() {
    setPhase("listening");
    const media = await ensureMic();
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
    const rec = new MediaRecorder(media, { mimeType: mime });
    chunks.current = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.current.push(e.data);
    };
    recorder.current = rec;
    rec.start(250);
  }

  async function sendAnswer() {
    const rec = recorder.current;
    if (!rec || !sessionId || rec.state !== "recording") return;
    setPhase("thinking");
    const blob = await new Promise<Blob>((resolve) => {
      rec.onstop = () => resolve(new Blob(chunks.current, { type: rec.mimeType || "audio/webm" }));
      rec.stop();
    });
    if (blob.size < 200) {
      setError("That recording was too short. Speak, then tap again.");
      await listen();
      return;
    }
    const form = new FormData();
    form.set("sessionId", sessionId);
    form.set("audio", blob, blob.type.includes("mp4") ? "answer.mp4" : "answer.webm");
    const res = await fetch("/api/interview/turn", { method: "POST", body: form });
    const data = await readJson(res);
    if (!res.ok) {
      if (stopOnCredits(res.status, data.error || "That answer did not go through.")) return;
      await listen().catch(() => setError("The microphone could not start."));
      return;
    }
    setHeard(data.transcript || "");
    if (data.phase === "ended") {
      setQuestion(data.text);
      setPhase("ended");
      return;
    }
    setQuestion(data.text);
    const heardIt = await playSpoken(data.audioBase64, data.mime);
    if (heardIt) await listen();
  }

  async function hearAgain() {
    if (!replay) return;
    const clip = replay;
    setReplay(null);
    const heardIt = await playSpoken(clip.audioBase64, clip.mime);
    if (heardIt && phase !== "ended") await listen();
  }

  async function enough() {
    if (!sessionId) return;
    if (recorder.current?.state === "recording") recorder.current.stop();
    setPhase("thinking");
    const res = await fetch("/api/interview/end", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    });
    const data = await readJson(res);
    if (!res.ok) {
      stopOnCredits(res.status, data.error || "Could not finish.");
      if (res.status !== 402) setPhase("listening");
      return;
    }
    setQuestion(data.text);
    setStoryId(data.storyId);
    await playSpoken(data.audioBase64, data.mime);
    setPhase("ended");
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }

  return (
    <div className="mx-auto max-w-[880px] px-6 py-8">
      <SiteHeader />
      <p className="label-strip mt-10">Elder interview</p>
      <h1 className="mt-3 font-display text-[40px] leading-tight">Talk, and keep your own voice.</h1>
      <p className="mt-4 max-w-[60ch] text-ink-2">
        The interviewer speaks in a labelled voice. Your answers stay in your real voice.
        Nothing is invented, and nothing is recorded until you start.
      </p>

      {phase === "idle" ? (
        <div className="mt-8">
          <label className="label-strip" htmlFor="lang">
            Language
          </label>
          <select
            id="lang"
            className="mt-2 block h-12 w-full border-b border-rule-2 bg-transparent"
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
          >
            {(Object.keys(LANGS) as Lang[]).map((code) => (
              <option key={code} value={code}>
                {LANGS[code].native} · {LANGS[code].english}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => start().catch(() => setError("The microphone could not start."))}
            className="mt-8 h-12 bg-sindoor px-5 text-[15px] font-medium text-[#fff8f0]"
          >
            Start the conversation
          </button>
        </div>
      ) : (
        <div className="mt-10">
          <p lang={htmlLang(lang)} className="font-display text-[32px] leading-snug">
            {question || "The interviewer is getting ready."}
          </p>
          <p className="mt-4 text-sm text-ink-2">
            {phase === "speaking" && "The interviewer is speaking."}
            {phase === "listening" && "Listening. Speak, then tap when you have finished."}
            {phase === "thinking" && "Sending your recording to the interviewer."}
            {phase === "ended" && "This conversation is finished."}
          </p>
          {heard ? (
            <p className="mt-4 border border-rule bg-card p-4 text-ink-2">Heard: {heard}</p>
          ) : null}
          <div className="mt-8 flex flex-wrap gap-3">
            {replay ? (
              <button type="button" onClick={() => hearAgain()} className="h-12 bg-sindoor px-5 text-[#fff8f0]">
                Hear the interviewer
              </button>
            ) : null}
            {phase === "listening" ? (
              <button type="button" onClick={() => sendAnswer()} className="h-12 bg-sindoor px-5 text-[#fff8f0]">
                I have finished speaking
              </button>
            ) : null}
            {phase !== "ended" && phase !== "thinking" ? (
              <button type="button" onClick={() => enough()} className="h-12 border border-ink px-5">
                Enough for today
              </button>
            ) : null}
          </div>
          {phase === "ended" ? (
            <p className="mt-6">
              {storyId ? (
                <Link href={`/stories/${storyId}`} className="text-indigo underline-offset-4 hover:underline">
                  Open the recording
                </Link>
              ) : (
                <span className="text-ink-2">No story was kept, because no answer after consent was recorded.</span>
              )}
            </p>
          ) : null}
        </div>
      )}
      {error ? <p className="mt-6 text-sindoor-ink">{error}</p> : null}
    </div>
  );
}
