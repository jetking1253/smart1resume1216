# SmartResume Status

## 2026-07-06 Task 1: Resume Workspace Schema

Implemented:

- Added `zod` runtime validation.
- Added `vitest` unit test runner.
- Added `schemas/resumeWorkspace.ts`.
- Added `schemas/resumeWorkspace.test.ts`.
- Added npm scripts:
  - `typecheck`: `tsc --noEmit`
  - `test`: `vitest run`
- Updated `PLAN.md` terminology:
  - Task 1 is now "Resume Workspace Schema".
  - Persistence envelope is `ResumeWorkspaceV1 = { schemaVersion, masterResume, tailoredVersions, createdAt, updatedAt }`.
  - Task 3 is now "Introduce a Parser Abstraction With Deterministic Mock Parsing and an Optional OpenAI Parser".

Compatibility:

- Existing `ResumeData` type is preserved.
- Existing `smartResumeData` localStorage behavior is unchanged.
- `App.tsx` state is not replaced by the new workspace schema.
- `ImportModal` behavior is unchanged.
- PDF rendering behavior is unchanged.
- No JD tailoring UI, database, auth, scraping, or interview features were added.

Manual verification:

- Existing `INITIAL_DATA` converts to `MasterResume` through `legacyResumeDataToMasterResume`; covered by unit tests.
- No new code reads, writes, migrates, or deletes localStorage keys. Current localStorage usage remains only in existing `App.tsx` reset/load behavior.
- Attempted to start a temporary Vite dev server on `127.0.0.1:3010`; sandbox rejected local listen with `EPERM`.
- Attempted escalated dev-server verification; approval was rejected by the environment usage limit.
- `npm run build` still succeeds, so the current app bundle remains buildable.

Commands run:

- `npm run typecheck` - passed.
- `npm run test` - passed, 1 test file, 7 tests.
- `npm run build` - passed with existing large chunk warning from PDF-related bundle size.
- `npm run lint` - not available; no lint script exists.

Strict-mode status:

- TypeScript `strict` mode was attempted.
- It exposed missing React declaration packages: `@types/react` and `@types/react-dom`.
- Installing those packages was blocked by the environment approval/usage limit.
- This blocker was resolved in Task 2 by installing the React declaration packages and enabling `strict`.

## 2026-07-07 Task 2: Safe Local Persistence Migration

Implemented:

- Installed React 18-aligned `@types/react` and `@types/react-dom`.
- Enabled TypeScript `strict` mode.
- Added `storage/resumeStorage.ts`.
- Added `storage/resumeStorage.test.ts`.
- Added additive migration from `smartResumeData` to `smartResumeWorkspaceV1`.

Compatibility:

- Existing `ResumeData` remains the live editor state shape.
- Valid legacy `smartResumeData` is preserved and not deleted during migration.
- Valid legacy `smartResumeData` is converted to `ResumeWorkspaceV1` and written under `smartResumeWorkspaceV1`.
- Invalid or malformed legacy storage falls back to `INITIAL_DATA` without crashing and without writing a workspace.
- Existing `smartResumeWorkspaceV1` is preferred when present and valid.
- Reset clears both old and new keys to preserve reset-all-data semantics.
- No raw resume, email, phone, or JD text is logged.

Commands run:

- `npm run lint --if-present` - passed; no lint script is currently defined.
- `npm run typecheck` - passed with strict mode enabled.
- `npm run test` - passed, 2 test files, 13 tests.
- `npm run build` - passed with the existing large chunk warning from PDF-related bundle size.
- `npm run dev -- --host 127.0.0.1 --port 3010` - Vite started successfully and reported ready.
- `curl -I http://127.0.0.1:3010/` - could not connect from a separate sandbox command even while the Vite session remained running; the temporary server was stopped with Ctrl-C.

## 2026-07-07 Task 3: Parser Abstraction

Implemented:

- Added `parsers/resumeParser.ts`.
- Added `parsers/mockResumeParser.ts`.
- Added `parsers/openAiResumeParser.ts`.
- Added `parsers/resumeParser.test.ts`.
- Updated `/api/parse-resume` middleware in `vite.config.ts` to delegate to the parser abstraction.
- Added `RESUME_PARSER_MODE=auto` to `.env.example`.

Compatibility:

- Existing `ImportModal` still posts to `/api/parse-resume`.
- Successful API responses still include `resumeData`.
- Successful API responses now also include `parser`.
- `RESUME_PARSER_MODE=auto` uses OpenAI when `OPENAI_API_KEY` is configured and deterministic mock parsing otherwise.
- `RESUME_PARSER_MODE=openai` requires `OPENAI_API_KEY`.
- `RESUME_PARSER_MODE=mock` never calls OpenAI.
- Mock image parsing does not fabricate resume facts; it returns empty structured fields.
- No JD tailoring UI, database, auth, scraping, or interview features were added.

Commands run:

- `npm run lint --if-present` - passed; no lint script is currently defined.
- `npm run typecheck` - passed.
- `npm run test` - passed, 3 test files, 21 tests.
- `npm run build` - passed with the existing large chunk warning from PDF-related bundle size.
- `RESUME_PARSER_MODE=mock npm run dev -- --host 127.0.0.1 --port 3011` - Vite started successfully and reported ready.
- `curl -sS -X POST http://127.0.0.1:3011/api/parse-resume ...` - could not connect from a separate sandbox command even while Vite reported ready; the temporary server was stopped with Ctrl-C.

## 2026-07-07 Task 4: Review-and-Confirm Parsing Flow

Implemented:

- Added `components/ParseReviewModal.tsx`.
- Changed `App.tsx` so parsed data enters `parseReviewDraft` instead of directly replacing `resumeData`.
- Confirming a draft calls `saveMasterResumeData`, updates the current editor state, and closes the review modal.
- Canceling a draft clears only the draft and preserves current editor state.
- Added `saveMasterResumeData` to `storage/resumeStorage.ts`.
- Added tests for confirmed Master Resume persistence.

