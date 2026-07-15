# Current State

This document records the current local SmartResume implementation before any schema or product refactor. The current local working tree is the source of truth.

## Repository State

- Branch: `main`, tracking `origin/main`.
- Recent commits:
  - `7e88b5c feat: Initialize Smart Resume Builder project`
  - `a399b84 Initial commit`
- Current unstaged changes:
  - Modified: `App.tsx`, `README.md`, `components/Editor.tsx`, `components/ImportModal.tsx`, `constants.ts`, `index.html`, `package.json`, `tsconfig.json`, `types.ts`, `vite.config.ts`
  - Deleted: `components/Preview.tsx`
  - Added but untracked: `.env.example`, `AGENTS.md`, `PLAN.md`, `STATUS.md`, `components/JDAnalysisModal.tsx`, `components/PDFDownloadButton.tsx`, `components/PDFPreviewPane.tsx`, `components/ParseReviewModal.tsx`, `components/ResumePDF.tsx`, `components/VersionCompareModal.tsx`, `docs/current-state.md`, `eslint.config.js`, `package-lock.json`, `parsers/`, `public/fonts/`, `schemas/`, `storage/`, `tailoring/`
- Staged changes: none at inspection time.

## Framework, Dependencies, and Scripts

The app is a Vite + React + TypeScript single-page application.

Runtime dependencies:

- `react` `18.2.0`
- `react-dom` `18.2.0`
- `lucide-react` `0.344.0`
- `@react-pdf/renderer` `^3.1.10`
- `docx` `^9.7.1`
- `docx-preview` `^0.4.0`
- `pdfjs-dist` `^5.7.284`
- `zod` `^4.4.3`

Development dependencies:

- `@vitejs/plugin-react` `^5.0.0`
- `typescript` `~5.8.2`
- `vite` `^6.2.0`
- `@types/node` `^22.14.0`
- `@types/react`
- `@types/react-dom`
- `eslint`
- `@eslint/js`
- `typescript-eslint`
- `eslint-plugin-react-hooks`
- `eslint-plugin-react-refresh`
- `jszip` `^3.10.1`
- `vitest` `^4.1.10`

Available npm scripts:

- `npm run dev` - starts Vite dev server.
- `npm run build` - builds production assets with Vite.
- `npm run preview` - serves the built production bundle.
- `npm run typecheck` - runs `tsc --noEmit`.
- `npm run test` - runs unit tests with Vitest.
- `npm run lint` - runs ESLint.

TypeScript is configured in `tsconfig.json` with `strict` enabled. The project uses `allowJs`, `isolatedModules`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, and `noEmit`.

## Current Codebase Structure

- `index.html`
  - Loads Tailwind from CDN.
  - Loads Google Inter font.
  - Keeps an import map for React and lucide, although the Vite entry point now loads `/index.tsx`.
  - Uses `lang="zh-CN"`.
- `index.tsx`
  - Mounts `<App />` inside `React.StrictMode`.
- `App.tsx`
  - Owns `resumeData` state.
  - Owns `workspace` state for version selection.
  - Initializes through `loadResumeDataForEditor(localStorage, INITIAL_DATA)`.
  - Valid legacy `smartResumeData` is migrated into `smartResumeWorkspaceV1` without deleting the legacy key.
  - Invalid localStorage data falls back to `INITIAL_DATA` without crashing.
  - Renders a fixed header, left editor panel, right A4-style preview panel, and `ImportModal`.
  - Keeps the editor UI on `TRANSLATIONS.zh` while the fixed PDF template has explicit `中文版本` and `English Version` outputs.
  - Reset clears `smartResumeData` and restores `INITIAL_DATA`.
  - Smart Import stores parsed output as a review draft first.
  - Confirming the review draft updates the current editor state and saves Master Resume persistence.
  - Header version selector controls the right-side preview and PDF export target.
  - The right side renders only the authoritative React PDF artifact with PDF.js canvases.
  - App owns the generated immutable PDF artifact and passes that exact object to the header action and final-PDF dialog.
  - App compares the desired snapshot hash with the displayed artifact and disables export while they differ.
  - Ignores the legacy `smartResumeLayout` preference and always builds PDF snapshots from `FIXED_RESUME_LAYOUT`.
  - The prior DOM reference preview and Word download choices are no longer reachable from the live UI.
