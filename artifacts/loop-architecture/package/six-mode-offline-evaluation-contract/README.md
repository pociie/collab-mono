# Six-Mode Offline Evaluation Contract

## Purpose

`six-mode-offline-evaluation/v1` is a provider-neutral, report-only record for
testing six-mode routing and agent-review architecture decisions with sanitized
offline fixtures. It binds the accepted routing and review contracts, a
non-runtime path fence, complete candidate dispositions, architecture
compatibility, review-mode coverage, synthetic metrics, privacy, and canonical
integrity.

The contract does not invoke prompt ingress, run a model, assign an agent,
change an effective route, mutate product runtime, prove runtime calibration,
grant authority, accept a candidate, integrate a contribution, or activate a
control.

## Package Layout

```text
six-mode-offline-evaluation-contract/
  README.md
  schemas/six-mode-offline-evaluation.schema.json
  vocabularies/non-runtime-scope-policy.json
  examples/six-mode-offline-evaluation.example.json
  scripts/check_six_mode_offline_evaluation.cjs
  scripts/test_check_six_mode_offline_evaluation.cjs
```

## Required Invariants

- `authorityEffect` is `none`, `reportOnly` is true, and all runtime/control
  authorization fields are false.
- The record binds the exact routing-policy, agent-review schema, prompt schema,
  scope-policy, accepted commit, and accepted tree digests.
- Every case disposes all six modes as selected, eligible, incomplete, or
  rejected and names either one selected mode or one typed unresolved result.
- Positive coverage exists for all six modes and all six common architecture
  patterns.
- Direct-response, higher-precedence missing context, mixed intent,
  coordinator-only, reassessment, foreign-workspace, and authority-conflict
  cases remain explicit.
- Architecture-required false uses a null pattern. Selected patterns must be
  compatible with the selected execution mode.
- All six agent-review modes have a positive offline conformance mapping; this
  mapping is not a runtime pilot or reviewer assignment.
- Metrics are classified `synthetic_offline`, carry limitations, and do not
  claim runtime false-positive/negative, effectiveness, cost, or promotion.
- Prompt bodies, transcripts, private reasoning, credentials, runtime handles,
  absolute local paths, and high-cardinality identities are prohibited.
- Canonical integrity is SHA-256 with `integrity.digest` omitted.

## Scope Fence

The [non-runtime scope policy](vocabularies/non-runtime-scope-policy.json)
contains exact accepted inputs and the only tracked paths that this supplemental
plan may change. The checker can compare a Git candidate against the accepted
input:

```sh
node artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/scripts/check_six_mode_offline_evaluation.cjs \
  --policy-only \
  --base 22ed49c808e9dd78ef124165cab34932a916b597 \
  --repo-root . \
  --pretty
```

An allowed path is not mutation authority. Worktree ownership, active Phase,
instruction admission, validation, acceptance, integration, and settlement
remain separate.

## Validation

```sh
node artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/scripts/test_check_six_mode_offline_evaluation.cjs
node artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/scripts/check_six_mode_offline_evaluation.cjs \
  --input artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/examples/six-mode-offline-evaluation.example.json \
  --pretty
```

The checker proves declared offline structure and deterministic local
invariants only. It cannot prove input labels, model behavior, real routing
quality, reviewer competence, live capability, runtime parity, accepted
outcomes, or operational effectiveness.

## Relationships

- [Selected supplemental roadmap](../../../../docs/plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening/00-roadmap.md)
- [Pre-Route Workflow Resolution](../../core/pre-route-workflow-resolution.md)
- [AI Execution Routing Policy](../ai-execution-routing-policy-catalog.json)
- [Agent Review Architecture Contract](../agent-review-architecture-contract/README.md)
- [Prompt Engineering Contract](../prompt-engineering-contract/README.md)
- [Operational Observability Contract](../operational-observability-contract/README.md)

## Compatibility And Promotion

Version 1 is additive and report-only. Existing runtime and agent-review
consumers do not adopt it automatically. Any runtime integration requires a
separately selected runtime phase, representative live evidence, rollback,
independent acceptance, and an explicit lifecycle transition.
