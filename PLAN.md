# SmartResume MVP Plan

This plan is based on the current local codebase. Do not begin Task 1 until Task 0 is complete and reviewed.

## Task 0: Stabilize and Document the Current App

Purpose:

- Record the local working tree as the authoritative baseline.
- Preserve current behavior while identifying risks and future refactor points.

Current files likely affected:

- `docs/current-state.md`
- `AGENTS.md`
- `PLAN.md`
- Possibly `README.md` only if run instructions become inaccurate.

Acceptance criteria:

- Current architecture, dependencies, scripts, features, gaps, and risks are documented.
- SmartResume agent rules are documented.
- MVP plan exists with phased tasks.
- No product behavior changes are introduced.
- Available verification commands are run and results are recorded.

Test plan:

- Run `npm run build`.
- Run `npx tsc --noEmit` because no `typecheck` script exists.
- Record that lint and tests are not available if scripts do not exist.

Explicit non-goals:

- Do not implement schema migration.
- Do not change UI behavior.
- Do not add AI providers, database, auth, scraping, or interview features.

Rollback risk:

- Low. Documentation-only changes are easy to revert, but should not be reverted unless the user asks.

## Task 1: Introduce a Resume Workspace Schema

Purpose:

- Define a durable Master Resume data model separate from transient editor data and future JD-specific versions.
- Add runtime validation before data is trusted.

Current files likely affected:

- `types.ts`
- New schema module, likely `schemas/resume.ts` or `src/schemas/resume.ts` if a `src` folder is introduced later.
- `constants.ts`
- `App.tsx`
- `vite.config.ts` parser schema references.
- `package.json` if adding `zod`.

Acceptance criteria:

- A versioned resume workspace envelope exists:
  `ResumeWorkspaceV1 = { schemaVersion, masterResume, tailoredVersions, createdAt, updatedAt }`.
- `masterResume` is editable only through explicit user editing or import-confirmation flows.
- `tailoredVersions` are derived snapshots and must never mutate `masterResume`.
- Current `ResumeData` fields are mapped into the new schema without data loss.
- Zod validates persisted data.
- JD-specific version fields are represented separately and cannot overwrite Master Resume fields by type.
- Existing `INITIAL_DATA` can be expressed in the new schema.

Test plan:

- Unit tests for valid and invalid schema parsing once a test runner exists.
- Typecheck with strict mode target.
- Build.
- Manual load with existing local sample data.

Explicit non-goals:

- Do not migrate existing localStorage yet.
- Do not change Smart Import behavior yet.
- Do not build JD tailoring UI yet.

Rollback risk:

- Medium. Schema changes can affect most app state reads. Keep adapters small and reversible.

Task 1 status:

- Implemented `schemas/resumeWorkspace.ts` with Zod schemas for `MasterResume`, `TailoredResumeVersion`, `ResumePatch`, and `ResumeWorkspaceV1`.
- Added legacy adapters: `legacyResumeDataToMasterResume` and `legacyResumeDataToWorkspace`.
- Preserved existing `ResumeData` and did not migrate localStorage or replace current `App.tsx` state.
- Added `typecheck` and `test` scripts.
- Added Vitest unit tests for valid/invalid schemas, legacy conversion, structural separation, and invalid patch rejection.
- Strict mode was attempted but deferred because the project lacks `@types/react` and `@types/react-dom`; installing those declarations was blocked by the environment approval/usage limit. Strict mode remains a follow-up subtask.

## Task 2: Migrate Local Persistence Safely

Purpose:

- Read existing `smartResumeData` safely and migrate it into the versioned persistence envelope.
- Avoid losing user-entered resume content.

Current files likely affected:

- `App.tsx`
- New persistence module, likely `storage/resumeStorage.ts`.
- Zod schema module from Task 1.
- `constants.ts`

Acceptance criteria:

- Existing `smartResumeData` is detected and migrated once.
- Invalid persisted data falls back safely without crashing the app.
- Master Resume is saved explicitly and never overwritten by JD versions.
- Persistence code has no raw resume logging.
- A rollback or backup key is written before destructive migration if any destructive step is needed.

Test plan:

- Unit tests for empty storage, old valid `ResumeData`, malformed JSON, partial data, and new schema data.
- Manual browser test with preloaded old `smartResumeData`.
- Build and typecheck.

Explicit non-goals:

- Do not add cloud sync, auth, or database storage.
- Do not add JD tailoring.

Rollback risk:

- High if mishandled because user data can be lost. Migration must be additive and validated.

Task 2 status:

- Implemented `storage/resumeStorage.ts`.
- Added additive migration from valid legacy `smartResumeData` into `smartResumeWorkspaceV1`.
- Existing legacy `smartResumeData` is not deleted during migration.
- Invalid JSON and invalid partial legacy data fall back safely without crashing or writing a workspace.
- Existing valid `ResumeWorkspaceV1` is preferred over legacy data when both exist.
- Reset clears both legacy and workspace keys to preserve the existing reset-all-data behavior.
- Added unit tests for empty storage, valid legacy migration, malformed JSON, partial invalid legacy data, existing workspace loading, and reset clearing.
- Enabled TypeScript strict mode after adding `@types/react` and `@types/react-dom`.

## Task 3: Introduce a Parser Abstraction With Deterministic Mock Parsing and an Optional OpenAI Parser

Purpose:

- Make pasted resume text the stable MVP import path.
- Keep development and tests deterministic without requiring an API key.
- Reconcile the current OpenAI proxy with a parser abstraction instead of hardwiring UI to one provider.

Current files likely affected:

- `pages/ImportPage.tsx`
- `vite.config.ts`
- New parser modules, likely `parsers/mockResumeParser.ts` and `parsers/openAiResumeParser.ts`.
- Schema module from Task 1.
- `README.md`
- `.env.example`

Acceptance criteria:

- Text import works without images.
- Deterministic mock parser can produce structured data from known pasted text fixtures.
- OpenAI parser remains optional and does not block local development.
- Parser output is validated before entering app state.
- Missing API key produces a clear, non-destructive UI state.

Test plan:

- Unit tests for deterministic parser fixtures.
- API route tests if a server test harness is added.
- Manual pasted text import.
- Build and typecheck.

Explicit non-goals:

- Do not add image OCR as a required MVP path.
- Do not add job scraping or interview features.
- Do not save imported data automatically as Master Resume.

Rollback risk:

- Medium. Import currently overwrites editor data immediately, so the next task should reduce that risk.

Task 3 status:

- Implemented parser abstraction under `parsers/`.
- Preserved the existing `/api/parse-resume` browser contract while adding `{ parser }` metadata to successful responses.
- Added deterministic mock parsing for pasted text.
- Kept OpenAI parsing optional through `RESUME_PARSER_MODE=auto|mock|openai`.
- `auto` mode uses OpenAI when a usable `OPENAI_API_KEY` exists and otherwise falls back to deterministic mock parsing.
- OpenAI parser output is validated with Zod before returning to the UI.
- Mock image parsing returns an empty structured resume rather than fabricating facts.
- Added unit tests for parser selection, deterministic mock parsing, OpenAI success validation, and invalid OpenAI output rejection.

## Task 4: Add a Review-and-Confirm Parsing Flow

Purpose:

- Prevent imported parser output from overwriting existing resume data before the user reviews it.
- Let the user correct parsed fields before saving as Master Resume.

Current files likely affected:

- `App.tsx`
- `pages/ImportPage.tsx`
- New review component, likely `components/ParseReview.tsx`.
- Editor or shared field components if extracted.
- Persistence module.

Acceptance criteria:

- Parsed output lands in a draft/review state, not directly in Master Resume.
- User can compare, edit, confirm, or cancel parsed data.
- Confirm saves to Master Resume.
- Cancel preserves current Master Resume unchanged.
- Field-level provenance can be attached or reserved for Task 5.

Test plan:

- Manual test import, cancel, confirm, and edit-before-confirm.
- Unit tests for state transitions if state helpers are extracted.
- Build and typecheck.

Explicit non-goals:

- Do not tailor to a JD.
- Do not implement multi-version comparison yet.

Rollback risk:

- Medium. This changes the core import flow but protects data integrity.

Task 4 status:

- Added `components/ParseReviewModal.tsx`.
- The Smart Import page no longer causes parsed output to directly replace the current editor state.
- Parsed output is stored as a draft in `App.tsx`.
- Canceling review clears the draft and preserves the current editor state.
- Confirming review saves the draft through `saveMasterResumeData`, updates current editor state, and writes Master Resume persistence.
- The review flow reuses the existing `Editor` so parsed fields can be corrected before confirmation.
- Added storage tests for confirmed Master Resume saving and preserving compatible tailored versions.

