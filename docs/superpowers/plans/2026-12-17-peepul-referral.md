# Peepul referral editions implementation plan

**Goal** — Give a referrer two self-contained A4 résumés with public project evidence.

**Architecture** — Author two standalone HTML documents with embedded brand marks, shared typography and fixed page sections. Export with Chromium and use PDF page boxes to set the physical size.

**Tech stack** — HTML, print CSS, Playwright, Poppler and pypdf.

**Spec** — [Content and design review](../specs/2026-12-17-peepul-referral-design.md)

## Global constraints

Keep the one-page original. Use the navy header, teal accents, 10 pt body and single reading column. Preserve personally confirmed interests. Keep proposal language distinct from employment. Publish only screened work.

## Tasks

- [x] Assemble the public source index in docs/peepul/projects. Check every link without GitHub credentials. Exclude session material and scan extracts with gitleaks.
- [x] Write Prakhar-Peepul-2p.html for forwarding and Prakhar-Peepul-3p.html for the expanded record. Include contact details, employment outcomes, learning projects, education and interests. Link each project in place.
- [x] Export with scripts/export-peepul.py using node scripts/build-pdf.mjs and set all page boxes to 210 by 297 mm. Inspect pdfinfo -box, pdfinfo -url, pdffonts and pdftotext. Render all five pages with pdftoppm and inspect breaks, readability and margins.
- [x] Save both formats in Downloads. Compare bytes with cmp. Retain the portfolio evidence notes in its own repository. Merge each feature branch through a PR and compare local and remote main.
