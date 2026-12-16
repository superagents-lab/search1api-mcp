# ChatGPT plugin package

The ChatGPT plugin is the Codex plugin in `codex-plugin/`, uploaded as a ZIP at
platform.openai.com/plugins. The ZIP differs from `codex-plugin/` in two places:

- `name` in `.codex-plugin/plugin.json` is our OpenAI app ID
  (`app-6a71bcb8fcd4819189b81bf08f14b2a5`), or the upload is refused.
- `extensions["com.openai"].publication.release_notes` holds
  `chatgpt-plugin/release-notes.txt`, shown to reviewers.

To make a new upload:

1. Change `codex-plugin/` (listing copy, skill via `npm run sync:skills`), bump
   its `version`, and write what changed in `release-notes.txt`.
2. `npm run build:chatgpt-zip` writes `dist/search1api-chatgpt-plugin-<version>.zip`.
   CI also builds it on every push to main: download the
   `chatgpt-plugin-zip` artifact from the workflow run.
3. Upload it in the OpenAI portal, Reconnect if asked, then submit for review.

The listing should only name tools that are already published in ChatGPT.