## Task 5: Add One-JD Mock Fit Analysis and Patch-Based Tailored Version Creation

Purpose:

- Create a JD-specific version from Master Resume using a patch model.
- Ensure JD tailoring never mutates Master Resume.

Current files likely affected:

- New JD input component, likely `components/JDPanel.tsx`.
- New version manager/state module.
- Schema module for `TailoredResumeVersion`, `ResumePatch`, and evidence records.
- `App.tsx`
- Parser or analysis modules.

Acceptance criteria:

- User can paste one JD.
- App produces a deterministic mock fit analysis.
- App proposes patch-based changes against Master Resume.
- User can create a tailored version without changing Master Resume.
- Patches cannot fabricate unsupported claims.
- Each generated change links to source evidence or is marked as needing user confirmation.

Test plan:

- Unit tests for patch application and Master Resume immutability.
- Unit tests for no-fabrication guardrails in mock analysis fixtures.
- Manual create-tailored-version flow.
- Build and typecheck.

Explicit non-goals:

- Do not add real job scraping.
- Do not add multi-JD pipeline.
- Do not add interview preparation features.
- Do not call external AI unless the parser abstraction is already tested and gated.

Rollback risk:

- Medium to high. Versioning and patches touch product data contracts, so keep migration and patch application isolated.

Task 5 status:

- Added deterministic one-JD fit analysis under `tailoring/mockFitAnalysis.ts`.
- Added `applyPatchesToMasterResume` as an isolated pure helper.
- Generated patches only use existing resume evidence and currently use `emphasize` operations.
- Unsupported JD requirements are reported as unmatched and do not create fabricated resume content.
- Added the original JD analysis component, now migrated to `pages/JDAnalysisPage.tsx`.
- Added a header entry point for JD analysis.
- Created JD-specific `TailoredResumeVersion` snapshots and persisted them in `tailoredVersions`.
- Confirmed tailored version persistence validates that the version belongs to the current Master Resume.
- The current Master Resume remains unchanged when a tailored version is created.
- Added tests for fit analysis, no-fabrication guardrails, immutable patch application, version creation, and tailored persistence.

## Task 6: Add Version Comparison and Stable PDF Export

Purpose:

- Let users compare Master Resume and JD-specific versions.
- Make PDF export reliable for English and Chinese content.

Current files likely affected:

- `components/downloadWord.ts`
- `components/downloadPdf.ts`
- `components/ExactPDFPreviewPane.tsx`
- `components/PDFPrintPreviewModal.tsx`
- `server/docxToPdf.ts`
- `vite.config.ts`
- Version comparison component, likely `components/VersionCompare.tsx`.
- App state and version selector.
- Font assets under `public/fonts`.
- PDF tests or visual verification scripts.

Acceptance criteria:

- User can select Master Resume and at least one tailored version.
- Differences are visible and traceable to patches.
- PDF export uses the selected version.
- One immutable view-model snapshot records selected resume version, template version, and stable content hash.
- The right-side display, final-PDF dialog, download, and print use the same React PDF artifact.
- Chinese and English text render without mojibake.
- A4 pagination is stable for common one-page and two-page cases.
- Font licensing and distribution are acceptable.

Test plan:

- Manual PDF preview and download for English and Chinese fixtures.
- Visual regression or rendered PDF page screenshots if tooling is added.
- Build and typecheck.
- Bundle size check after font/PDF changes.

Explicit non-goals:

- Do not add cover letters.
- Do not add cloud export destinations.
- Do not add auth or database sync.

Rollback risk:

- Medium. PDF/font fixes can affect bundle size and rendering. Keep old export path unavailable only after the new path is verified.

Task 6 status:

