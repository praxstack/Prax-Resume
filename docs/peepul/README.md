# Peepul referral materials

| Edition | PDF | Editable HTML |
|---|---|---|
| Two pages for forwarding | [PDF](../../Prakhar-Peepul-2p.pdf) | [HTML](../../Prakhar-Peepul-2p.html) |
| Three pages with lesson example and open-source work | [PDF](../../Prakhar-Peepul-3p.pdf) | [HTML](../../Prakhar-Peepul-3p.html) |

[Project evidence](projects/README.md) · [Master copy](../superpowers/specs/2026-12-17-peepul-referral-design.md) · [Delivery plan](../superpowers/plans/2026-12-17-peepul-referral.md)

## Project memory · 17 December 2026

The one-page Computer Teacher edition remains a historical draft. It omitted too much engineering evidence and narrowed the referral to one vacancy. The current editions are for circulation across Peepul. Retain the selected navy header, single column, 10 pt body, teal accents and Amazon work history. The application context and employer mark serve different purposes. Neither implies an endorsement.

The personal section reflects Prakhar’s own choice to include the life-of-the-party line, singing, trekking, guitar, clapbox, games, reading and automating routine tasks. Show commitment through incident follow-up, independent study and quality checks. Present ideas for schools as proposals. No classroom experience, formal impact evaluation or measured student outcomes are claimed.

Review the public source behind each link. A scheduling correction came from reading RevisionTracker’s implementation. Reviews use successive intervals of one, seven and thirty days. Keep the distinction between original projects, contributions and excerpts. The history of mixed-purpose projects stays outside the evidence collection.

## Rebuild and check

From the repository root run npm ci, npx playwright install chromium and then uv run --with pypdf python scripts/export-peepul.py. The HTML files embed the marks from [Peepul](https://www.peepulindia.org/wp-content/uploads/2025/07/Peepul-Logo_.png) and [Amazon](https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg). Inspect the exported pages with pdfinfo -box, pdffonts and pdftoppm. Compare the files in Downloads with cmp.

Both PDFs use 210 × 297 mm page boxes. The short edition has 21 distinct link targets and the long edition has 25, including email. All 20 unique GitHub URLs across the pair returned HTTP 200 signed out. LinkedIn blocked an automated check. The public sites for AskTheMove, Study with Prax and the portfolio returned HTTP 200.

The repository test suite passed. Running the separate canonical v3 validator directly against either new HTML file flags six differences. Its fixed project list omits Study with Prax and the linear algebra course. It also expects inline SVG markup, the canonical font pair and three engineering metrics specific to v3. These editions use embedded images and the approved referral design. The v3 validator remains unchanged.