- `components/Editor.tsx`
  - Edits personal details, photo, experience, projects, education, and skills.
  - Adds/removes experience, project, and education entries.
  - Adds skills with Enter, removes skills individually, and can compact skills by deduplicating and filtering overlong items.
  - Uses Chinese section labels from `TRANSLATIONS.zh`, but several field labels and placeholders are still hardcoded in English.
- `components/ImportModal.tsx`
  - Provides text and image tabs.
  - Text tab posts pasted resume text to `/api/parse-resume`.
  - Image tab converts the uploaded file to a data URL and posts it to `/api/parse-resume`.
  - Shows inline errors for empty input and API failures.
  - On success, calls `onImport(result.resumeData)` and closes the modal; App opens the review flow.
- `components/ParseReviewModal.tsx`
  - Lets users review and edit parsed data before it becomes the current Master Resume.
  - Shows lightweight current-vs-parsed counts and reuses the existing `Editor` for corrections.
  - Cancel leaves the current editor state unchanged.
  - Confirm saves the draft as Master Resume.
- `components/JDAnalysisModal.tsx`
  - Lets users paste one JD.
  - Runs deterministic mock fit analysis against the current Master Resume.
  - Shows requirement matches and generated low-risk patches.
  - Creates a JD-specific tailored version without replacing the current Master Resume.
- `components/VersionCompareModal.tsx`
  - Shows patch-level differences between Master Resume and the selected tailored version.
  - Makes linked patch reasons visible.
- `parsers/resumeParser.ts`
  - Selects parser mode from `RESUME_PARSER_MODE`.
  - Supports `auto`, `mock`, and `openai`.
  - Validates parser input and output boundaries.
- `parsers/mockResumeParser.ts`
  - Provides deterministic pasted-text parsing for local development and tests.
  - Supports Markdown headings, Chinese section names, Chinese contact labels, project sections, bullet descriptions, and `YYYY-MM - 至今` date ranges.
  - Returns empty structured fields for image-only mock parsing rather than fabricating resume facts.
- `parsers/openAiResumeParser.ts`
  - Contains the OpenAI Responses API implementation.
  - Validates OpenAI output against the legacy `ResumeData` schema before returning it.
- `parsers/resumeParser.test.ts`
  - Covers deterministic mock parsing, parser selection, OpenAI output validation, and invalid output rejection.
  - Uses `demo_resume.md` as the local Markdown resume fixture for ongoing parser regression tests.
- `tailoring/mockFitAnalysis.ts`
  - Provides deterministic one-JD mock fit analysis.
  - Generates only `emphasize` patches from existing resume evidence.
  - Applies patches by reordering evidence in a tailored snapshot without mutating Master Resume.
- `tailoring/mockFitAnalysis.test.ts`
  - Covers patch creation, no-fabrication guardrails, immutable patch application, and tailored version creation.
- `tailoring/versionComparison.ts`
  - Provides pure comparison summaries for Master Resume vs tailored versions.
- `tailoring/versionComparison.test.ts`
  - Covers comparison summaries and wrong-master rejection.
- `components/ResumePDF.tsx`
  - Is the single active `@react-pdf/renderer` document component for preview and export.
  - Defines fixed A4 size, margins, font size, line height, wrapping behavior, page breaks, titled-section icons/underlines, and photo placement.
  - Renders personal identity as an unheaded page-intro block and positions its photo inside the A4 content bounds.
- `components/resumePdfText.ts`
  - Pre-wraps long CJK and mixed-language body text to the fixed A4 content width without inserting zero-width characters or English hyphens.
- `components/resumeViewModel.ts`
  - Provides the pure `buildResumeViewModel()` boundary.
  - Centralizes formatting, section ordering/visibility, date ranges, paragraph splitting, and skill grouping.
  - Creates immutable PDF snapshots with selected resume version, template version, and stable content hash.
