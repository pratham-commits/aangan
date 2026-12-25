import { NextResponse } from "next/server";
import { SarvamError } from "@/lib/sarvam/errors";
import { sarvamKeyPresent } from "@/lib/sarvam/client";
import { speak } from "@/lib/sarvam/tts";
import { VOICES } from "@/lib/sarvam/voices";
import { transcribe } from "@/lib/sarvam/stt";
import { chat } from "@/lib/sarvam/chat";
import { decide } from "@/lib/sarvam/decide";
import { translate } from "@/lib/sarvam/translate";
import { detectLanguage, transliterate } from "@/lib/sarvam/transliterate";
import { embedRaw } from "@/lib/sarvam/embed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PRODUCTS = [
  "bulbul",
  "saaras",
  "sarvam-105b",
  "prism",
  "mayura",
  "translate",
  "transliterate",
  "text-lid",
  "embeddings",
] as const;

type Product = (typeof PRODUCTS)[number];

function playgroundOpen() {
  return process.env.DEV_PLAYGROUND === "1";
}

export async function GET() {
  if (!playgroundOpen()) return NextResponse.json({ error: "Playground is closed" }, { status: 404 });
  return NextResponse.json({
    products: PRODUCTS,
    sarvamKeyPresent: sarvamKeyPresent(),
  });
}

export async function POST(req: Request) {
  if (!playgroundOpen()) return NextResponse.json({ error: "Playground is closed" }, { status: 404 });
  if (!sarvamKeyPresent()) {
    return NextResponse.json({ error: "SARVAM_API_KEY is not set" }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as { product?: string };
  const product = body.product as Product | undefined;
  if (!product || !PRODUCTS.includes(product)) {
    return NextResponse.json({ error: "Unknown product" }, { status: 400 });
  }

  const started = Date.now();
  try {
    const result = await run(product);
    return NextResponse.json({ product, ms: Date.now() - started, result });
  } catch (e) {
    if (e instanceof SarvamError) {
      return NextResponse.json(
        { product, ms: Date.now() - started, status: e.status, error: e.body },
        { status: e.status === 402 ? 402 : 502 },
      );
    }
    const message = e instanceof Error ? e.message : "Call failed";
    return NextResponse.json({ product, ms: Date.now() - started, error: message }, { status: 500 });
  }
}

async function run(product: Product) {
  switch (product) {
    case "bulbul": {
      const audio = await speak({
        text: "નમસ્તે. આ આંગણની અવાજ છે.",
        language: "gu-IN",
        speaker: VOICES["gu-IN"].ui,
        codec: "mp3",
      });
      return {
        note: "Labelled Aangan voice, not a family recording.",
        bytes: audio.length,
        audioBase64: audio.toString("base64"),
        mime: "audio/mpeg",
      };
    }
    case "saaras": {
      // Synthetic check clip from Bulbul, not a family recording.
      const wav = await speak({
        text: "નમસ્તે.",
        language: "gu-IN",
        speaker: VOICES["gu-IN"].ui,
        codec: "wav",
        sampleRate: 16000,
      });
      const blob = new Blob([new Uint8Array(wav)], { type: "audio/wav" });
      return transcribe(blob, {
        mode: "transcribe",
        language: "gu-IN",
        filename: "playground-check.wav",
        keyterms: ["Aangan"],
      });
    }
    case "sarvam-105b": {
      const text = await chat(
        [
          { role: "system", content: "Reply with one short sentence. Do not invent family stories." },
          { role: "user", content: "Say that the playground is ready." },
        ],
        { model: "sarvam-105b", maxTokens: 40, reasoning: null },
      );
      return { text };
    }
    case "prism": {
      return decide("A grandchild wants to hear a story their grandmother already recorded.", {
        recorded: {
          type: "noul",
          instructions: "Has the grandmother already recorded this story?",
        },
      });
    }
    case "mayura": {
      const translated = await translate("The courtyard is quiet this evening.", "en-IN", "gu-IN", "casual");
      return { translated };
    }
    case "translate": {
      const translated = await translate("આંગણ શાંત છે.", "gu-IN", "en-IN", "formal");
      return { translated };
    }
    case "transliterate": {
      const roman = await transliterate("નમસ્તે", "gu-IN", "en-IN");
      return { roman };
    }
    case "text-lid": {
      return detectLanguage("kal milte hain");
    }
    case "embeddings": {
      const vectors = await embedRaw([
        "title: none | text: A quiet courtyard in the evening.",
        "task: search result | query: evening courtyard",
      ]);
      const [doc, query] = vectors;
      const score = doc.reduce((sum, v, i) => sum + v * query[i], 0);
      return { dims: doc.length, score };
    }
  }
}
