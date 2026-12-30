# Lift

Lift is a non-commercial open-source project for Myanmar migrant workers in Thailand and their families.

It is a mobile-first daily-life and community prototype. The work is designed around dignity, understandable next steps and family opportunity. There is no platform revenue. Lift does not locate or track workers. See [Do no harm](DO_NO_HARM.md).

## Burmese open-intelligence research (draft v0.1)

A separate non-commercial synthetic benchmark and browser-local helper for Burmese job readiness and skills learning. See the [benchmark, measured results and reproduction instructions](benchmark/burmese-v0.1/README.md), [per-item provenance](benchmark/burmese-v0.1/data/provenance.tsv), and [static browser-local helper source](demo/burmese-helper/README.md). This experimental research is not employment, legal or health advice; native-language review and browser/deployment qualification are required before public learner use. No learner data or commercial product content is used.

## Healthcare

Everyday healthcare for migrants and families is a first-class product area — not a footnote.

Lift is being shaped so people can find a clear next step for health and support: what to ask, what to prepare, and where reviewed information may help. This is not a clinic, diagnosis tool or emergency service. Health information needs a qualified reviewer before it is published as guidance.

In this snapshot, health already appears as a community topic (“Health and support”). A dedicated Healthcare area is part of the product direction and is not a separate implemented UI here.

## What the prototype covers

- **Healthcare** — everyday health and support as a core topic
- Everyday life questions
- Family and learning
- Documents and dates
- Work and earnings
- Community questions and sharing
- Optional on-device spending calculations
- Official sources and recent official notices from government, embassy and United Nations websites, plus NGO pages labeled NGO, covering Myanmar workers in Thailand, Malaysia, Singapore, Japan, South Korea, Gulf countries and Myanmar itself

No account or identity documents are required. Plans and optional spending calculations run on the person’s device.

## Current status

This repository is a research and design-review snapshot, not a live public service.

- Isolated team test: https://lift-team-test.vercel.app/
- The team test simulates community sends in memory. Real submissions are closed.
- Backend code here is experimental and is not deployed as part of the team test.
- Do not connect a database, enable intake or deploy the repository root for a design review.

## Review status

Public source snapshot prepared 15 October 2026 for independent frontend/UI/UX review. This clean repository excludes private working history, local credentials, participant data, QA screenshots and internal operating notes.

## How Lift uses Exa

Lift uses [Exa](https://exa.ai) to find pages from government, embassy and United Nations websites, and from recognised NGOs, for its guides and recent notices. Topics are tagged by destination: Thailand, Malaysia, Singapore, Japan, South Korea, Gulf countries (UAE, Saudi Arabia, Qatar, Kuwait, Oman, Bahrain) and Myanmar. NGO pages are labeled NGO in the list, not as official sources.

A scheduled job runs a fixed set of searches every two hours and saves the resulting links as static files. Visiting Lift does not send anything to Exa, and Lift does not send Exa anything you enter.

These links are collected automatically. Publication dates come from the search results and may be missing or inaccurate. Some linked pages are in Thai, Myanmar or another language. Check the original page for the latest information. Lift does not speak for these publishers and does not replace advice from the responsible office or a qualified adviser.

The refresh job uses the GitHub Actions secret `EXA_API_KEY`. If that secret is not set, the workflow skips the Exa calls and leaves the committed files unchanged. Spend is recorded in `data/exa/exa-spend.json`. A run stops if Exa `costDollars` would take the UTC day over $18 or the committed total over $2,450, keeps the previous source files, and logs both totals. Searches are ordered so Thailand, then Malaysia, then Myanmar, then Singapore, Japan, Korea and the Gulf, are filled first when the budget binds.

## Run locally

Serve `dist/` with:

```bash
python3 -m http.server 4173 --directory dist
```

For the exact isolated team-test experience, serve `artifacts/workflow-followup-team-test-release/` instead. Use invented examples only.

Run regression checks with `npm test`. Install dependencies with `npm ci` if needed for experimental backend unit tests. No credentials are needed for static UI review.

## Run without Vercel or other hosted services

The planner, family tools, dates, spending calculator, community composer and team-test pages are static files. They do not need Vercel, a database, Blob storage, an AI gateway or API keys. Any static file server works. The `python3` command above is enough.

`npm test` uses Node’s built-in test runner. It installs `@vercel/blob` from npm only so the experimental API unit tests can import and mock that library. The tests do not call Vercel.

The files in `api/` are experimental Vercel Functions. They use Vercel Blob, Vercel OIDC, the Vercel AI Gateway and a Vercel cron. Those routes are not required to run or review the frontend. Rewriting them for another host is not a small change. Do not enable them for a design review.

Team-test snapshots in `artifacts/` can be served the same way as `dist/`. Their `vercel.json` is only for optional hosting.

Outbound links (for example LearnBig or Google Translate) are optional. Lift does not need them to open.

## Frontend entry points

- `dist/index.html`: app shell and script order
- `dist/styles.css`, `dist/mobile.css`, `dist/myanmar.css`: layout and Myanmar typography
- `dist/workflow.js`, `dist/workflow-ui.js`: navigation
- `dist/companion-ui.js`: home/task structure
- `dist/community-ui.js`, `dist/community-choices.js`: choice-based composer (includes Health and support)
- `dist/cashflow-ui.js`, `dist/cashflow-transfer-ui.js`: result presentation and explicit cash carryover
- `dist/learning.css`: learning and cash-flow components
- `docs/`: selected build/test inputs and draft designs. Copy-review provenance denotes AI wording review, not participant validation.

## Current design assignment

Research and proposals only: explain each activity’s benefit before starting, why questions matter, what result people receive, and one useful next action. Reduce crowding and confusing steps. Propose coherent mobile results/dashboard patterns and reusable light/dark design tokens. Preserve green identity, red dot on the i, and dim doorway/sunrise/plant motifs. All new Myanmar copy requires review and user comprehension testing.

No implementation of the proposed redesign is approved yet. Do not infer a job, renewed document, school place, improved finances or a health outcome from a checkbox.

## Project documents

- [Code of conduct](CODE_OF_CONDUCT.md)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)
- [Privacy](PRIVACY.md)
- [Do no harm](DO_NO_HARM.md)
- [Governance](GOVERNANCE.md)

## Licence

This project is released under the MIT Licence. See [LICENSE](LICENSE).

The bundled Padauk font is licensed separately under the SIL Open Font License. See `dist/fonts/OFL.txt`.
