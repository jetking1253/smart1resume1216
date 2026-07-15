# SmartResume Fixed Template Review

Review date: 2026-07-14<br>
Font-distribution update: 2026-07-15<br>
Reviewed implementation: current local working tree, template `smartresume-fixed-a4-v2`<br>
Scope: Chinese and English fixed A4 variants, live PDF preview, final PDF download, ATS behavior, and deterministic rendering

## Executive verdict

The current implementation has a sound preview/export architecture: one immutable view model is rendered by one `ResumePDF` component, PDF.js previews the generated blob, and download/print reuse that exact blob. The live product no longer exposes font, size, spacing, section-order, visibility, or photo-position controls. Preview-to-export consistency therefore passes at the data, component, font, page-size, and file levels.

The templates are not release-ready yet. There are three remaining blocking issues:

1. `English Version` localizes structural labels only; Chinese resume content remains Chinese.
2. Multi-page pagination can orphan a section heading, start a page with contextless continuation text, or create an almost-empty trailing page.
3. The rendered template contains icons, a decorative blue bar, and optional photo output, so it does not meet the stated ATS requirement of no icons or unnecessary graphics.

The former font-licensing blocker is resolved: the public bundle now uses Noto Sans SC under the SIL Open Font License, and the local Arial Unicode file is excluded from source control.

The current result should be described as **one shared fixed template with two label locales**, not two complete Chinese/English resume versions.

## Evidence reviewed

- Fixed product layout: `constants.ts:79-123`
- Live snapshot selection and stale-preview export guard: `App.tsx:65-101`, `App.tsx:217-295`
- Shared immutable view model and content hash: `components/resumeViewModel.ts:351-423`
- Locale copy behavior: `components/resumeViewModel.ts:154-230`, `components/resumeViewModel.ts:243-345`
- Shared A4 document, margins, line heights, wrapping, icons, and photo: `components/ResumePDF.tsx:18-194`, `components/ResumePDF.tsx:197-250`, `components/ResumePDF.tsx:254-427`
- Exact blob preview: `components/ExactPDFPreviewPane.tsx:32-126`
- Exact blob download/print: `components/DownloadMenu.tsx:17-42`, `components/PDFPrintPreviewModal.tsx:12-99`
- Font registration and validation: `components/resumePdfFonts.ts:9-80`, `components/resumePdfFontConfig.ts:1-42`
- Existing PDF tests: `components/downloadPdf.test.ts:25-130`, `components/resumeViewModel.test.ts:46-140`

Visual review used PDFs generated directly from the current `ResumePDF` component and rendered to PNG with Poppler. Text extraction used `pdfplumber`; A4 geometry and metadata used `pdfinfo`.

## P0 Must Fix

### P0-1: English Version is not an English resume

`English Version` changes contact labels, section headings, `Present`, skill-group labels, and separators. It intentionally does not translate or select an English candidate-content snapshot. A Chinese Master Resume therefore produces headings such as `Professional Summary` and `Experience` followed by Chinese name, location, summary, employers, roles, and achievements.

Impact:

- The product label promises a version that the output does not provide.
- An English-speaking recruiter cannot understand the candidate in 10 seconds.
- File naming marks the PDF as English even when most content is Chinese.

Required acceptance condition:

- A selected English version must point to explicit English resume content, or the control must be renamed to state that only template labels change.
- Do not silently machine-translate evidence. English content must remain traceable to confirmed source content.

### P0-2: Multi-page pagination loses visual context

Observed in current-component fixtures:

- A two-page English fixture placed the `Education` heading alone at the bottom of page 1 and its school/degree on page 2.
- A long mixed-language fixture moved only the final skill group to page 2, producing an almost-empty second page.
- The current Chinese demo starts page 3 with two continuation lines from the previous project, without repeating the project name or section context.
- A long single description crosses the page boundary, and page 2 begins mid-sentence without company, role, or bullet context.

The current `wrap={false}` and `minPresenceAhead` use protects only selected sub-blocks. It does not keep each section heading with the first meaningful content block or provide continuation context for a split entry.

Required acceptance condition:

- Never leave a section heading without at least the first entry or two body lines on the same page.
- Avoid a trailing page containing only one small skill group when the preceding page has usable space.
- When an experience/project entry must split, repeat a compact entry context or preserve clear bullet boundaries.
- Add rendered-page regression checks, not only non-empty-PDF checks.

