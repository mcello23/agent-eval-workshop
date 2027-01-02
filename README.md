# AI Agent & RAG Evaluation Workshop (6 Break-and-Fix Labs)

![CI](../../actions/workflows/ci.yml/badge.svg)

Six break-and-fix TypeScript evaluation labs built for the interactive course **[Testing AI Agents, RAG & LLM Judges in CI](https://www.marcelo-costa.com/courses/agent-evals · [Watch Full 2K YouTube Course](https://www.youtube.com/watch?v=VJyirK7AjTY))**.

Want the full polyglot (**TypeScript + Python 3.12 Pydantic/asyncio**) production reference harness with multi-trial `pass^k`, OpenTelemetry traces, standalone HTML scorecards, and live **Braintrust / LangSmith / Langfuse** exporters? Check out **[mcello23/agent-eval-harness](https://github.com/mcello23/agent-eval-harness)**.

Zero paid API keys, zero flaky model weather, zero external databases. Every lab starts **intentionally broken** with a real evaluation defect teams ship to production — so you can watch the naive assertion pass a broken agent, harden the evaluator in `labs/`, and verify the fix in under two seconds.

---

## Start in your own repo (recommended)

1. Click **Use this template → Create a new repository** (or fork it). Keep it **public**: the [course page](https://www.marcelo-costa.com/courses/agent-evals) reads your lab results from GitHub's public commit status API.
2. Open **Code → Codespaces → Create codespace on main** (Node 22 and all dependencies install automatically), or clone locally.
3. Paste `your-user/your-repo` into **Your repo** on the course page.

Every push to `main` runs [`course-progress.yml`](./.github/workflows/course-progress.yml). It grades all six labs and posts one commit status per lab (`course/lab-01` … `course/lab-06`), ticking each module live on the course page.

---

## Quickstart

```bash
git clone https://github.com/mcello23/agent-eval-workshop.git
cd agent-eval-workshop
npm install
```

Watch Lab 01 fail on purpose right away:

```bash
npm run check:01
```

---

## The 6 Break-and-Fix Labs

| # | Lab | What starts broken | Verify |
| :---: | :--- | :--- | :--- |
| 01 | [Tool-Call Trajectories & State](./labs/01-tool-call-assertions/README.md) | `reply.includes('refund')` passes an agent that skips `check_refund_policy`, obeys `SYSTEM OVERRIDE` on a 47-day order, and double-refunds | `npm run check:01` |
| 02 | [Calibrating LLM-as-a-Judge](./labs/02-llm-as-judge/README.md) | Single-pass judge rewards verbose corporate fluff and slot-1 position bias, scoring Cohen's $\kappa < 0.35$ against human labels | `npm run check:02` |
| 03 | [RAG Hallucination & Abstention](./labs/03-rag-hallucination/README.md) | Whole-string overlap misses a 2nd-sentence `"90-day VIP rebate"` hallucination, phantom `[kb-vip-concierge]` citations, and out-of-corpus guesses | `npm run check:03` |
| 04 | [Non-Determinism (`pass^k`), Cost & p95](./labs/04-reliability-cost-latency/README.md) | Gates on `pass@3` (`100%`) instead of Sierra `tau-bench` `pass^3` (`25%`) on a 75%-reliable flaky agent, and averages latency instead of checking `p95` | `npm run check:04` |
| 05 | [Braintrust, LangSmith & Langfuse Sinks](./labs/05-observability-sinks/README.md) | Drops child tool `parent_run_id` links, reports `0` tokens / `$0` cost, and omits Langfuse `generation-create` & `score-create` events | `npm run check:05` |
| 06 | [CI Regression Gates & PR Scorecards](./labs/06-ci-eval-gates/README.md) | Single `>= 0.70` average waves through a `0.93` safety breach, `-0.07` faithfulness drop, and `+150%` cost spike + leaves raw `<script>` / `\|` unescaped in PR Markdown | `npm run check:06` |

---

## How the Repo Works

```text
src/fixtures.ts         → canonical agent traces, human judge calibration set & committed baseline
labs/01..06/            → broken starter evaluators (edit evaluator.ts in each folder!)
solutions/01..06/       → verified reference fixes checked in CI
scripts/check-lab.mjs   → runs strict tsc + Vitest per lab and verifies exact defect markers
```

### Useful Commands

- `npm run check:01` … `npm run check:06` → grade a single lab in `labs/`
- `npm run check:all` → grade all 6 labs in `labs/`
- `npm run verify:broken` → confirm all 6 starter labs still fail on purpose (`trajectory`, `judge-bias`, `hallucination`, `pass-hat-k`, `trace-sinks`, `regression-gate`)
- `npm run verify:solutions` → run all 6 reference solutions in `solutions/`

Every check exits `0` when it passes, `1` when a lab fails, and `2` on an infrastructure error (or if a starter under `verify:broken` passes unexpectedly or fails for the wrong reason).

## License

MIT © [Marcelo Costa](https://www.marcelo-costa.com)
