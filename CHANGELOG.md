# Changelog

## 1.4.1 — 2026-12-25

- The public library now serves the 34 older PDFs rebuilt with Delhi as the location. It was still serving the copies from before the change.
- Collection ZIPs are served by the library itself, so they always match the PDFs on the page.
- The v1.4.0 release files were replaced on 2026-12-26 with the Delhi versions, so every copy of the 36 PDFs now shows the same location.

## 1.4.0 — 2026-12-17

### Engineering

- Added two- and three-page A4 résumés with Delhi as the current location, worldwide relocation availability and direct links to engineering projects.

### Education and technology

- Included the three Peepul editions and a public collection of project examples.

### Downloads and archives

- Published a [searchable download page](https://prax-resume-library.vercel.app/downloads/) with real previews, page filters and links to PDF and HTML files.
- Grouped 36 PDFs into engineering, roles, Peepul, design archive and earlier editions. The 34 older documents kept their previous location at first; see 1.4.1 for the update.
- Added five downloadable PDF assets, five ZIP collections and SHA-256 checksums. [Release notes](docs/library/v1.4.0.md)

## 1.3.0 — 2026-10-05

### GenAI / LLM targeting

- New KaTeX variants: **`Prakhar — GenAI LLM — 1-Pager`** and **`2-Pager`** (generative AI, LLMs, Bedrock, Fabric, Voxtral, npm tool).
- **`npm run audit:ats`** — `resume-parser-ats` strict PDF analyze + content audit (default: GenAI LLM pair).

## 1.2.0 — 2026-10-02

### KaTeX Pro role pack

- Twelve KaTeX B&amp;W A4 résumés (KaTeX Pro + FTE 2, SDE 2, FDE, SDE AI, MTS — 1- and 2-pager), HTML + PDF.
- Single generator: `scripts/build-role-resumes.mjs` with CSS templates in `templates/`.
- CI via `npm test`: content audit, print layout audit, generator HTML snapshot (`check:roles`).

### Fixes

- Skip PDF export when print layout check fails (avoids stale/wrong PDF on clip).
- `--check-html` reports missing artifacts instead of throwing.
- Ignore local `Prakhar Shekhar Parthasarthi Resume Apr 2026.pdf` export in git.

## 1.1.0

- Canonical v3 resume, resumes-v2 themes, PDF tooling.