### P0-3: The fixed template is not ATS-strict

The PDF is single-column and contains real text headings, but the template renders vector icons beside every section, a decorative blue bar on every page, and an optional photo image. Those elements conflict with the stated ATS acceptance criteria: no icons and no unnecessary graphics.

Required acceptance condition:

- Remove section icons from the ATS templates.
- Remove the decorative top bar.
- Do not render a photo in the ATS variants.
- Keep headings as plain text with spacing and a simple rule only if needed.

### Resolved: Embedded font licensing

The active PDF path now bundles the Chinese Simplified Noto Sans SC regular WOFF asset and its SIL Open Font License. The previous local `ArialUnicode.ttf` remains ignored and is not part of the public repository.

Completed acceptance conditions:

- The distributable font and license are stored together under `public/fonts`.
- Preview and export register the same deterministic asset and still fail loudly on font-loading errors.
- The asset identity is included in the stable PDF snapshot metadata.

## P1 Should Fix

### P1-1: Bullet semantics are flattened

`paragraphLines()` strips leading Markdown bullet markers, and the PDF renders each remaining line as plain body text. The current demo consequently shows long stacks of unmarked sentences under labels such as `主要职责` and `项目成果`.

Impact:

- Recruiter scanning is slower.
- Achievements and responsibilities are visually indistinguishable.
- A long item can cross pages without a visible continuation cue.

Recommendation: preserve structured bullets in the view model and render a plain ATS-safe text bullet with controlled hanging indentation.

### P1-2: Typography has only one regular font face

Chinese, English, headings, names, and body text all use the same registered regular Noto Sans SC face. Hierarchy currently depends on size and blue color; there is no registered semibold/bold face. English typography looks generic, and grayscale output weakens the distinction between company, role, and body text.

Recommendation: use a licensed family with matching regular and semibold faces and explicit weight registration for both language variants.

### P1-3: Information density is inconsistent

- Compact one-page fixtures leave a large unused lower half.
- The current demo expands to three pages because every responsibility/result is a separate plain paragraph.
- Sparse and dense resumes use exactly the same spacing without deterministic content-fit guidance.

Recommendation: keep formatting fixed, but add deterministic content guidance and page-count warnings. Prefer concise bullets and explicit limits over restoring user-adjustable layout controls.

### P1-4: Visual regression coverage is insufficient

Current PDF tests verify valid headers, non-empty byte size, stable snapshot hashes, locale metadata, and a multi-page count. They do not detect:

- orphan headings;
- nearly empty trailing pages;
- clipping or overlap;
- mixed-language glyph loss;
- ATS text order;
- preview/download page-image equality.

Recommendation: render fixture PDFs to page images in tests or CI, assert text bounds stay inside margins, inspect extracted heading order, and maintain approved snapshots for Chinese one-page, English one-page, mixed, long-company, long-bullet, and two-page cases.

### P1-5: Legacy adjustable preview code remains in the repository

The live app uses `ExactPDFPreviewPane`, so the user cannot adjust formatting. However, the unused `PDFPreviewPane.tsx`, its tests, and Word-export modules still contain font, spacing, ordering, visibility, and photo-position behavior. This is not a live UI failure, but it is a regression risk and makes the fixed-template contract less obvious.

Recommendation: after confirming no remaining call sites, remove or clearly quarantine the legacy path in a separate cleanup task.

## P2 Optional Improvement

### P2-1: Multi-page orientation aids

Consider a small plain-text page number or candidate name on continuation pages. Do not use decorative headers. This is optional after pagination context is fixed.

### P2-2: Locale-aware date typography

Dates currently use an ASCII ` - ` separator. A deterministic locale formatter could improve Chinese and English presentation while keeping ATS-readable digits.

### P2-3: Tagged PDF/accessibility metadata

Generated PDFs are text-extractable but report `Tagged: no`. ATS extraction passed in the reviewed fixtures, so this is not a current blocker, but tagged reading order would improve accessibility and downstream document tooling.

### P2-4: Byte-for-byte reproducibility

The view model and content hash are deterministic, and preview/download reuse the same artifact. PDF metadata still includes a generation timestamp, so two independent generations are not expected to be byte-identical. This does not affect current preview/download equality, but it matters if future CI compares file hashes.

