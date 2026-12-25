import { describe, expect, it } from "vitest";
import { matchStories } from "@/lib/archive/match";
import type { StoryRecord } from "@/lib/archive/types";

const story: StoryRecord = {
  id: "story-1",
  sessionId: "session-1",
  lang: "gu-IN",
  title: "A courtyard in childhood",
  recordedAt: "2026-12-25T00:00:00.000Z",
  lines: [
    {
      clip: "archive/audio/one.webm",
      native: "ઘરની પાછળ એક લીમડાનું ઝાડ હતું",
      en: "There was a neem tree behind the house",
      words: [],
    },
  ],
};

describe("matchStories", () => {
  it("returns the real line when the question shares words", () => {
    const hits = matchStories([story], "Was there a neem tree?");
    expect(hits).toHaveLength(1);
    expect(hits[0]?.clip).toBe("archive/audio/one.webm");
  });

  it("returns nothing when no recorded line matches", () => {
    expect(matchStories([story], "What was the train fare?")).toEqual([]);
  });

  it("returns nothing for an empty archive", () => {
    expect(matchStories([], "neem tree")).toEqual([]);
  });
});
