# Chrome Web Store listing — TenWords

Everything needed to submit `dist/tenwords-0.4.3.zip` (rebuild any time with
`powershell Compress-Archive -Path extension\* -DestinationPath dist\tenwords-0.4.3.zip -Force`).

## Listing fields

**Name:** TenWords

**Summary (≤132 chars):**
Every paragraph becomes exactly ten words. Condense any article in place,
skim it, restore with one click.

**Category:** Productivity → Tools

**Language:** English

**Description:**

TenWords rewrites the page you are reading so every paragraph is exactly
ten words, with a ten-word TL;DR pinned on top. It is not a summary panel
next to the page: the page itself collapses in place, paragraph by
paragraph, and one click restores the original.

How to use it:
- Press Alt+T (or click the ¶ icon) on any article.
- Or select part of a page, right-click, and choose Condense selection.
- Press again or hit "restore original" to get the full text back.

Setup: open the extension options, choose your provider (Anthropic, OpenAI,
DeepSeek, Kimi, or any OpenAI-compatible endpoint), and paste your own API
key. On a small model a long article costs roughly a tenth of a cent of API
usage. Your key stays in your browser profile, and your key and page text go
only to the provider you choose.

The ten-word guarantee is enforced in code, not trusted from the model:
word counts are checked, wrong summaries are retried with the reason, and
anything still off is fixed deterministically. Long documents run in
parallel batches and stream onto the page as they finish, so a
10,000-word article condenses in about half a minute.

TenWords collects nothing. No accounts, no servers of ours, no analytics.

**Homepage:** https://tenwords.io
**Privacy policy:** https://tenwords.io/privacy.html

## Screenshots (1280×800, in docs/store-assets/)

1. `shot-extension.png` — an article condensed in place with the TL;DR banner
2. `shot-webapp.png` — the companion web page with a condensed document
3. `shot-options.png` — the options page (BYOK setup)

## Privacy tab answers

**Single purpose:** Condense the text of the current page into ten-word
paragraph summaries, in place, at the user's request.

**Permission justifications:**
- `activeTab` — access the current page's text only when the user clicks
  the icon, presses the shortcut, or uses the context menu.
- `scripting` — inject the content script that replaces paragraphs and
  restores them.
- `storage` — store the user's own provider choice, model, and API key locally.
- `contextMenus` — the "Condense selection" right-click item.
- Host `https://api.anthropic.com/*` — send paragraph text to the user's
  own Anthropic account to generate summaries.
- Host `https://api.openai.com/*` — same, for users who choose OpenAI.
- Host `https://api.deepseek.com/*` — same, for users who choose DeepSeek.
- Host `https://api.moonshot.ai/*` — same, for users who choose Kimi.
- Host `http://localhost:4710/*` — optional mode that talks to the
  open-source TenWords service running on the user's machine instead.
- Optional hosts `https://*/*` and `http://localhost/*` — never requested up
  front. If the user picks the "Custom" provider, the extension asks Chrome
  for that one base URL's origin at save time, so people can point TenWords
  at their own OpenAI-compatible endpoint (Ollama, vLLM, and the rest).

**Data usage disclosure:** Website content (page text) is transmitted to the
AI provider the user selected (Anthropic, OpenAI, DeepSeek, Kimi, or the
user's own endpoint) solely to generate the summaries the user requested; it
is not collected, stored, or shared by the developer. Authentication
information (the user's own API key) is stored locally and transmitted only
to that provider. No data is sold, no data is used for unrelated purposes, no
data is used for creditworthiness.

**Remote code:** No. All executed code ships in the package; the API
returns data (JSON text), not code.

## Submission steps

TenWords is already in the store, so upload to the existing item. "New item"
would create a second listing.

1. Log into https://chrome.google.com/webstore/devconsole and open TenWords.
2. Package tab, **Upload New Package**, pick `dist/tenwords-0.4.3.zip`. The
   version must be higher than the one in the store.
3. Change the listing, screenshots, or privacy answers only if the text above
   changed. A new package does not change them.
4. **Submit for Review**. The current version stays live until the new one is
   approved, and then the new one publishes by itself unless you untick that in
   the dialog.
