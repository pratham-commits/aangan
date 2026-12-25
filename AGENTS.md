## Sarvam AI

Before writing or changing code that calls Sarvam AI, read
https://docs.sarvam.ai/api/developer-tools/build-with-ai.md and follow its
"Instructions for AI agents".
Look up every endpoint, parameter and model ID in the docs (append `.md` to a
page URL, or use the sarvam-docs MCP server) instead of relying on memory.
Use the official `sarvamai` SDK where the build spec asks for it, call REST with
`fetch` and the `api-subscription-key` header, and read the key from
`SARVAM_API_KEY`. Never hard-code the key. Never install the `openai` package.
