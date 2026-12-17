[![Résumé library for Prakhar Shekhar Parthasarthi](docs/library/library.jpg)](https://prax-resume-library.vercel.app/downloads/)

# Prakhar Shekhar Parthasarthi

**Software Engineer** · Delhi, India · Open to relocate anywhere

[Browse all 36 PDFs](https://prax-resume-library.vercel.app/downloads/) &nbsp; / &nbsp; [Portfolio](https://prax-portfolio-one.vercel.app/) &nbsp; / &nbsp; [Release notes](https://github.com/praxstack/Prax-Resume/releases/tag/v1.4.0) &nbsp; / &nbsp; [Complete ZIP](https://github.com/praxstack/Prax-Resume/releases/download/v1.4.0/Prakhar-Complete.zip)

## Engineering

For most referrals, send the two-page PDF. The longer CV adds examples of how I handled flight updates, large payloads and recurring incidents at Amazon.

| Edition | Download | Source |
|---|---|---|
| Software engineering · 2 pages | **[Get PDF](https://github.com/praxstack/Prax-Resume/releases/download/v1.4.0/Prakhar-Tech-2p.pdf)** | [HTML](Prakhar-Tech-2p.html) |
| Extended technical CV · 3 pages | [Get PDF](https://github.com/praxstack/Prax-Resume/releases/download/v1.4.0/Prakhar-Tech-3p.pdf) | [HTML](Prakhar-Tech-3p.html) |

[Both engineering PDFs](https://github.com/praxstack/Prax-Resume/releases/download/v1.4.0/Prakhar-Engineering.zip) · [Browse previews](https://prax-resume-library.vercel.app/downloads/#engineering)

> [!NOTE]
> The two engineering PDFs above have my current Delhi location. Older editions below retain the contact details and project descriptions from their original publication dates.

## Role editions

Seven black-and-white profiles, each in two lengths. [Browse by role](https://prax-resume-library.vercel.app/downloads/#role-editions) · [Download all 14](https://github.com/praxstack/Prax-Resume/releases/download/v1.4.0/Prakhar-Roles.zip)

| Profile | Focus | PDFs |
|---|---|---|
| SDE II | Distributed systems and Java services | [1 page](Prakhar%20%E2%80%94%20SDE%202%20%E2%80%94%201-Pager.pdf) · [2 pages](Prakhar%20%E2%80%94%20SDE%202%20%E2%80%94%202-Pager.pdf) |
| Full-stack engineering | Java, React and AWS | [1 page](Prakhar%20%E2%80%94%20FTE%202%20%E2%80%94%201-Pager.pdf) · [2 pages](Prakhar%20%E2%80%94%20FTE%202%20%E2%80%94%202-Pager.pdf) |
| Forward deployed engineering | Customer-facing systems and delivery | [1 page](Prakhar%20%E2%80%94%20FDE%20%E2%80%94%201-Pager.pdf) · [2 pages](Prakhar%20%E2%80%94%20FDE%20%E2%80%94%202-Pager.pdf) |
| Applied AI engineering | AI features and backend services | [1 page](Prakhar%20%E2%80%94%20SDE%20AI%20%E2%80%94%201-Pager.pdf) · [2 pages](Prakhar%20%E2%80%94%20SDE%20AI%20%E2%80%94%202-Pager.pdf) |
| Generative AI and LLMs | Model integration and AWS Bedrock | [1 page](Prakhar%20%E2%80%94%20GenAI%20LLM%20%E2%80%94%201-Pager.pdf) · [2 pages](Prakhar%20%E2%80%94%20GenAI%20LLM%20%E2%80%94%202-Pager.pdf) |
| Member of Technical Staff | Systems, correctness and AI infrastructure | [1 page](Prakhar%20%E2%80%94%20MTS%20%E2%80%94%201-Pager.pdf) · [2 pages](Prakhar%20%E2%80%94%20MTS%20%E2%80%94%202-Pager.pdf) |
| KaTeX Pro | Classic black-and-white full-stack edition | [1 page](Prakhar%20%E2%80%94%20KaTeX%20Pro%201-Pager.pdf) · [2 pages](Prakhar%20%E2%80%94%20KaTeX%20Pro%202-Pager.pdf) |

## Peepul · Education and technology

| Edition | PDF | HTML |
|---|---|---|
| Digital literacy · original draft | [1 page](https://github.com/praxstack/Prax-Resume/releases/download/v1.4.0/Prakhar-Peepul-1p.pdf) | [Source](Prakhar%20%E2%80%94%20Peepul%20Digital%20Literacy.html) |
| Cross-team referral | [2 pages](https://github.com/praxstack/Prax-Resume/releases/download/v1.4.0/Prakhar-Peepul-2p.pdf) | [Source](Prakhar-Peepul-2p.html) |
| Extended project portfolio | [3 pages](https://github.com/praxstack/Prax-Resume/releases/download/v1.4.0/Prakhar-Peepul-3p.pdf) | [Source](Prakhar-Peepul-3p.html) |

[Project evidence](docs/peepul/projects/) · [Browse previews](https://prax-resume-library.vercel.app/downloads/#peepul) · [Download all three](https://github.com/praxstack/Prax-Resume/releases/download/v1.4.0/Prakhar-Peepul.zip)

## Design archive

[![Fifteen résumé treatments including Riso Zine, Blueprint, Terminal Phosphor and Letterpress](docs/library/designs.jpg)](https://prax-resume-library.vercel.app/downloads/#design-archive)

[Explore 15 designs](https://prax-resume-library.vercel.app/downloads/#design-archive) · [Download the collection](https://github.com/praxstack/Prax-Resume/releases/download/v1.4.0/Prakhar-Designs.zip) · [Source files](resumes-v2/)

## Earlier editions

[Original one-page PDF](Prakhar%20Shekhar%20Parthasarthi%20Resume.pdf) · [Engineering v3 PDF](Prakhar%20Shekhar%20Parthasarthi%20Resume%20-%20v3.pdf) · [Browse both](https://prax-resume-library.vercel.app/downloads/#earlier-editions)

<details>
<summary><strong>Build, test and publish</strong></summary>

The downloads page reads a generated manifest in <code>downloads/catalog.js</code>. Previews come from the actual first page of every PDF. The HTML links open source files on the matching GitHub tag. The public site contains the library and PDFs only.

Install Node.js, Python 3.10+ and Poppler. Use a fresh output directory for each build.

```sh
npm ci
npx playwright install chromium
npm test
python3 scripts/resume-library.py --output .build/v1.4.0
node scripts/check-library.mjs
python3 -m http.server 5173 --directory .build/v1.4.0/site
```

Open [the local gallery](http://localhost:5173/downloads/). Run <code>node scripts/check-library.mjs http://localhost:5173/downloads/</code> to check the primary download against the committed PDF.

The <code>site</code> output is the root of the dedicated <code>gh-pages</code> branch. Deploy that branch as static files to the <code>prax-resume-library</code> Vercel project, without installing dependencies or building from the source branch. The project uses explicit deployments. Check the live URL with <code>node scripts/check-library.mjs https://prax-resume-library.vercel.app/downloads/</code>. Upload files from <code>release</code> as assets of the matching release. Run <code>shasum -a 256 -c SHA256SUMS.txt</code> from a directory containing all release assets to verify them.

For the role pack, edit <code>scripts/build-role-resumes.mjs</code> and the templates. Run <code>npm run build:roles</code>, <code>npm run check:roles</code>, <code>npm run audit:content</code> and <code>npm run audit:ats</code>. The Peepul editions have [separate export instructions](docs/peepul/).

</details>

[Changelog](CHANGELOG.md) · [Geist font license](downloads/fonts/OFL.txt) · Personal résumé materials © Prakhar Shekhar Parthasarthi. All rights reserved.
