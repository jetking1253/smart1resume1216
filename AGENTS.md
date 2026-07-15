# SmartResume Agent Rules

The current local implementation is authoritative. This project was originally downloaded from GitHub, but local changes after that download must be treated as the source of truth.

## Product Flow

The intended product flow is:

1. Paste raw resume or ChatGPT-refined resume text.
2. Parse it into a structured Master Resume.
3. Let the user review and correct the parsed result.
4. Save as Master Resume.
5. Later create JD-specific versions without overwriting Master Resume.

## Permanent Rules

- Never reset, checkout, discard, overwrite, or replace existing local user changes unless the user explicitly asks for that exact action.
- Never discard existing user-facing functionality without documenting why.
- Master Resume must never be overwritten by JD tailoring.
- Never fabricate employers, titles, dates, metrics, skills, degrees, or achievements.
- Future AI-generated changes must be traceable to original evidence.
- TypeScript strict mode.
- Validate persistent data with Zod.
- Do not log raw resumes, emails, phone numbers, or JD text.
- No secrets in source control.
- Before completion, run lint, typecheck, tests, and build where available.

## Current Local Development Commands

- Install dependencies: `npm install`
- Start dev server: `npm run dev`
- Start dev server on loopback explicitly: `npm run dev -- --host 127.0.0.1`
- Build: `npm run build`
- Preview build: `npm run preview`

## Current Gaps To Respect

- `lint`, `typecheck`, and `test` scripts exist.
- `tsconfig.json` currently enables `strict`.
- Persistence keys:
  - Legacy editor data: `smartResumeData`
  - Workspace data: `smartResumeWorkspaceV1`
- Migrations must be additive unless the user explicitly approves destructive cleanup.
- The current parser endpoint is implemented as Vite dev middleware in `vite.config.ts`; do not treat it as a production backend.
- Existing localStorage data under `smartResumeData` must be migrated safely before changing persistence shape.
