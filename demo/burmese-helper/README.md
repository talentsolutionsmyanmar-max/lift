# Burmese Job & Skills Helper — static research prototype

This is a browser-local experiment using Wllama 4.1.0 (MIT) and the exact Qwen2.5-0.5B-Instruct Q8_0 model whose SHA-256 and results are in the [benchmark](../../benchmark/burmese-v0.1/README.md). It accepts only fictional sample questions, not personal text, and the model file never uploads. Initial asset and optional explicit model downloads may generate ordinary provider logs; no analytics, cookies, account, GPS, tracking or remote inference is added by this page.

Run locally from repository root, Python 3.12+:

```sh
python3 demo/prepare-runtime.py
python3 -m http.server 8765 --bind 127.0.0.1 --directory demo/burmese-helper
```

Open `http://127.0.0.1:8765/`. Download the exact public GGUF from the displayed publisher link or use the benchmark's verified local weight file; select it locally. File validation checks exact byte size and SHA-256 before model load. Chromium 64-bit with WASM SIMD recommended, sufficient memory for a 676 MB model plus hashing/worker allocations (4 GB RAM is an unmeasured planning minimum; real Android memory and speed unverified). No WebGPU required. Safari/legacy browser fallback is deliberately disabled rather than fetching different runtime code. Burmese questions and raw AI answers require fluent review; the fixed demo is not legal or employment guidance. Errors are visible and fail closed with no cloud fallback.

Pinned Wllama npm 4.1.0 package SHA-512 is in `../prepare-runtime.py`. Only exact asset paths are extracted. `vendor/` is generated, not checked into Git. For deployment, serve only this static directory (including verified vendor assets), HTTPS, set a matching CSP response header on document and worker (same-origin only; blob worker, WASM allowed, no external scripts). Do not deploy the repo root or enable experimental APIs, survey/cron, analytics or data storage. No worker data should be collected. This page is experimental, not an operational service.

**Verification status:** local browser smoke PASS with Chromium 158.0.8127.0 (independently verified `@sparticuz/chromium` 158.0.1) at 320×720: no horizontal overflow, generation initially disabled, verified local file loaded, offline generation 9.8 s, zero observed external requests and zero requests after ready, zero page errors, clear restored disabled state. The actual response echoed the question, then truncated; this is NOT a useful or validated answer. See `../browser-result.json`. Browser was Linux x86_64, not a physical phone. Earlier browser launch and Playwright CDN acquisition failed; alternate package succeeded. Native Burmese review, mobile and assistive technology checks remain UNRUN. No live helper URL is claimed. `../browser-smoke.cjs` can be run with Playwright and `CHROMIUM_EXECUTABLE`/`LIFT_MODEL` paths on a qualified environment. Do not deploy the existing root. Public learner guidance remains held.
