# Sarvam notes

Live docs read on 25 Dec 2026. Where the build spec and the docs disagreed, the docs won.

- Auth header is `api-subscription-key`. Base URL is `https://api.sarvam.ai`.
- Chat uses `POST /v2/chat/completions` with `sarvam-105b` or `sarvam-105b-conversations`. Always set `max_tokens`.
- Thinking on `sarvam-105b` is turned off with `reasoning_effort: "none"`. A live call showed `null` still produced `reasoning_content` and an empty `content` when `max_tokens` was small.
- Saaras REST keyterms are sent as one multipart field containing a JSON array.
- Word timestamps use `timestamp_granularity=word`, not `with_timestamps`. Translate mode does not support word timestamps.
- Batch job states are `Accepted`, `Pending`, `Running`, `Completed`, `Failed`. Diarized entries use `speaker_id`, `transcript`, `start_time_seconds`, `end_time_seconds`.
- Prism choice and score questions use `criteria`, not `options` or `levels`. Threshold the probability, not `confidence`.
- Mayura supports `auto` as the source language. Sarvam Translate does not.
- Mayura languages: `bn-IN`, `en-IN`, `gu-IN`, `hi-IN`, `kn-IN`, `ml-IN`, `mr-IN`, `od-IN`, `pa-IN`, `ta-IN`, `te-IN`.
- Odia is `od-IN` on these speech and text APIs. HTML `lang` is `or`. Odia Bulbul speaker tags use `or`.
- Bulbul v4 Flash speakers are lowercase persona IDs. v3 short names return 400. Always set `model` to `bulbul:v4-flash`.
- Transliterate returns `transliterated_text`. Language ID returns `language_code` and `script_code`.
- Document AI parse uses `language` and `output_format: "md"`.
- Embeddings model is `embeddinggemma-2`. Do not pass `dimensions`. Prefix documents and queries.
- HTTP 402 means the credit balance is empty. Do not retry.
- HTTP 403 on speech, text, translation, and chat means a bad or missing key.

## Spec drift left in code

See `NOTE(spec-drift)` comments in `lib/sarvam/`.
