import type { StoryRecord } from "./types";

export type AskHit = {
  storyId: string;
  title: string;
  lineIndex: number;
  clip: string;
  native: string;
  en: string;
  score: number;
};

const STOP = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "was", "were", "is", "are",
  "what", "who", "where", "when", "how", "did", "do", "does", "about", "this", "that",
]);

export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOP.has(t));
}

/** Return real recorded lines whose words overlap the question. No generated answer. */
export function matchStories(stories: StoryRecord[], question: string): AskHit[] {
  const q = tokens(question);
  if (!q.length) return [];
  const hits: AskHit[] = [];
  for (const story of stories) {
    story.lines.forEach((line, lineIndex) => {
      const hay = new Set(tokens(`${line.native} ${line.en} ${story.title}`));
      const score = q.filter((t) => hay.has(t)).length;
      if (score > 0) {
        hits.push({
          storyId: story.id,
          title: story.title,
          lineIndex,
          clip: line.clip,
          native: line.native,
          en: line.en,
          score,
        });
      }
    });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, 3);
}
