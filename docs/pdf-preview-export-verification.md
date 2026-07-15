# PDF Preview And Export Verification

Use this checklist after any change to resume data selection, template layout, fonts, preview generation, or download behavior.

## Automated baseline

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

The PDF tests cover both template languages plus English, Chinese, mixed-language, long-bullet, and multi-page fixtures. They also assert that preview and export share the same stable snapshot hash and that the selected resume version and locale are recorded in the export snapshot.

## Manual preview-to-export check

1. Start the app with `npm run dev -- --host 127.0.0.1 --port 3000`.
2. Select either `Master Resume` or a JD-tailored version in the header.
3. Select `中文版本` or `English Version` and record the visible section order, page count, and margins.
4. Edit the name and at least one work-experience bullet in the left editor.
5. Confirm the preview status immediately changes to `预览待同步，已暂停导出` and the final-PDF button is disabled.
6. Wait until the status changes to `预览已同步` and the button becomes available.
7. Open `最终 PDF`. Confirm its page count and visible document content match the right-side preview.
8. Download the PDF from that dialog. Do not make another edit while comparing.
9. Open the downloaded file and verify:
   - the edited name and bullet are visible;
   - visible sections and section order match;
   - section icons and underlines match;
   - the displayed embedded font, A4 margins, line height, wrapping, and photo placement match;
   - the page count and each page break match the in-app PDF.js preview.
10. Repeat with both language-version buttons, Chinese/mixed text, and enough experience content to produce two pages.

## Failure interpretation

- A stale warning means the displayed PDF still represents the previous immutable snapshot; export is intentionally disabled.
- A font-loading error is blocking, not a request to silently use a browser or operating-system font.
- The live template has no font, size, spacing, ordering, visibility, or photo-position controls. React PDF uses the embedded OFL-licensed Noto Sans SC asset for deterministic CJK output.
- If page count differs between the app and the downloaded file, capture the selected resume version and language version before changing data again. Snapshot hashes remain available to automated tests and internal diagnostics rather than the visible toolbar.

## Known limitations

- The bundled Noto Sans SC asset is distributed under the SIL Open Font License in `public/fonts/NotoSansSC-OFL.txt`.
- Exceptionally long unbroken URLs and identifiers are hard-split by the fixed wrapper and may not break at the most readable semantic boundary.
- A single timeline entry can continue on another page, but a heading near a page boundary may still leave more whitespace than a manual desktop-publishing layout.
- Photo coordinates and reserved text space are fixed inside the A4 content rectangle.
