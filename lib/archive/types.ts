import type { Lang } from "@/lib/sarvam/languages";

export type WordTiming = { t: string; s: number; e: number };

export type StoryLine = {
  clip: string;
  native: string;
  en: string;
  words: WordTiming[];
};

export type StoryRecord = {
  id: string;
  sessionId: string;
  lang: Lang;
  title: string;
  recordedAt: string;
  lines: StoryLine[];
};

export type SessionTurn = {
  role: "interviewer" | "elder";
  kind: "consent" | "question" | "answer" | "again" | "goodbye";
  text: string;
  clip?: string;
  words?: WordTiming[];
};

export type SessionRecord = {
  id: string;
  lang: Lang;
  status: "consent" | "talking" | "ended";
  startedAt: string;
  turns: SessionTurn[];
};

export type NoteRecord = {
  id: string;
  createdAt: string;
  fromLang: Lang;
  toLang: Lang;
  originalText: string;
  translatedText: string;
  originalClip: string;
  translatedClip: string | null;
};
