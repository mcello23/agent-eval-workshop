# Lab 05 — OpenTelemetry Spans & Braintrust / LangSmith / Langfuse Adapters

## What starts broken

Run `npm run check:05` to see why incomplete trace adapters break experiment debugging across Braintrust, LangSmith, and Langfuse.

In [`evaluator.ts`](./evaluator.ts):
1. `buildObservabilityPayloads()` forgets to link child tool runs (`parent_run_id`) in **LangSmith**, omits `generation-create` token usage & `score-create` events in **Langfuse**, and sends `0` tokens / `$0` cost metrics in **Braintrust**.
2. Without child spans and token attribution, engineers can see *that* a test failed in CI, but cannot inspect *which* tool call or prompt turn caused the regression.

## Your task

Edit [`evaluator.ts`](./evaluator.ts) so `buildObservabilityPayloads(experimentName, trace, scores)` builds valid wire payloads for all three platforms:
1. **Braintrust (`/v1/experiment/insert` event):** populate `input.query`, `output.toolCalls` (array of tool names), `scores`, and `metrics` (`duration_ms`, `tokens = sum(promptTokens + completionTokens)`, `estimated_cost_usd`).
2. **LangSmith (`/runs/batch`):** emit 1 root `'chain'` run (`id = trace.traceId`, `reference_example_id = trace.caseId`) plus 1 child `'tool'` run per `trace.toolCalls` with `parent_run_id = trace.traceId`, and attach one feedback entry per score key.
3. **Langfuse (`/api/public/ingestion` batch):** emit `'trace-create'`, one `'span-create'` per tool call (`traceId`), one `'generation-create'` per `trace.llmSpans` (`usage: { input, output, totalCost }`), and one `'score-create'` per score key.

## Verify

```bash
npm run check:05
```
