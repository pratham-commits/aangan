# Aangan — keep your grandparents' stories, in their own voice

Built for the Sarvam Year-End Hackathon · Track: Call Family More

Talk to your grandparents in any language today, and keep their stories in their real voice.

Live site: [https://aangan-flame-beta.vercel.app](https://aangan-flame-beta.vercel.app)

Aangan never invents a family member's words, and never clones a family member's voice. The interviewer and translated audio use a labelled Bulbul persona. Ask returns a real recorded clip, or an honest empty state. This project does not use `aangan.app`.

## What a judge can do today

Open the live site. No account is required for these pages.

- [Start a conversation](https://aangan-flame-beta.vercel.app/interview). The interviewer speaks in a labelled Bulbul voice and asks for spoken consent. A real answer has to be spoken into the microphone. A silent recording is not turned into a story.
- [Stories](https://aangan-flame-beta.vercel.app/stories) stays empty until a real recording exists.
- [Ask](https://aangan-flame-beta.vercel.app/ask) says nobody has told that story yet. It does not invent an answer.
- [Notes](https://aangan-flame-beta.vercel.app/notes) can translate a typed note or a real recording, and reads the translation in a labelled voice.
- [Demo family](https://aangan-flame-beta.vercel.app/demo) is empty on purpose. There is no consented family recording yet, so the page does not show invented transcripts.
- [Playground](https://aangan-flame-beta.vercel.app/dev/playground) can make one Sarvam call per product. Each button spends credits. Stop if a call returns 402.

Family email sign-in is built, and it works on localhost. On the live site, Supabase currently sends the magic link to `http://localhost:3000`, so a judge cannot finish sign-in there yet. The courtyard then stays closed to signed-out visitors. No secret needs to be pasted to try the pages above.

## Demo

`/demo` is the shared demo family. It is not seeded. The page says nobody has told this story yet, and that Aangan does not invent recordings or transcripts. A consented family recording will appear there in the teller's own voice when one exists.

## Sarvam products called in code

These calls stay on the server. The API key is never sent to the browser. No other AI provider is used.

| Product | Model | Where the code calls it |
|---|---|---|
| Saaras v4 REST | `saaras:v4` | Interview answers and voice notes, `lib/sarvam/stt.ts`. Also the playground. |
| Bulbul v4 Flash | `bulbul:v4-flash` | Interviewer speech and translated notes, `lib/sarvam/tts.ts`. Also the playground. |
| Sarvam 105B Conversations | `sarvam-105b-conversations` | Live follow-up questions, `lib/sarvam/chat.ts`. |
| Mayura | `mayura:v1` | Casual translation for story lines and notes, `lib/sarvam/translate.ts`. Also the playground. |
| Sarvam Translate | `sarvam-translate:v1` | Translation when Mayura does not cover the language pair, `lib/sarvam/translate.ts`. Also the playground. |
| Sarvam 105B | `sarvam-105b` | Playground, `lib/sarvam/chat.ts`. |
| Sarvam Prism | `sarvam-prism` | Playground, `lib/sarvam/decide.ts`. |
| Transliterate | — | Playground, `lib/sarvam/transliterate.ts`. |
| Language ID | — | Playground, `lib/sarvam/transliterate.ts`. |
| Embeddings | `embeddinggemma-2` | Playground, `lib/sarvam/embed.ts`. |

Saaras batch (`lib/sarvam/stt-batch.ts`) and Document AI (`lib/sarvam/docai.ts`) are written, and no page calls them yet.

## Setup

```bash
git clone https://github.com/pratham-commits/aangan.git
cd aangan
cp .env.example .env.local
npm i
npm run dev
```

Put these in `.env.local`, or in the host environment. Do not commit that file, and do not paste the values into the repo.

- `SARVAM_API_KEY`
- `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the anon key also works)
- `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`, server only
- `DEV_PLAYGROUND=1` to open `/dev/playground`

Open `http://localhost:3000`.

```bash
npm test
npm run build
```

The app uses Node 22. Schema files are in `supabase/migrations` and are already applied on the hosted project. Do not invent a database password.

For local magic links, Supabase Authentication → URL Configuration must allow `http://localhost:3000/auth/callback`. For the live site, set Site URL to `https://aangan-flame-beta.vercel.app` and add `https://aangan-flame-beta.vercel.app/auth/callback` and `https://aangan-flame-beta.vercel.app/**` to Redirect URLs.

## How recordings are kept

Families, sessions, turns, stories, note threads, and notes are stored in Postgres. Audio stays in the private `audio` bucket. A signed-in family shares one courtyard. A browser that has not signed in keeps its own household cookie. A household row is created only when a conversation or a note is saved. Nothing is inserted in advance.

## Trust

Never clones a family member's voice. Never generates words as a family member. The first interview turn asks for spoken consent. The Supabase project is in `eu-west-1`. The Vercel functions run in `bom1`.

## What's next

The demo stays empty until a real consented recording exists. Live email sign-in needs the redirect URLs above. A shared family tree, weekly questions, and letters are not built yet.

## Feedback

See `FEEDBACK.md`.
