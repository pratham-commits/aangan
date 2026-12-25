# Aangan — keep your grandparents' stories, in their own voice

Built for the Sarvam Year-End Hackathon · Track: Call Family More

Talk to your grandparents in any language today, and keep their stories in their real voice.

Aangan never invents a family member's words, and never clones a family member's voice. The interviewer and translated audio use a labelled Bulbul persona. Ask returns a real recorded clip, or an honest empty state.

The public URL is the Vercel deployment. This project does not use `aangan.app`.

## Status

Migrations `0001`–`0007` are applied. Families, sessions, turns, stories, note threads, and notes are stored in Postgres. Audio bytes stay in the private `audio` storage bucket. The server uses the secret key and scopes every query to the household cookie for that browser. A household row is created only when a conversation or a note is saved. No stories, notes, or transcripts are inserted in advance.

The demo family is not seeded. There are no consented family recordings yet, so `/demo` stays empty rather than showing invented transcripts.

## What it does

- `/interview` — a live conversation. The interviewer uses a labelled Bulbul voice. Answers stay in the speaker's own recording.
- `/stories` — plays those recordings with native and English subtitles. Empty until a real recording exists.
- `/ask` — returns a matching recorded line, or says nobody has told that story yet. It does not invent an answer.
- `/notes` — a voice note is transcribed, translated, and read in a labelled voice. The real recording stays available.
- Playground at `/dev/playground` when `DEV_PLAYGROUND=1`
- Sign-in shell at `/login` using a Supabase email link

## Where Sarvam is used

| Product | Model | What for | Code |
|---|---|---|---|
| Saaras v4 REST | `saaras:v4` | Short-clip transcription and translation | `lib/sarvam/stt.ts` |
| Saaras v4 Batch | `saaras:v4` | Full-session transcription and diarization | `lib/sarvam/stt-batch.ts` |
| Bulbul v4 Flash | `bulbul:v4-flash` | Interviewer and translated speech | `lib/sarvam/tts.ts` |
| Sarvam 105B | `sarvam-105b` | Story segmentation, titles, summaries | `lib/sarvam/chat.ts` |
| Sarvam 105B Conversations | `sarvam-105b-conversations` | Live follow-up questions | `lib/sarvam/chat.ts` |
| Sarvam Prism | `sarvam-prism` | Follow-up, tone, and grounding decisions | `lib/sarvam/decide.ts` |
| Mayura | `mayura:v1` | Casual translation across 11 languages | `lib/sarvam/translate.ts` |
| Sarvam Translate | `sarvam-translate:v1` | Formal translation, including languages Mayura does not cover | `lib/sarvam/translate.ts` |
| Transliterate | — | Native-name suggestions and romanised subtitles | `lib/sarvam/transliterate.ts` |
| Language ID | — | Detect the language of typed text | `lib/sarvam/transliterate.ts` |
| Document AI | Sarvam Vision | Handwritten letters, later | `lib/sarvam/docai.ts` |
| Embeddings | `embeddinggemma-2` | Archive search | `lib/sarvam/embed.ts` |

No other AI providers are used. Sarvam calls stay on the server. The API key is never sent to the browser.

## Trust

Never clones a family member's voice. Never generates words as a family member. Spoken consent is planned for the first session. Private stories will be flagged. The Supabase project in use is in `eu-west-1`.

## Run locally

```bash
git clone https://github.com/pratham-commits/aangan.git
cd aangan
cp .env.example .env.local
# Add SARVAM_API_KEY and the Supabase URL plus publishable key.
# Add the secret key only for server-side calls. Do not commit .env.local.
npm i
npm run dev
```

Open `http://localhost:3000`. Open `http://localhost:3000/dev/playground` to make one Sarvam call.

```bash
npm test
npm run build
```

Schema files live in `supabase/migrations` and are already applied on the project. Do not invent a database password.

## What's next

Family sign-in and a shared courtyard still need accounts. The demo stays empty until a real consented recording exists.

## Feedback

See `FEEDBACK.md`.