- `components/resumePdfFontConfig.ts` and `components/resumePdfFonts.ts`
  - Centralize PDF font resolution, registration, loading validation, and accessible substitution details.
  - Reject unknown font settings and report font-load failures instead of silently falling back.
- `components/downloadWord.ts`
  - Generates a real editable `.docx` package with the `docx` library.
  - Uses borderless fixed-layout tables for module structure, personal contact columns, company/title/date headers, education, and categorized skills.
  - Embeds a distinct Lucide-derived PNG beside every built-in and custom section heading, including personal information.
  - Applies the global line-height setting to the personal heading, name, title, and contact rows.
  - Keeps long work and project descriptions outside indivisible rows so they paginate naturally.
  - Uses the bundled OFL-licensed Noto Sans SC font in the inactive Word export path.
- `components/WordPrintPreviewModal.tsx`
  - Retained as inactive rollback code; it is not imported by the live app.
- `components/downloadPdf.ts`
  - Generates a PDF artifact from an immutable snapshot through the shared `ResumePDF` component.
  - Validates the generated PDF header and non-empty size.
  - Preserves the exact snapshot on the artifact reused for preview, download, and print.
- `components/ExactPDFPreviewPane.tsx`
  - Debounces snapshot generation and uses PDF.js canvases to render the exact React PDF Blob.
  - Exposes stale, rendering, ready, and error synchronization states.
  - Publishes a new artifact only after its canvases replace the displayed preview.
- `components/PDFPrintPreviewModal.tsx`
  - Uses the same PDF Blob for preview, download, and native print.
- `components/DownloadMenu.tsx`
  - Provides one final-PDF button only.
  - Receives the already-generated PDF artifact rather than generating another file.
  - Disables export while preview content is stale and freezes the selected artifact when the dialog opens.
- `components/PDFPreviewPane.tsx`
  - Retained as inactive rollback code and covered by its existing component test.
  - It is no longer imported by `App.tsx` or included in the production bundle.
- `server/docxToPdf.ts`
  - Converts uploaded DOCX bytes to PDF through headless LibreOffice in an isolated temporary directory.
  - Uses a per-request LibreOffice profile and a fontconfig file pointing to `public/fonts`.
  - Does not log raw resume content.
- `constants.ts`
  - Contains only `TRANSLATIONS.zh`.
  - Contains `INITIAL_DATA`, still using an English sample resume.
  - Removed prior mock Chinese translation data and mock import data.
- `types.ts`
  - Defines `PersonalDetails`, `Experience`, `Project`, `Education`, and `ResumeData`.
  - Removed the previous `Language` union type.
- `schemas/resumeWorkspace.ts`
  - Defines the Task 1 domain schema with Zod.
  - Exports `MasterResume`, `TailoredResumeVersion`, `ResumePatch`, and `ResumeWorkspaceV1` inferred types.
  - Includes legacy conversion from existing `ResumeData` to `MasterResume` and `ResumeWorkspaceV1`.
- `schemas/resumeWorkspace.test.ts`
  - Covers schema parsing and legacy conversion.
- `storage/resumeStorage.ts`
  - Provides safe localStorage read/migration helpers.
  - Uses `smartResumeData` as the legacy key and `smartResumeWorkspaceV1` as the new workspace key.
  - Saves confirmed Master Resume data to both legacy and workspace persistence.
  - Saves JD-specific tailored versions into `tailoredVersions` after validating Master Resume ownership.
  - Does not log raw resume data.
- `storage/resumeStorage.test.ts`
  - Covers empty storage, valid migration, malformed JSON, invalid partial legacy data, existing workspace data, and reset clearing.