Compatibility:

- Existing `/api/parse-resume` endpoint and `ImportModal` API call are unchanged.
- The editor still uses `ResumeData` as its live state shape.
- PDF rendering behavior is unchanged.
- No JD tailoring UI, database, auth, scraping, or interview features were added.

Commands run:

- `npm run lint --if-present` - passed; no lint script is currently defined.
- `npm run typecheck` - passed.
- `npm run test` - passed, 3 test files, 23 tests.
- `npm run build` - passed with the existing large chunk warning from PDF-related bundle size.

## 2026-07-07 Task 5: One-JD Mock Fit Analysis and Tailored Versions

Implemented:

- Added `tailoring/mockFitAnalysis.ts`.
- Added `tailoring/mockFitAnalysis.test.ts`.
- Added `components/JDAnalysisModal.tsx`.
- Added `saveTailoredResumeVersion` to `storage/resumeStorage.ts`.
- Added a `JD 分析` header button.

Compatibility:

- Creating a tailored version does not mutate `masterResume`.
- Tailored versions are saved under `tailoredVersions`.
- Patch generation only emphasizes existing resume evidence.
- Unsupported JD requirements do not create patches and do not fabricate skills, employers, titles, dates, metrics, degrees, or achievements.
- Current editor state remains the Master Resume view; version switching/comparison is deferred to Task 6.
- No real job scraping, multi-JD pipeline, database, auth, or interview features were added.

Commands run:

- `npm run lint --if-present` - passed; no lint script is currently defined.
- `npm run typecheck` - passed.
- `npm run test` - passed, 4 test files, 29 tests.
- `npm run build` - passed with the existing large chunk warning from PDF-related bundle size.

## 2026-07-07 Task 6: Version Comparison and Selected-Version PDF Export

Implemented:

- Added selected version state in `App.tsx`.
- Added a version selector for Master Resume and JD-specific versions.
- PDF preview and `PDFDownloadLink` now use the selected version.
- Added `components/VersionCompareModal.tsx`.
- Added `tailoring/versionComparison.ts`.
- Added `tailoring/versionComparison.test.ts`.
- Adjusted PDF wrapping so long summary, experience, and education blocks can paginate.

Compatibility:

- Left editor remains the Master Resume editor.
- Selecting a tailored version only changes preview/export/comparison.
- Master Resume is not mutated by selecting or comparing versions.
- Existing tailored versions remain persisted in `tailoredVersions`.
- Chinese PDF rendering still depends on the existing local Hiragino TTC font; proper font licensing and rendered-PDF visual QA remain follow-up work.

Commands run:

- `npm run lint --if-present` - passed; no lint script is currently defined.
- `npm run typecheck` - passed.
- `npm run test` - passed, 5 test files, 31 tests.
- `npm run build` - passed with the existing large chunk warning from PDF-related bundle size.
- `npm run dev -- --host 127.0.0.1 --port 3012` - Vite started successfully and reported ready.
- `curl -I http://127.0.0.1:3012/` - could not connect from a separate sandbox command even while Vite reported ready; the temporary server was stopped with Ctrl-C.

## 2026-07-07 Hardening: Bundle Split and Lint Tooling

Implemented:

- Added ESLint flat config in `eslint.config.js`.
- Added `npm run lint`.
- Installed ESLint, TypeScript ESLint, React Hooks, and React Refresh lint dependencies.
- Split PDF download into `components/PDFDownloadButton.tsx`.
- Split PDF preview into `components/PDFPreviewPane.tsx`.
- Removed direct `@react-pdf/renderer` imports from `App.tsx`.

Results:

- Initial app bundle dropped to about `257.99 kB` minified / `77.78 kB` gzip.
- PDF renderer is now isolated in a lazy `ResumePDF` chunk of about `1,324.25 kB` minified / `437.99 kB` gzip.
- The build warning remains because the lazy PDF chunk is still large, but it no longer dominates the initial app bundle.
- Chinese PDF rendering was still relying on the local `HiraginoSansGB.ttc` at this point; a later hardening pass replaced it with `ArialUnicode.ttf`.

Commands run:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 5 test files, 31 tests.
- `npm run build` - passed with one large lazy PDF chunk warning.

## 2026-07-07 Local Run Check

Observed:

- `npm run dev -- --host 127.0.0.1 --port 3000` initially started after escalation.
- The app loaded at `http://127.0.0.1:3000/`.
- The main editor UI, Smart Import button, JD analysis button, version selector, and PDF download button were visible.
- Browser verification exposed that `NISC18030.ttf` triggered an `@react-pdf/renderer` `unitsPerEm` runtime error and left the PDF preview blank.

Fixed:

- Replaced the attempted `NISC18030.ttf` font with `ArialUnicode.ttf`.
- Simplified PDF font registration to a single regular font face and removed fake bold font-face registration.
- Confirmed Node-side minimal PDF generation succeeds with `ArialUnicode.ttf`.

Limitations:

- Restarting the Vite dev server for a clean browser-side verification was blocked by the environment usage limit after the first server was stopped.
- Final browser-side PDF visual verification still needs to be rerun locally with `npm run dev -- --host 127.0.0.1 --port 3000`.

Commands run:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 5 test files, 31 tests.
- `npm run build` - passed with one large lazy PDF chunk warning.

## 2026-07-08 Blank Preview Fix

Observed:

- The generated PDF file itself is not blank. A Node-side render of the real `ResumePDFDocument` produced a valid one-page PDF and Poppler rendered it to a visible PNG.
- The blank area is caused by the browser embedded PDF preview path, not by missing resume data.

Fixed:

- Replaced the right-side embedded PDF preview with a DOM-rendered A4-style page preview in `components/PDFPreviewPane.tsx`.
- Kept true PDF generation isolated to `components/PDFDownloadButton.tsx` and `components/ResumePDF.tsx`.
- Added `components/PDFPreviewPane.test.tsx` to assert the preview renders resume content and does not output an iframe.