- Added selected version state in `App.tsx`.
- Added a header version selector for Master Resume and tailored versions.
- PDF preview and PDF download now use the selected version.
- Added `components/VersionCompareModal.tsx`.
- Added `tailoring/versionComparison.ts` and tests.
- Replaced the DOCX/LibreOffice live path with one shared `ResumePDF` React PDF component.
- Added an editable DOCX preview with `docx-preview` and both previewed and direct `.docx` downloads.
- Retained the local Vite `/api/convert-docx-to-pdf` endpoint only as inactive rollback code.
- PDF.js renders the exact React PDF Blob used by download and print, so final PDF page count and content are authoritative.
- Long experience and project descriptions can cross pages instead of forcing whole entries onto later pages.
- The inactive conversion service uses isolated temporary directories and a project fontconfig pointing to the project font directory for Chinese output.
- Added `buildResumeViewModel()` as the only formatting, filtering, ordering, date, and visibility transformation boundary for PDF rendering.
- Immutable snapshots expose selected resume version, template version, and stable content hash.
- Preview synchronization is explicit; export is disabled while the debounced preview is stale.
- Font registration and load checks are centralized, and unsupported settings are reported instead of silently falling back.
- Static deployment no longer needs LibreOffice for the active PDF path.
- Removed the editable DOM preview mode and all Word download choices at the user's request.
- Lifted the generated immutable PDF artifact into `pages/ResumeWorkspacePage.tsx`; the final-PDF dialog cannot regenerate or substitute a different file.
- Replaced the former font, size, spacing, section-order, visibility, and photo-position controls with two fixed PDF language versions.
- The shared React PDF component draws vector icons for summary, experience, projects, education, skills, and custom headings.
- Personal information renders as an unheaded page-intro block in a fixed section order.
- Photo coordinates map to the A4 content area and the photo node is emitted before wrapping content so it stays on the intended first page.
- Version/template/hash diagnostics and the visible compatibility-font notice were removed from the toolbar and final-PDF dialog.
- Added fixed Chinese and English template copy for headings, contact labels, skill categories, and current-date labels without translating user evidence.
- Replaced zero-width CJK break preparation with deterministic fixed-width wrapping that does not add English hyphens to Chinese lines.

## Career Workflow Expansion

### Phase 1: Separate Workflow Pages

Status: completed.

- Added React Router with persistent navigation.
- Added `/resume`, `/import`, `/jd-analysis`, `/resume-optimization`, and `/interview-prep`.
- Moved Smart Import and JD analysis from top-level modals to independent pages.
- Kept one shared Resume Workspace state source and left persistence/schema behavior unchanged.
- Added context-only optimization and interview pages; their AI actions remain disabled.

### Phase 2: Strategic JD Analysis API

Purpose:

- Implement the user-provided senior recruiter/career strategist JD-analysis prompt through a dedicated server-side workflow.

Acceptance criteria:

- Zod validates a structured report containing role positioning, weighted responsibilities, must-have and nice-to-have skills, experience, culture, pressure, value, recommendation, and strategic advice.
- The raw JD is sent only after explicit user action and is never logged.
- The page distinguishes source JD text, model analysis, and locally derived resume evidence.
- Analysis failure cannot create or mutate a resume version.

Non-goals:

- Do not optimize the resume in the JD-analysis request.
- Do not scrape job sites or add company intelligence from unverified sources.

### Phase 3: Evidence-Grounded Resume Optimization

Purpose:

- Implement the user-provided recruiter/ATS optimization prompt as a separate workflow that consumes Master Resume plus one confirmed JD analysis.

Acceptance criteria:

- Model output is validated as proposed patches, not a replacement Master Resume object.
- Every proposal links to source resume evidence and relevant JD requirements.
- Unsupported employers, titles, dates, metrics, skills, degrees, and achievements are rejected.
- The user reviews and confirms patches before a new `TailoredResumeVersion` is saved.
- Master Resume remains unchanged.

Non-goals:

- Do not silently apply rewritten text.
- Do not fabricate metrics or infer missing career facts.

### Phase 4: Interview Preparation Generation

Purpose:

- Implement the user-provided interview-coach prompt from one confirmed JD and one selected final tailored resume version.

Acceptance criteria:

- Zod validates positioning, a 90-second introduction, predicted questions, evidence-linked examples, STAR guidance, pressure tests, reverse questions, match summary, and final checklist.
- Resume evidence references remain traceable to the selected immutable version.
- Generated preparation content is stored separately and cannot mutate any resume version.

Non-goals:

- Do not add live audio/video interviewing in this phase.
- Do not add authentication, database sync, or interview recording.

### Phase 5: Workflow History, Privacy, and Regression Coverage

- Add versioned persisted records for JD reports, optimization runs, and interview guides only after their schemas stabilize.
- Add request cancellation, typed errors, retry boundaries, and explicit data-sending notices.
- Add API contract tests, evidence/no-fabrication tests, route tests, and end-to-end workflow tests.