- `vite.config.ts`
  - Starts dev server on port `3000`, host `0.0.0.0`.
  - Adds a custom Vite middleware at `/api/parse-resume`.
  - Adds `/api/convert-docx-to-pdf` for raw DOCX uploads up to 32 MiB.
  - Loads `RESUME_PARSER_MODE`, `OPENAI_API_KEY`, and optional `OPENAI_MODEL` from env.
  - Loads optional `LIBREOFFICE_BIN` for the conversion executable.
  - Delegates parsing to the parser abstraction.
  - Returns `{ resumeData, parser }` to the browser.
- `.env.example`
  - Documents parser settings and optional `LIBREOFFICE_BIN`.
- `README.md`
  - Documents local install, `.env.local`, OpenAI key, and `npm run dev`.
- `demo_resume.md`
  - Local Markdown resume demo fixture used for manual Smart Import testing and parser regression tests.
- `package-lock.json`
  - Present locally and generated from npm install.
- `public/fonts/NotoSansSC-Regular.woff`
  - OFL-licensed Noto Sans SC subset registered once for active React PDF preview/export.
- `public/fonts/NotoSansSC-OFL.txt`
  - Bundled SIL Open Font License for the distributable PDF font asset.
- `public/resume-icons/*.png`
  - Seven transparent Lucide-derived section icons retained for inactive DOCX generation.
  - The active shared `ResumePDF` component draws matching vector section icons directly.

## Local Modifications From the Likely Original Prototype

Based on the current diff from `HEAD`, the local version differs from the original prototype in these important ways:

- Replaced the original browser print export through several prototypes; the current live path has converged on one shared React PDF component and immutable artifact.
- Deleted `components/Preview.tsx`, which was the editable HTML preview and print target.
- Added an authoritative PDF.js final preview; prior DOM and DOCX previews remain inactive rollback code.
- Added true DOCX generation and DOCX-to-PDF conversion during earlier iterations; they no longer participate in live preview/export.
- Removed the header Save button.
- Removed the language toggle.
- Removed mock language switching from English to Chinese demo data.
- Removed mock Smart Import data and the delayed fake parser.
- Added real pasted-text and image upload inputs in `ImportModal`.
- Added a local Vite `/api/parse-resume` proxy that calls OpenAI Responses API.
- Added `.env.example` for OpenAI credentials.
- Added `package-lock.json`.
- Replaced the earlier local proprietary/TTC font attempts with the distributable Noto Sans SC WOFF asset used by React PDF.
- Changed `index.html` from `lang="en"` to `lang="zh-CN"` and removed print CSS.
- Updated `README.md` from the AI Studio template to local Smart Resume Builder instructions.
- Added ESLint tooling and split PDF preview/download into lazy chunks to reduce initial app bundle size.

## Current Working Features

- App shell loads as a two-panel resume editor and preview.
- Users can edit personal details, experience, projects, education, skills, and profile photo in the editor.
- Users can add and remove experience entries, project entries, education entries, and skills.
- Users can compact skills to keep the list shorter and more professional.
- Users can select a Chinese or English PDF template version; this localizes headings, contact labels, skill-group labels, and `至今` / `Present` without rewriting resume evidence.
- PDF font size, line height, section spacing, section order, visibility, and photo coordinates are fixed and have no user-facing adjustment controls.
- Reset restores the built-in sample data and removes `smartResumeData` from localStorage.
- Smart Import modal accepts pasted text or an uploaded image.
- Without `OPENAI_API_KEY`, the import endpoint returns a visible error instead of silently using mock data.
- The live preview is the exact React PDF output rendered with PDF.js; there is no HTML resume preview.
- The live UI exposes only the final PDF; its right-side display, dialog, download, and print actions reuse one immutable artifact.
- Preview/export snapshots internally record selected resume version, template version, and stable content hash without showing diagnostic metadata in the toolbar.
- Export is paused during the preview debounce/render window.
- English, Chinese, mixed-language, long-bullet, and multi-page PDF fixtures generate successfully.
- Production build currently succeeds.

## Incomplete or Demo-Only Features

