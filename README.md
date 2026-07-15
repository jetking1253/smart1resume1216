<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Smart Resume Builder

Resume editor with structured AI import and real-time PDF preview.

## Run Locally

**Prerequisites:** Node.js


1. Install dependencies:
   `npm install`
2. Create `.env.local`:
   `cp .env.example .env.local`
3. Set `OPENAI_API_KEY` in `.env.local`
4. Run the app:
   `npm run dev`

The AI import feature calls the local Vite endpoint `/api/parse-resume`, which uses `RESUME_PARSER_MODE`:

- `auto`: use OpenAI when `OPENAI_API_KEY` is configured, otherwise use deterministic mock parsing.
- `openai`: require `OPENAI_API_KEY` and call OpenAI.
- `mock`: use deterministic local parsing for development and tests.

OpenAI calls are proxied through the local Vite endpoint so the API key is not exposed in browser code.

## Document Export

- The UI exposes one final-PDF workflow only; the separate editable preview and Word download choices have been removed.
- `buildResumeViewModel()` creates one ordered and formatted view model from the selected resume version and layout settings.
- One immutable snapshot records the resume version, template version, and stable content hash.
- The shared `ResumePDF` React PDF component generates the file shown by PDF.js.
- The right-side PDF.js view, final-PDF dialog, download, and print actions reuse that exact generated artifact.
- Export is disabled while the debounced preview is stale.

See `docs/pdf-preview-export-verification.md` for the manual consistency checklist and current font/pagination limitations.