Commands run:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 6 test files, 32 tests.
- `npm run build` - passed with one large lazy PDF download chunk warning.

## 2026-07-08 Demo Resume Import Fix

Observed:

- `demo_resume.md` was present but empty at the start of this pass.
- Smart Import only accepted pasted text or image files, so uploading a Markdown resume was not supported.
- The deterministic parser only recognized a narrow English plain-text format.

Fixed:

- Populated `demo_resume.md` with a stable Chinese Markdown resume fixture.
- Added `.md` and `.txt` file upload support to the Smart Import text tab.
- Enhanced deterministic parsing for Markdown headings, Chinese labels, Chinese section names, project sections, bullet descriptions, and `YYYY-MM - 至今` date ranges.
- Added parser regression coverage that reads and parses `demo_resume.md`.

Commands run:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 6 test files, 33 tests.
- `npm run build` - passed with one large lazy PDF download chunk warning.

## 2026-07-08 Parse Review Modal Scroll Fix

Observed:

- The parse review modal could show parsed summary fields, but users could not reliably scroll down to inspect long experience, education, and skills content.

Fixed:

- Changed the parse review modal to a fixed `92vh` layout.
- Kept the title, stats, and footer actions fixed inside the modal.
- Made the middle editor area the single scroll container.
- Added an `Editor` scroll mode so the shared editor can either scroll itself in the main app or let a parent modal own scrolling.

Commands run:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 6 test files, 33 tests.
- `npm run build` - passed with one large lazy PDF download chunk warning.

## 2026-07-08 Chinese Resume Section Classification Fix

Observed:

- Chinese Markdown resumes with additional sections could leak content into the previous section.
- Education parsing was too position-based and could count non-education lines as multiple education entries.
- Some Chinese labels such as `应聘岗位` were not recognized as job title fields.

Fixed:

- Unknown Markdown level-2 headings now stop the previous known section instead of being appended to it.
- Added more aliases for work, internship, project, education, and skill sections.
- Education parsing now looks for school/degree/year signals instead of blindly pairing every two lines.
- Added regression coverage for a PDK/CAD-style Chinese resume where work experience, education, certificates/courses, and skills must remain separated.

Commands run:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 6 test files, 34 tests.
- `npm run build` - passed with one large lazy PDF download chunk warning.

## 2026-07-08 Multiple Work Experience Parsing Fix

Observed:

- Multiple work experience entries could be merged or split incorrectly when resumes used formats such as company/title/date on separate lines.
- Markdown heading and bullet structure was being stripped too early, so entry boundaries were harder to detect reliably.

Fixed:

- The deterministic parser now preserves internal markers for Markdown heading lines and bullet lines while parsing.
- Work entries now support these formats:
  - company heading plus `role | date range`
  - company, role, and date range on three separate lines
  - compact company/role/date lines
- Date parsing now handles compact ranges such as `2023.01-至今` and normalizes month values to `YYYY-MM`.
- Added regression coverage for multiple Chinese work experiences with separate company, role, and date lines.

Commands run:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 6 test files, 35 tests.
- `npm run build` - passed with one large lazy PDF download chunk warning.

## 2026-07-08 Projects, Compact Skills, and Word Download

Implemented:

- Added `projects` to the live `ResumeData` shape.
- Added a dedicated project experience editor section with add/delete support.
- Updated deterministic and OpenAI parser schemas so project experience is separate from work experience.
- Updated persistence adapters so projects round-trip through Master Resume and legacy editor data.
- Added a compact skills action that deduplicates, removes overlong non-keyword items, and caps skill count.
- Added a Word-compatible `.doc` download button alongside PDF download.
- Updated preview and PDF export to include project experience.

Verification:

- `demo_resume.md` now parses into 2 work experiences, 1 project, 1 education entry, and 12 compact skills.

Commands run:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 6 test files, 35 tests.
- `npm run build` - passed with one large lazy PDF download chunk warning.

## 2026-07-08 Skill Extraction Accuracy

Implemented:

- Added a shared professional skill extraction utility used by both deterministic parsing and the editor's compact skills action.
- Skill extraction now keeps explicit skill-section entries, supplements only skills that appear in the source resume text, and avoids fabricating skills.
- Added high-confidence technical keyword detection for frontend/full-stack and PDK/CAD resumes, including PDK, PCell, EDA, CAD, SKILL, TCL, Virtuoso, Calibre, DRC, LVS, 版图验证, and 脚本开发.
- Filtered noisy skill phrases such as soft skills, whole responsibility sentences, and generic ability/experience descriptions.
- Tightened the optional OpenAI parser instruction so AI parsing does not place soft skills, full sentences, or unsupported skills into `skills`.

Verification:

- Added parser regression coverage for PDK/CAD resumes where skills are inferred from original resume evidence even without a clean skills section.
- Added compact-skill regression coverage for noisy Chinese skill phrases.

Commands run:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 6 test files, 37 tests.
- `npm run build` - passed with the existing large PDF download chunk warning.

Follow-up refinement:

- Tightened Chinese skill detection so arbitrary short Chinese phrases are no longer treated as skills unless they match an explicit professional skill label.
- Filtered responsibility/result phrases such as `发布质量明显提升`, `支持多个工艺平台复用`, `开发工程辅助工具`, `自动生成日报`, and `参数化版图设计`.
- Updated parser tests using the exact false positives observed in the UI screenshot.
- Clarified the OpenAI parser prompt: `skills` should contain noun-like keywords such as languages, tools, platforms, frameworks, methods, or domain keywords, not action/result phrases.

Follow-up verification:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 6 test files, 38 tests.
- `npm run build` - passed with the existing large PDF download chunk warning.

## 2026-07-08 Editable Preview and Export Alignment

Implemented:

- Converted the right-side A4 preview into an editable resume canvas for the Master Resume version.
- Preview edits update the same `ResumeData` state as the left editor for personal details, summary, experience, projects, education, and skills.
- JD-tailored version previews remain read-only so derived snapshots do not accidentally mutate the Master Resume.
- Replaced direct `@react-pdf/renderer` download with browser print/save-to-PDF using the current DOM preview canvas and print CSS.
- Added print CSS so only the A4 preview canvas is printed, with A4 page sizing and hidden editor/header chrome.
- Reworked Word export HTML to use Word-friendly table layout and A4 page settings instead of flexbox.

Current limitation:

- PDF export now opens the browser print flow; users should choose "Save as PDF" in the print dialog.
- Word export is still HTML-based `.doc`, not a true `.docx` package, so it is more stable than before but not guaranteed to be pixel-identical to the browser preview.
- A full manual pagination editor is still a later task; current pagination is handled by browser print layout.

Verification:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 6 test files, 38 tests.
- `npm run build` - passed.
- Browser DOM check confirmed `.print-area`, `[data-resume-page]`, the PDF button, and editable preview nodes are present.

## 2026-07-08 Font and Size Layout Controls

Implemented:

- Added `ResumeLayoutSettings` for resume-level layout controls.
- Added right-side preview controls for font family and global base font size.
- Font options include modern sans, Chinese sans, Chinese serif, and English serif presets.
- Layout settings persist in `localStorage` under `smartResumeLayout`.
- The editable preview now applies the selected font family and scales headings, body text, dates, descriptions, and skill tags from the same base font size.
- Word export now receives the same layout settings and maps preview pixel sizes into Word point sizes.

Verification:

- Added a static preview regression test to confirm layout font settings are rendered into the A4 preview page.
- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 6 test files, 39 tests.
- `npm run build` - passed.

## 2026-07-09 Dark Mode

Implemented:

- Added a header theme toggle button that switches between light mode and dark mode.
- Persisted the app theme in `localStorage` under `smartResumeTheme`.
- Added global dark-mode styling for the app shell, header, editor, layout toolbar, form controls, and modal surfaces.
- Kept the resume A4 page itself white so preview, print-to-PDF, and Word export remain suitable for resume delivery.

Verification:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 6 test files, 39 tests.
- `npm run build` - passed.

## 2026-07-09 Module Ordering Controls

Implemented:

- Added `ResumeSectionKey` and persisted `sectionOrder` inside `ResumeLayoutSettings`.
- Added up/down controls in the preview layout toolbar for Summary, Work, Projects, Education, and Skills modules.
- Existing saved layout settings are migrated in-memory by appending any missing modules in the default order.
- The editable preview applies section ordering through CSS `order` values.
- Word export now uses the same `sectionOrder`, so exported modules follow the preview order.
- Personal/contact header remains fixed at the top.

Verification:

- Added preview regression coverage for configured section order.
- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 6 test files, 40 tests.
- `npm run build` - passed.

## 2026-07-09 Per-Module Layout and Custom Sections

Implemented:

- Replaced per-module line-height and module-spacing controls with global line-height and module-spacing controls.
- Added module hide/restore for built-in sections, preserving the underlying resume data.
- Added custom section support to `ResumeData`, local validation, Master Resume conversion, preview rendering, and Word export.
- Added "自定义模块" creation from the preview toolbar and the left editor.
- Custom modules now appear in the left editor and the right preview, so both sides can edit the same title/content.
- Custom modules can also be edited directly in the preview and deleted from the layout toolbar.
- Preview and Word export both use the same section order, visibility, line-height, and spacing settings.
- Existing saved layout settings are tolerated and filled with defaults for new fields.

Verification:

- Added preview regression coverage for hidden sections, custom sections, and global spacing/line-height.
- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 6 test files, 41 tests.
- `npm run build` - passed.

## 2026-07-09 Unified Download Menu and Word Encoding

Implemented:

- Replaced separate Word/PDF header buttons with a single "下载" dropdown.
- PDF export remains browser print/save-to-PDF so it uses the current editable preview DOM.
- Word export now uses one shared helper with explicit UTF-8 BOM bytes, Word-compatible `Content-Type` metadata, `zh-CN` language metadata, and Chinese section labels.
- Word filenames are sanitized before download to avoid slash/colon characters breaking the downloaded file name.
- Removed the old separate Word button component to avoid duplicate export paths.

Verification:

- Added unit tests for Chinese Word HTML encoding, BOM bytes, and safe Word filename conversion.
- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 7 test files, 43 tests.
- `npm run build` - passed.

## 2026-07-09 Skill Stack Presentation for Exports

Implemented:

- Added a presentation-layer skill grouping helper inspired by open resume schemas that model skills as named groups with keyword lists.
- PDF preview and exported documents now render skills as categorized technology stack lines instead of loose scattered tags.
- Semiconductor/CAD skills are grouped under `EDA/CAD`; Python/TCL/SKILL/Shell are grouped under `编程/脚本`.
- Noisy non-skill fragments, numeric fragments, and responsibility/result phrases are filtered through the existing compact skill logic before display/export.
- Word export line-height now uses explicit `pt` units with `mso-line-height-rule: exactly`, avoiding Word interpreting a unitless line-height as tiny point values and overlapping text.

Verification:

- Added unit tests for semiconductor/CAD and front-end skill stack grouping.
- Extended Word export tests to verify categorized Chinese skill output and filtering.
- `npm run test` - passed, 8 test files, 45 tests.
- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run build` - passed.

## 2026-07-09 Stable DOCX and Raster PDF Export

Implemented:

- Replaced the previous HTML-based `.doc` export with a real `.docx` export using the `docx` package.
- The Word export now writes structured paragraphs, tables, headings, bullets, and categorized skills directly into OOXML instead of relying on Word to interpret browser HTML.
- Replaced browser print/save-to-PDF with a raster PDF export using `html2canvas` and `jspdf`.
- PDF export now captures the current `[data-resume-page]` DOM preview as an image and writes it to A4 PDF pages, avoiding CJK font encoding/mojibake in generated PDFs.
- Added `saveGeneratedFile`, which prefers `showSaveFilePicker` so async-generated DOCX/PDF files are not silently blocked after the user click.
- Export libraries are dynamically imported from the download menu so the initial app bundle stays smaller.

Tradeoffs:

- Raster PDF preserves visual fidelity and avoids Chinese mojibake, but text inside the exported PDF is image-based rather than selectable/searchable.
- True text PDF with selectable Chinese text remains a later task that needs a verified redistributable CJK font and rendered-PDF visual QA.

Verification:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 8 test files, 45 tests.
- `npm run build` - passed. Build still reports a large `downloadPdf` chunk, isolated behind dynamic import.

Superseded:

- The raster PDF export was replaced later the same day by a true `@react-pdf/renderer` text PDF export after CJK font, Chinese line wrapping, and pagination issues were addressed.

## 2026-07-09 React-PDF Text PDF Export

Implemented:

- Replaced the raster `html2canvas`/`jspdf` PDF path with `@react-pdf/renderer` again.
- Removed `html2canvas` and `jspdf` dependencies from `package.json`.
- `downloadPdf.ts` now generates a real text PDF from `ResumePDFDocument` and still uses the save-file helper.
- `ResumePDFDocument` now consumes `ResumeData` plus `ResumeLayoutSettings`, including module order, hidden modules, global line-height, global section spacing, custom sections, and categorized skills.
- Registered the local single TTF `public/fonts/ArialUnicode.ttf` for React PDF in both browser and Node/Vite SSR verification contexts.
- Added PDF text handling for CJK: Chinese uses zero-width soft break points, and Chinese/ASCII boundaries are normalized with spaces to avoid English-style hyphenation such as `EDA-`.
- Skills are kept together with their section heading during pagination.

Verification:

- Generated a real React PDF fixture at `tmp/pdfs/react-pdf-cjk-test.pdf`.
- Rendered the fixture with Poppler to PNG and visually confirmed Chinese is readable, not mojibake, with no overlapping text.
- Used `pdfplumber` to confirm the generated PDF is text-based and contains Chinese content, not a raster-only image.
- Added unit tests for PDF blob generation and file-name normalization.
- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 9 test files, 47 tests.
- `npm run build` - passed. Build still reports the large `downloadPdf` chunk, isolated behind dynamic import.

## 2026-07-07 Hardening: PDF Chinese Font Path

Implemented:

- Added `public/fonts/ArialUnicode.ttf`.
- Switched `components/ResumePDF.tsx` from the TTC font collection to the single TTF `ResumeCJK` registration.
- Removed the previous unused `public/fonts/HiraginoSansGB.ttc` file.
- Removed the attempted `public/fonts/NISC18030.ttf` file after browser verification showed it triggers an `unitsPerEm` runtime error in `@react-pdf/renderer`.

Results:

- The PDF renderer now uses a single TTF font path, which avoids the TTC parsing risk that caused Chinese mojibake.
- A minimal Node-side `@react-pdf/renderer` PDF generation check succeeds with `ArialUnicode.ttf`.
- Browser-side Vite restart verification is still pending because the local dev-server restart approval was blocked by the environment usage limit.
- Font redistribution/licensing still needs confirmation before publishing or pushing this project publicly.

Commands run:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 5 test files, 31 tests.
- `npm run build` - passed with one large lazy PDF chunk warning.

## 2026-07-10 Preview Section Headings

Implemented:

- Added the missing `个人总结` heading to the DOM resume preview.
- Added heading icons and title underlines to all built-in DOM preview sections:
  `个人总结`, `工作经历`, `项目经历`, `教育经历`, and `专业技能`.
- Added the same heading icon and underline treatment to custom sections in the DOM preview.
- Added a matching icon marker and underline treatment to all React-PDF section headings so downloaded PDFs do not drop the section-heading style.
- Added a regression test for DOM preview section headings with icons and underlines.

Verification:

- Browser-checked `http://127.0.0.1:3000/`; all visible resume preview sections had `hasIcon: true` and `borderBottomWidth: 1px`.
- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 9 test files, 48 tests.
- `npm run build` - passed. Build still reports the expected large lazy `downloadPdf` chunk warning.

## 2026-07-10 Free Photo Placement And Scaling

Implemented:

- Added persisted resume-layout settings for photo size and normalized X/Y page position.
- Added a `照片大小` slider that appears after a photo is uploaded (48-180 px).
- Made the photo directly draggable anywhere inside the DOM resume page while keeping it within page bounds.
- Kept photo controls available for layout-only editing without mutating Master Resume content.
- Added backward-compatible defaults when an existing `smartResumeLayout` value has no photo settings.
- Applied the same normalized position and scaled size to the `@react-pdf/renderer` document.
- Added a DOM preview regression test for persisted photo size and coordinates.

Verification:

- Browser-checked `http://127.0.0.1:3000/`; the app loads normally and photo controls remain hidden when no photo is present.
- Generated a temporary React-PDF A4 fixture with a synthetic four-color image at 120 px, X=0.72, Y=0.18.
- Rendered the fixture with Poppler and visually confirmed the circular image size and free position match the configured values.
- Removed all temporary PDF and image verification artifacts afterward.
- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 9 test files, 49 tests.
- `npm run build` - passed. Build still reports the expected large lazy `downloadPdf` chunk warning.

## 2026-07-10 Print Preview And Section Icon Fixes

Implemented:

- Replaced the React-PDF blue square heading markers with real vector icons for summary, experience, projects, education, skills, and custom sections.
- Removed the extra bottom divider from the summary container in both the DOM preview and generated PDF; the heading underline remains.
- Changed the PDF download action into a `PDF 预览与打印` flow that generates the final PDF in a modal before download or printing.
- Added working `下载 PDF` and `打印` actions inside the exact-PDF preview modal.
- Added responsive A4 page boundary guides to the DOM preview using light gray dashed lines and page labels.
- Excluded page boundary guides from browser print output.