- A Task 1 `MasterResume` and `ResumeWorkspaceV1` schema exists.
- A Task 2 safe migration path now initializes the editor from valid `ResumeWorkspaceV1` data or migrates valid legacy `smartResumeData`.
- Imported parser output now requires review and explicit confirmation before it updates the current editor state.
- A deterministic one-JD mock tailoring flow exists and stores tailored snapshots in `tailoredVersions`.
- Version comparison UI exists for selected tailored versions.
- The migration path for existing `smartResumeData` is additive and preserves the legacy key.
- Persistent data and API responses are not yet validated at the live app boundary.
- TypeScript strict mode is enabled.
- UI localization is partial: section labels are Chinese, but several form labels remain English.
- Active React PDF export uses the bundled OFL-licensed Noto Sans SC asset.
- The current OpenAI parser prompt asks the model not to fabricate, but output is not traceable to source evidence.
- The parser Vite API exists only in dev/preview context; it is not a production backend. The DOCX-to-PDF route is inactive rollback code.

## Risky Code Paths

- `App.tsx` reads persistence through `storage/resumeStorage.ts`; raw localStorage parsing is isolated and validated there.
- Confirmed parsed data still replaces the whole current editor state; the review step is the current guardrail until field-level patch review exists.
- `/api/parse-resume` may send raw resume text or image data to OpenAI when `RESUME_PARSER_MODE=openai` or `auto` with an API key; privacy handling needs stricter boundaries.
- API response validation now uses local Zod validation, but parser provenance/evidence is still limited.
- The local API catches errors broadly and returns error messages, but there is no typed error contract.
- The parser currently returns only final fields, not evidence spans or confidence.
- The active PDF path embeds a roughly 1.5 MiB Noto Sans SC WOFF; first generation still depends on successful browser font loading.
- The former ten system-font preferences remain in inactive compatibility code but are no longer exposed in the live UI; the fixed PDF uses the embedded compatibility font.
- React PDF pagination can leave extra whitespace around indivisible headings and short grouped blocks; the fixed wrapper hard-splits exceptionally long unbroken URLs and identifiers when needed.
- Inactive DOM/Word preview components remain as rollback debt until their removal is handled separately.
- The inactive DOCX/LibreOffice export path remains as rollback debt and still contributes repository complexity.
- Tailwind is loaded from CDN, so offline/dev reproducibility depends on external network access.
- The import map in `index.html` is likely legacy and unnecessary with Vite bundling.
- Image upload allows large base64 payloads up to a server-side 12 MB request limit, but the browser UI says max 5 MB without enforcing it client-side.

## What Should Be Preserved

- Treat the current local implementation as authoritative.
- Preserve the current two-panel editor/preview workflow.
- Preserve user-facing editor capabilities: edit personal details, photo, experience, education, and skills.
- Preserve Smart Import as a primary entry point, but add review before save/overwrite.
- Preserve the single immutable PDF snapshot and shared `ResumePDF` component for preview and export.
- Preserve existing localStorage key `smartResumeData` until a migration safely reads it.
- Preserve the no-fabrication parser instruction.
- Preserve the local OpenAI proxy idea so API keys are not exposed in browser code.
- Preserve existing local modifications unless a later change documents why a behavior is replaced.

## What Should Be Refactored Later

- Introduce a versioned Master Resume schema and persistent data envelope.
- Add Zod schemas and migrations before changing persistence.
- Enable TypeScript strict mode and fix resulting type errors deliberately.
- Move parsing logic out of `vite.config.ts` into typed modules.
- Add a deterministic local mock parser for development and tests.
- Add a review-and-confirm parsing screen before updating saved data.
- Separate Master Resume from JD-specific tailored versions.
- Add patch-based tailoring so JD versions never overwrite the Master Resume.
- Add evidence tracing for AI-generated field changes.
- Replace or subset the current local TTF with a clearly redistributable CJK TTF/OTF font before publishing or open-sourcing.
- Remove the inactive DOCX preview/conversion path after the React PDF flow has enough production coverage.
- Keep lint, typecheck, tests, and build verification scripts passing.
- Remove legacy import map and CDN Tailwind when the project is ready for a more controlled build pipeline.
