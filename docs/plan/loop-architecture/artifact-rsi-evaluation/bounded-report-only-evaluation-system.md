# Artifact RSI Evaluation — Bounded Report-Only Evaluation System

## Selection

This is the selected executable phase contract for the request received on
2026-08-24. Six-mode resolution selects one bounded `loop`: the work must
research, specify, implement, evaluate, and validate a reusable RSI
effectiveness system, but it performs no artifact evolution or runtime effect.

The checkout already contains material loop-architecture changes. This phase
uses one serialized writer and a disjoint new source write set. Existing RSI,
optimization, observability, routing, registry, catalog, checker, and knowledge
files remain unchanged.

## Problem And Outcome

The current architecture already defines:

- `create`, `improve`, `split`, `merge`, `retire`, `remove`, and `retain`
  operation invariants;
- component-class RSI profiles and candidate signals;
- portfolio, semantic graph, holdout replay, migration, rollback, owner, and
  effect-review boundaries;
- general engineering optimization and operational observation records.

The missing common layer is an exact answer to: **which requirement or quality
improved, for which population and window, relative to which baseline, with
which guardrails, uncertainty, cost, maintenance effect, accepted outcome, and
claim ceiling?**

This phase provides a reusable report-only contract that:

1. gives every existing component RSI metric a stable meaning;
2. separates design, development, operation, optimization, and maintenance
   evaluation;
3. distinguishes primary outcome, guardrail, diagnostic, efficiency, and
   sustainability roles;
4. binds numerator, denominator, population, unit, window, direction,
   baseline, treatment, evidence level, uncertainty, and anti-gaming
   countermetrics;
5. derives non-compensatory improvement disposition without an aggregate RSI
   score;
6. limits causal claims to the measurement design and accepted-outcome join;
7. keeps user/team preference outside protected RSI eligibility; and
8. performs no source mutation, promotion, retirement, removal, migration,
   acceptance, or authority effect.

## Exact Source Scope

New tracked source paths are limited to:

- `artifacts/loop-architecture/core/artifact-rsi-evaluation-governance.md`;
- `artifacts/loop-architecture/package/artifact-rsi-evaluation-contract/**`;
- this phase document.

No existing source, catalog, registry, checker, or governance file may be
rewritten. After package validation, the existing report-only
artifact-improvement collector chain may regenerate only these current derived
outputs under its `examples/` directory:

- portfolio snapshot;
- operation shadow report;
- historical candidate corpus;
- semantic consumer graph;
- historical replay; and
- evolution candidate.

That reconciliation restores current-tree fitness only and cannot select or
execute an RSI operation.

## Evidence Selection Rubric

Collect a source only when it supplies one of the following missing constructs.
Prefer primary standards, original research, and official operational guidance.

| Evidence demand                   | Required construct                                                     | Selected source family         |
| --------------------------------- | ---------------------------------------------------------------------- | ------------------------------ |
| quality evaluation                | evaluation target, requirements, measures, process, result limits      | ISO/IEC 25040 and 25023        |
| architecture design               | scenario, sensitivity, risk, quality tradeoff                          | SEI ATAM/QAW                   |
| development flow                  | throughput and instability outcomes with application context           | DORA software delivery metrics |
| multidimensional engineering work | performance must not collapse to individual activity or one dimension  | SPACE original research        |
| runtime reliability               | SLI, SLO, error budget, action policy                                  | Google SRE                     |
| maintenance                       | lifecycle maintenance and disposal activities                          | ISO/IEC/IEEE 14764             |
| uncertainty                       | measurement model, uncertainty, correlation, interval reporting        | NIST measurement guidance      |
| AI/agent risk                     | context-bound metrics, uncertainty, independent review, field feedback | NIST AI RMF                    |

External sources supply constructs, not repository thresholds, owners,
populations, or accepted outcomes. Local thresholds remain objective- and
owner-bound.

## Deliverables

- common RSI evaluation governance and source-backed evidence page;
- closed evaluation catalog with metric semantics for every current artifact
  RSI component metric;
- `artifact-rsi-evaluation/v1` JSON Schema;
- one current architecture evaluation that preserves unavailable runtime and
  historical evidence;
- deterministic read-only checker and positive/negative regression tests; and
- package documentation covering design, development, operation,
  optimization, maintenance, RSI recursion, and promotion boundaries.

## Validation

Run in order:

```sh
node artifacts/loop-architecture/package/artifact-rsi-evaluation-contract/scripts/build_artifact_rsi_evaluation_example.cjs

node --test artifacts/loop-architecture/package/artifact-rsi-evaluation-contract/scripts/test_artifact_rsi_evaluation.cjs

node artifacts/loop-architecture/package/artifact-rsi-evaluation-contract/scripts/check_artifact_rsi_evaluation.cjs \
  artifacts/loop-architecture/package/artifact-rsi-evaluation-contract/examples/artifact-rsi-evaluation.current.json
```

Then validate JSON Schema, formatting, local links, regenerate the allowed
portfolio-derived outputs, and run `npm run fitness`.

## Completion Boundary

Passing proves record shape, catalog/profile coherence, metric semantics,
evidence-floor enforcement, derived outcomes, non-compensatory gates,
anti-gaming countermetrics, role separation, portability, and integrity. It
does not prove that a live artifact improved or authorize enforcement.

The current result must remain `require_context` unless representative paired
or stronger evaluation, protected guardrails, accepted outcomes, independent
review, maintenance observation, migration, and rollback are all present.