Verification:

- Generated a one-page Chinese React-PDF fixture and rendered it to PNG with Poppler.
- Visually confirmed all five built-in section icons render as vector outlines, Chinese text is readable, and the summary has no trailing divider.
- Browser-checked `http://127.0.0.1:3000/`: two dashed page boundaries were present for the current DOM content, the first at 1122 px, and the summary bottom border width was 0 px.
- Browser-opened the final PDF preview iframe and confirmed both download and print actions are enabled with no console errors.
- Rebuilt Vite's dependency cache once to clear a stale Yoga renderer instance after hot module replacement; a clean reload generated the browser PDF successfully.
- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed after temporary visual-verification fixture cleanup, 9 test files and 49 tests.
- `npm run build` - passed. Build still reports the expected large lazy `downloadPdf` chunk warning.

## 2026-07-10 Authoritative PDF And Word Previews

Implemented:

- Added `personal` as a first-class resume layout module. It now participates in module order, hide/restore, global line-height, and global section-spacing controls in the DOM preview, React-PDF export, and DOCX export.
- Expanded the font selector to exactly five common Chinese choices and five common English choices, grouped in the UI. Browser preview and DOCX Latin runs use the selected font stack.
- Added `编辑预览` and `最终 PDF` modes. The final mode is the default and renders the exact `@react-pdf/renderer` download Blob, so the visible page count is authoritative.
- Added PDF.js canvas rendering for the final PDF. This removes the dependency on browser PDF plugins that left `blob:` iframe previews blank in the in-app browser.
- Updated the download-menu PDF modal to use the same PDF.js canvas preview; its hidden Blob target remains available for the native print action.
- Kept the DOM A4 dashed lines as editing guides only; the UI reports both reference and final page counts and warns when they differ.
- Changed Word export to a `Word 预览与下载` flow using `docx-preview` against a generated DOCX before saving or printing.
- Split DOCX text into CJK and Latin runs. CJK runs use an embedded `Arial Unicode MS` font while Latin runs keep the selected Word font, preventing missing Chinese content without discarding English font selection.
- Added Word-specific print CSS so printing from the Word preview prints only the rendered DOCX pages.
- Added PDF page counting plus regression coverage for the personal module and the 5+5 font option contract.

Verification:

- Parsed and generated artifacts from `demo_resume.md`, as requested for ongoing manual testing.
- Rendered the generated React-PDF file with Poppler: Chinese text, vector section icons, underlines, and two A4 pages were visible and correctly paginated.
- Browser-checked the final PDF mode: the same generated PDF rendered as two PDF.js canvases and the toolbar reported `最终 PDF · 2 页`.
- Browser-checked the Word modal: the generated DOCX rendered one page for the current initial fixture and contained the name, `个人总结`, work experience, projects, education, and skills.
- Confirmed the downloadable DOCX package contains `word/document.xml`, a font table, and the embedded Unicode font payload; it is not an empty HTML wrapper.
- The bundled headless LibreOffice verifier did not resolve the embedded CJK font and showed square glyphs. Browser DOCX rendering is verified, but direct Microsoft Word UI verification remains pending because the local app-control channel was unavailable.
- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 10 test files and 51 tests.
- `npm run build` - passed. The build reports expected lazy PDF/PDF.js chunk-size warnings; PDF and Word code remains loaded on demand.

## 2026-07-11 DOCX-First Word And PDF Export

Implemented:

- Made a real editable DOCX the single source for document export.
- Reworked DOCX layout around borderless fixed-layout tables for personal contact columns, module structure, company/title/date rows, education, and categorized skills.
- Kept long experience and project descriptions outside indivisible table rows so content can paginate without large blank areas.
- Word browser preview and Word download now reuse the same generated DOCX Blob.
- Added a direct Word download option alongside the existing Word preview/download flow.
- Added a normal browser-download fallback when an asynchronous save-file picker loses transient click activation; explicit picker cancellation is still respected.
- Added `server/docxToPdf.ts` and Vite `/api/convert-docx-to-pdf` middleware using headless LibreOffice.
- Added an isolated LibreOffice profile, temporary working directory, and fontconfig pointing to `public/fonts` for Chinese conversion.
- Replaced the active React-PDF export path with DOCX-to-PDF conversion; the old React-PDF module remains inactive as a rollback path.
- PDF.js now renders the converted PDF. The PDF modal generates one Blob and shares it between canvas preview, download, and print.
- Updated the current Markdown demo parser for its latest PDK/CAD content without overwriting `demo_resume.md`.
- Documented the optional `LIBREOFFICE_BIN` setting and the server-side LibreOffice requirement.

Verification:

- Generated a true DOCX from `demo_resume.md` and converted that exact file with LibreOffice.
- Poppler reported six A4 pages, valid PDF 1.7 output, and readable Chinese metadata.
- Rendered and visually inspected all six PDF pages: Chinese text, table alignment, icons, and section underlines are present; long work/project entries flow across pages.
- Posted the same DOCX to the live Vite conversion endpoint and received a valid six-page A4 PDF.
- The first rendered page from direct conversion and API conversion had an identical SHA-256 pixel hash.
- Browser-checked the current built-in sample: final mode and the PDF modal both reported two pages; Word preview rendered the real table-based DOCX content and exposed download controls.
- Browser console had no application errors; only the pre-existing Tailwind CDN production warning remained.
- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 11 test files and 53 tests.
- `npm run build` - passed.
- `git diff --check` - passed.

Deployment note:

- PDF conversion requires LibreOffice on the machine serving the Vite API. Static-only hosting needs an equivalent backend conversion service.
- `docx-preview` is a browser content/layout approximation; authoritative PDF pagination is the final converted PDF shown by PDF.js.

## 2026-07-11 Single Final-PDF Workflow

Implemented:

