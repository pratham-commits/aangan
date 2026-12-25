# Feedback for Sarvam

Rough edges found while wiring the APIs. No secrets.

- The Voices markdown page does not list persona IDs in the fetched text. The HTML catalog does. Malayalam and Odia IDs appear in that catalog even though one agent skill note said those languages had no dedicated personas.
- Decisions API field names differ from an older spec draft: choice and score use `criteria`.
- `reasoning_effort` disable value is documented as `null` on the chat page and as `"none"` on the models list. A live call with `null` and `max_tokens: 40` returned empty `content` and filled `reasoning_content`. `"none"` returned the short reply.