## Detailed review

### Visual quality

| Check | Result | Notes |
| --- | --- | --- |
| Professional hierarchy | Partial | Name, target role, section headings, company, role, and dates are ordered clearly. Missing true font weights and bullet semantics reduce polish. |
| Ten-second recruiter scan | Pass for compact one-page; fail for current demo | The one-page examples are easy to scan. The three-page demo is dense and presents achievements as plain paragraphs. |
| Information density | Partial | Fixed spacing is consistent, but sparse pages are under-filled and dense/multi-page cases are poorly balanced. |
| Long company name | Pass | The mixed Chinese/English long company wrapped to multiple lines without colliding with the date column. |
| Long bullet | Partial | Text wraps without clipping, but cross-page continuation loses entry context. |

### PDF rendering fixture matrix

| Fixture | Pages | Glyphs and wrapping | Pagination | Result |
| --- | ---: | --- | --- | --- |
| Chinese compact | 1 | Chinese, Latin, digits, and percentages rendered cleanly | No overflow | Pass |
| English compact | 1 | English, email, phone, dates, and percentages rendered cleanly | No overflow | Pass |
| Mixed language + long company | 2 | Chinese/English mix and `32.5%`/`99.95%` rendered; long company did not overlap date | Final skill group alone on page 2 | Fail |
| Current demo, Chinese labels | 3 | No garbled CJK glyphs; numbers and percentages extracted | Page 3 starts with contextless continuation | Fail |
| Current demo, English labels | 3 | Font rendering succeeds | Candidate content remains Chinese | Fail |
| Long single description | 2 | No clipping at A4 bounds | Page 2 begins mid-entry without repeated context | Fail |
| Controlled two-page English | 2 | Text remains inside 42 pt side margins | `Education` heading orphaned on page 1 | Fail |

All generated fixtures were standard A4 (`595.28 x 841.89 pt`) and non-empty. Text bounds stayed inside the page content area in the reviewed files.

### ATS compatibility

| Requirement | Result | Notes |
| --- | --- | --- |
| Text extraction | Pass | Names, contacts, headings, employers, dates, numbers, and percentages were extractable in reading order. |
| Single-column reading order | Pass | The current PDF uses a simple single-column flow with a right-aligned date column. |
| No tables | Pass | The active React PDF template does not use table markup. |
| Clear text headings | Pass | Section headings are real text, not text baked into images. |
| No icons | Fail | Every non-personal section heading includes a vector icon. |
| No unnecessary graphics | Fail | Decorative top bar and optional photo are present in the template path. |
| Semantic/tagged PDF | Advisory | PDF is untagged, although extraction worked in tested fixtures. |

Conclusion: the current output is text-extractable but must not be marketed as an ATS-strict template until P0-3 is resolved.

### Product consistency

| Check | Result | Evidence |
| --- | --- | --- |
| One shared PDF document | Pass | `ResumePDF` is instantiated by `createResumePdfArtifact()` for the artifact used everywhere. |
| Same view model for preview/export | Pass | `createResumePdfSnapshot()` builds one frozen view model and stable content hash. |
| Exact preview/download file | Pass | PDF.js previews `artifact.blob`; modal download and print reuse the same artifact. |
| Stale-preview protection | Pass | Export stays disabled until the rendered artifact hash matches the current snapshot hash. |
| Immutable selected version snapshot | Pass | Snapshot/view model are deep-frozen and carry resume version, locale, and template version. |
| Fixed live formatting | Pass | Live UI exposes only Chinese/English locale selection; layout values come from `FIXED_RESUME_LAYOUT`. |
| Deterministic layout | Pass with caveat | Same data/settings produce the same content hash and layout. Independent PDF bytes may differ because of generated metadata. |

## Recommended implementation order

1. Fix pagination invariants and add visual fixture regression checks.
2. Define a real Chinese-content/English-content version contract; do not translate evidence implicitly.
3. Produce ATS-strict fixed variants without icons, decorative bar, or photo.
4. Replace/document the embedded font license and register regular plus semibold faces.
5. Preserve bullet structure and improve deterministic content-density guidance.
6. Remove or quarantine the legacy adjustable DOM/Word preview path.

Do not redesign the template before P0 pagination and font/legal constraints are resolved; otherwise visual changes will be built on an unstable rendering baseline.