- Removed the `编辑预览` / `最终 PDF` mode switch and the approximate DOM preview from the live app.
- The right panel now renders only the authoritative converted PDF.
- Lifted the generated PDF Blob into `App.tsx`; the right-side PDF.js renderer, final-PDF dialog, download, and print receive that same Blob.
- Removed the download dropdown and every Word preview/download choice from the live UI.
- Replaced the dropdown with one `最终 PDF` button that is disabled while the current file is regenerating.
- Renamed the PDF dialog to `最终 PDF` and states that display, download, and print use the same file.
- Added photo horizontal and vertical position sliders so removing the draggable DOM preview does not remove photo-placement control.
- Kept the borderless-table DOCX generator internally because it remains the source passed to LibreOffice for final PDF conversion.

Reason for removed behavior:

- The DOM and `docx-preview` renderers could not guarantee the same pagination as LibreOffice. Removing them from the live flow eliminates competing page counts and makes the converted PDF the only user-visible document artifact.

Verification:

- Browser-checked `http://127.0.0.1:3000/`: only `最终 PDF · 2 页` is visible in the right panel.
- The header exposes one `最终 PDF` action and no Word choices.
- The final-PDF dialog reports `当前显示、下载和打印使用同一文件 · 2 页` and exposes only download/print actions.
- Browser console reported no application errors.
- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 11 test files and 53 tests.
- `npm run build` - passed; the inactive DOM and Word preview chunks are no longer included in the production output.

## 2026-07-11 Guaranteed Section Icons And Personal Layout Controls

Implemented:

- Added a `个人信息` heading to the final document so personal information follows the same section contract as every other module.
- Generated seven transparent Lucide-derived PNG assets for personal, summary, experience, projects, education, skills, and custom sections.
- Embedded those PNGs into the DOCX instead of relying on Unicode icon glyphs that can disappear during LibreOffice font substitution.
- Kept Unicode markers only as a non-browser fallback for isolated Node tests.
- Confirmed all built-in and custom section keys use the shared `sectionOrder`; every module has the same up/down controls.
- Renamed the global control to `行距（含个人）` and verified personal heading, identity, title, and contact paragraphs use that value.

Verification:

