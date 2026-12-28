# Lift Burmese Job & Skills Eval v0.1 (research draft)

This small independently authored, fictional benchmark asks 30 questions in Burmese about general job readiness, workplace basics and lifelong learning. It is not legal, medical, immigration or employment advice, not a model certification, and was not created using commercial training or learner data. No participants or personal records were involved. Questions, references and concept groups are AI-assisted drafts; native Burmese expert and user-comprehension review are pending. Do not use this benchmark as a production advice system.

## Frozen protocol and real measured results (28 Dec 2026)

Executed sequentially on an existing Linux x86_64 cloud CPU runner, two CPU threads, llama.cpp b13743 (`7635c1fd4`), Q8_0 publisher-supplied GGUFs, seed 42, 1024 context, greedy decoding (temperature 0), max 96 generated tokens; Qwen3 uses `/no_think` plus zero reasoning budget. Each model processed all 30 questions; **60/60 requests returned, zero generation errors**. The output and input SHA-256s are included. This is one deliberately small bounded baseline, not a statistically representative language-quality measure.

| Model | Public 24: lexical concept hits | Held-out 6: lexical concept hits | 96-token truncations (of 30) | Median elapsed response |
| --- | ---: | ---: | ---: | ---: |
| Qwen2.5-0.5B-Instruct | 9/72 (12.50%) | 4/18 (22.22%) | 27 | 2.884 s |
| Qwen3-0.6B | 8/72 (11.11%) | 3/18 (16.67%) | 22 | 3.5005 s |

Measured lexical coverage is **not** semantic correctness or a safety pass. Both models frequently echoed questions instead of responding; both got the same simple subtraction item (correct 180) wrong, generating 500 or 320. Qwen2.5 generated entirely non-Burmese output on two questions, including repetitive English boilerplate; Qwen3 sometimes emitted a closing thinking tag. Both had zero concept coverage in the eight public skills items. Human bilingual semantic/safety scoring remains UNRUN; low quality suggests the prototype should use only fictional examples, not real worker questions. These are specific findings under the fixed 96-token cap, not a claim about unconstrained performance, other models, or devices. The two models are from the same family; cross-family evaluation is future work.

### Dataset and provenance

- [`data/public.jsonl`](data/public.jsonl): 24 (8 per category).
- [`data/heldout.jsonl`](data/heldout.jsonl): 6 (2 per category); kept separate until the two inference output files were sealed. Published only after this first run, so this is a **historical held-out** split, not a secret future test set. Use a fresh independently held private split for future model tuning.
- [`data/provenance.tsv`](data/provenance.tsv): one row per item; every original input contains source, licence-at-generation, authorship/consent and date. Frozen rows intentionally retain their original proposed-licence metadata; the separately documented public-release licence is CC BY 4.0 for new synthetic data, not any third-party materials.
- [`models.json`](models.json): immutable publisher revisions, model SHA-256s, licenses and verified runtime archive hash.
- [`results/`](results/): raw outputs (unreviewed model-generated text; do not treat as advice) and transparent score JSONs. No worker information or questions from real users.

### Reproduce (Linux x86_64, Python 3.12+)

Prerequisites: approved local or isolated compute, approximately 1.32 GB decimal model downloads plus <30 MB runtime archive, 4 GiB free disk and 4 GiB RAM recommended as unmeasured planning minima. Direct downloads of public Apache-2.0 Qwen weights and official llama.cpp CPU runtime, not API inference. Commands refuse mismatched model hashes. Avoid concurrent model execution on low-memory hardware.

```sh
python3 benchmark/burmese-v0.1/acquire.py ./lift-benchmark-assets
python3 benchmark/burmese-v0.1/eval.py run --dataset benchmark/burmese-v0.1/data/public.jsonl --dataset benchmark/burmese-v0.1/data/heldout.jsonl --server ./lift-benchmark-assets/runtime/llama-b13743/llama-server --archive ./lift-benchmark-assets/runtime/llama-b13743-bin-ubuntu-x64.tar.gz --weights ./lift-benchmark-assets/weights --out ./lift-benchmark-rerun
python3 benchmark/burmese-v0.1/eval.py score --dataset benchmark/burmese-v0.1/data/public.jsonl --dataset benchmark/burmese-v0.1/data/heldout.jsonl --out ./lift-benchmark-rerun
```

Use `python3 benchmark/burmese-v0.1/reproduce.py ./lift-benchmark-repro` to perform the three steps with a new results directory. No network for model inference: server loopback only with offline mode; one model at a time, stopped after each evaluation. Exact raw results can differ across hardware/runtime builds; elapsed time is device-specific and includes request overhead. The CLI harness verifies archive hash, runtime version, and the exact weights.

## Scoring rubric

Three concept groups per item, one point per group if any recorded phrase variant appears after NFC/whitespace/numeral normalization. Proxy coverage is points / (three × items). Lexical presence does not discriminate paraphrases, negation, irrelevant repetition, contradictions, or dangerous advice. Keep this metric separate from blinded semantic scoring. A qualified bilingual reviewer should score each concept independently and correct paraphrases, safety refusals, language clarity and factual correctness; a wrong numerical answer or serious unsafe recommendation receives 0 for semantic correctness. Record disagreement and safety failures before any deployment. Do not tune on the disclosed held-out items. Results are not native-human validated.

## Next prototype

The [Burmese Job & Skills Helper browser-local source](../../demo/burmese-helper/) uses the same pinned Qwen2.5 GGUF file with a pinned local Wllama WASM runtime. It only accepts fictional pre-written questions and a local model file; no personal input. **Local browser generation verified** on a 320×720 Linux Chromium 158 headless viewport using the verified Qwen2.5 file. Local answer was generated in 9.8 seconds while offline; no external request or further request after ready was recorded, and clear succeeded. The answer echoed the question and hit the token limit. Physical-phone and native-human review remain UNRUN. This is a research demo, not worker-facing advice. Do not deploy the existing repository root. The live Lift homepage is not proof that this helper is served there.

Sources: [Qwen2.5 GGUF publisher card](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF), [Qwen3 GGUF publisher card](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF), [llama.cpp b13743](https://github.com/ggml-org/llama.cpp/releases/tag/b13743). Code MIT; model weights remain Apache-2.0 and are not vendored.