- DOCX regression coverage asserts seven PNG media files and seven drawing elements are present.
- The regression test moves summary before personal and confirms final document XML follows that order.
- The same test verifies the personal block contains the configured `w:line` value.
- Browser-checked the converted final PDF: personal, summary, experience, project, education, and skills icons are visibly rendered.
- Browser-clicked `个人下移`, confirmed the module list changed to `总结` then `个人`, and restored the original order afterward.
- Final PDF remained two pages and the browser console reported no application errors.
- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test` - passed, 11 test files and 53 tests.
- `npm run build` - passed.

## 2026-07-14 Preview-To-Export React PDF Consistency

Implemented:

- Reactivated `@react-pdf/renderer` as the only live PDF document renderer and removed DOCX/LibreOffice conversion from the active preview/export path.
- Added the pure `buildResumeViewModel()` boundary for section filtering, ordering, visibility, date formatting, paragraph splitting, CJK wrapping preparation, and skill grouping.
- Added immutable PDF snapshots containing the selected resume version, template version (`smartresume-classic-a4-v1`), and a stable content hash.
- Changed the live preview to generate one artifact from that snapshot through the shared `ResumePDF` component.
- Kept PDF.js as the display layer; the final dialog, download, and print receive the exact artifact already displayed.
- Added explicit preview synchronization states. Editing updates state immediately, marks the preview stale, and disables export until the debounced artifact has been rendered to canvases.
- Captured the artifact and filename when the final-PDF dialog opens so later mutable editor state cannot change that export.
- Centralized font resolution, React PDF registration, browser loading checks, and errors.
- Added a visible notice that the current PDF uses the embedded `Arial Unicode MS` compatibility font when a system-font preference cannot be embedded; unknown settings and load failures are blocking instead of silent fallbacks.
- Defined A4 dimensions, margins, line heights, section spacing, wrapping, and pagination behavior inside `ResumePDF`.
- Added `docs/pdf-preview-export-verification.md` with the manual consistency checklist.

Automated verification:

- Stable preview/export content-hash equality is covered.
- Selected tailored resume version propagation into the PDF snapshot is covered.
- English, Chinese, mixed-language, long-bullet, and multi-page fixtures all generate valid non-empty PDFs.
- The multi-page fixture is asserted to contain more than one page.
- `npm run lint` - passed with no warnings.
- `npm run typecheck` - passed.
- `npm run test` - passed, 12 test files and 62 tests.
- `npm run build` - passed; expected lazy React PDF/PDF.js chunk-size warnings remain.

- `git diff --check` - passed.

Manual verification:

- Generated a mixed Chinese/English two-page A4 audit PDF with React PDF.
- `pdfinfo` confirmed 2 A4 pages, React PDF producer metadata, selected resume version, and template version.
- Rendered and visually inspected both pages with Poppler: text, section order, vector icons, underlines, margins, and wrapping were readable with no overlap or mojibake.
- In the live app, editing the name immediately showed `预览待同步，已暂停导出` and disabled export.
- After synchronization, the final button was enabled and the PDF.js preview hash matched the desired snapshot hash.
- The final-PDF dialog exposed the same full hash, selected version, template version, and page count.
- A clean page reload produced two preview canvases and no new browser console errors.

Known limitations:

- The redistribution and embedding license for `public/fonts/ArialUnicode.ttf` must be reviewed before public distribution.
- The ten system-font choices are not individually bundled; the active PDF reports its embedded compatibility font explicitly.
- Very long unbroken URLs/identifiers and CJK/Latin boundary cases can still produce suboptimal line breaks.
- React PDF can leave extra whitespace around headings or grouped blocks near a page boundary.
- The inactive DOCX/LibreOffice files and endpoint remain as rollback debt but are not imported by the live PDF flow.

## 2026-07-14 Personal Header And Photo Placement Cleanup

Implemented:

- Removed the personal-information section heading, icon, and underline from the shared React PDF template.
- Kept personal information as a first-class reorderable module, while rendering its name, title, and contacts directly at the page-content start.
- Moved the absolute photo node before wrapped resume sections so React PDF does not attach it to a later physical page.
- Changed normalized photo coordinates to map inside the A4 content rectangle, respecting left/right/top/bottom margins and photo dimensions.
- Removed visible resume-version/template/hash diagnostics from the preview toolbar and final-PDF dialog.
- Removed the visible embedded-font compatibility banner; the selected font control retains accessible/hover details, and actual font-load failures remain blocking errors.
- Added a photo-data fixture to PDF generation tests.

Manual verification:

- Used the existing live photo state at 72 px, X=79%, Y=2%.
- Confirmed the photo appears on page 1 inside the upper-right content area.
- Confirmed the name, title, and contacts moved upward after the personal heading was removed.
- Confirmed the quoted version/template/hash and font-banner text are no longer visually present.
- Confirmed the final-PDF dialog no longer shows diagnostic metadata.

Verification commands:

- `npm run lint` - passed with no warnings.
- `npm run typecheck` - passed.
- `npm run test` - passed, 12 test files and 63 tests.
- `npm run build` - passed; expected lazy React PDF/PDF.js chunk-size warnings remain.
- `git diff --check` - passed.

## 2026-07-14 Fixed Chinese And English PDF Templates

Implemented:

- Replaced all live font, font-size, line-height, section-spacing, section-order, visibility, and photo-position controls with a two-option language selector.
- Added `中文版本` and `English Version` PDF variants. They share one immutable resume snapshot path and one fixed A4 layout; only template headings, contact labels, skill-group labels, and `至今` / `Present` copy differ.
- Stopped reading and writing `smartResumeLayout`. The existing key is left untouched for non-destructive compatibility.
- Fixed the A4 template at 14 px source size, 1.45 line height, 18 px section spacing, standard section order, and a 72 px upper-right photo position.
- Removed zero-width CJK characters from the PDF view-model transformation.
- Added deterministic fixed-width CJK/mixed-language wrapping that preserves text, keeps punctuation with adjacent characters, and avoids English hyphens at Chinese line breaks.
- Reserved fixed upper-right text space whenever a photo exists so identity and contact content cannot overlap it.
- Bumped the template snapshot identifier to `smartresume-fixed-a4-v2` and included the selected locale in immutable PDF snapshots and PDF metadata.

Automated verification:

- Added fixed-layout, language-localization, locale-snapshot, and CJK wrapping tests.
- `npm run lint` - passed with no warnings.
- `npm run typecheck` - passed.
- `npm run test` - passed, 13 test files and 70 tests.
- `npm run build` - passed; expected lazy React PDF/PDF.js chunk-size warnings remain.
- `git diff --check` - passed.

Manual verification:

- Loaded the persisted `demo_resume.md` data in the local app and rendered the Chinese PDF as three A4 pages.
- Confirmed the long Chinese summary stays inside the right margin without standalone Markdown rules, zero-width artifacts, or line-end English hyphens.
- Switched to the English template and confirmed `Professional Summary`, `Experience`, `Phone`, `Email`, `Location`, and `Present` render in the same fixed layout.
- Confirmed the live UI has no layout adjustment controls and the browser console contains no application errors.

Known limitation:

- The English template localizes structural copy only. Resume evidence remains exactly as entered and is not automatically translated or rewritten.

## 2026-07-15 Public Repository Font Hardening

Implemented:

- Replaced the active local `ArialUnicode.ttf` PDF dependency with the Chinese Simplified Noto Sans SC regular WOFF distributed under the SIL Open Font License.
- Added the font license beside the bundled asset in `public/fonts/NotoSansSC-OFL.txt`.
- Updated the shared React PDF browser and Node font registration paths and added WOFF signature validation.
- Updated the inactive Word export reference to the same Noto Sans SC asset.
- Kept the local proprietary Arial font untouched but excluded it from source control.
- Excluded generated `tmp/` artifacts from source control.

Verification commands:

- Targeted PDF/font/Word tests - passed, 5 test files and 28 tests.
- `npm run lint` - passed with no warnings.
- `npm run typecheck` - passed.
- `npm run test` - passed, 13 test files and 78 tests.
- `npm run build` - passed; expected lazy React PDF/PDF.js chunk-size warnings remain.

## 2026-07-15 Career Workflow Routing

Implemented:

- Added React Router and a persistent application shell with active navigation and global theme control.
- Added independent `/resume`, `/import`, `/jd-analysis`, `/resume-optimization`, and `/interview-prep` routes.
- Moved the live Smart Import and deterministic JD analysis workflows from top-level modals into independent pages.
- Kept one shared Resume Workspace state source across all routes.
- Kept parsed-resume review as an explicit confirmation layer before Master Resume is saved.
- Kept JD versions derived from Master Resume and added a direct return to the selected version on the resume page.
- Added context-only resume optimization and interview preparation pages. Their AI actions remain disabled until the dedicated validated APIs and evidence review flows are implemented.
- Added route rendering tests for every workflow URL.
- Raised the React Router minimum to `6.30.4`; `npm audit` reports zero known vulnerabilities.

Automated verification:

- `npm run lint` - passed with no warnings.
- `npm run typecheck` - passed.
- `npm run test` - passed, 14 test files and 84 tests.
- `npm run build` - passed; expected React PDF/PDF.js chunk-size warnings remain.

Manual verification:

- Confirmed all five navigation links update the URL and render the corresponding independent page.
- Confirmed Smart Import text entry enables analysis without invoking the API during the smoke test.
- Confirmed deterministic JD analysis renders score, requirement matches, and patches without creating a persisted test version.
- Confirmed the resume route regenerates the exact PDF preview and reports `预览已同步 · 3 页`.
- Confirmed the workflow pages fit a 390 x 844 viewport without document-level horizontal overflow.
- Confirmed there are no new browser errors; the existing Tailwind CDN production warning remains.
