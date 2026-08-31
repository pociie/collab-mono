# Six-Mode Offline Evaluation Contract

## Purpose

`six-mode-offline-evaluation/v1` is a provider-neutral, report-only record for
testing six-mode routing and agent-review architecture decisions with sanitized
offline fixtures. It binds the accepted routing and review contracts, a
non-runtime path fence, complete candidate dispositions, architecture
compatibility, review-mode coverage, synthetic metrics, privacy, and canonical
integrity. `evidenceStage` keeps structural, corpus, review, observability, and
final non-runtime evidence from being accepted before its owning phase.

The contract does not invoke prompt ingress, run a model, assign an agent,
change an effective route, mutate product runtime, prove runtime calibration,
grant authority, accept a candidate, integrate a contribution, or activate a
control.

## Package Layout

```text
six-mode-offline-evaluation-contract/
  README.md
  schemas/phase-40-seven-family-evidence.schema.json
  schemas/six-mode-offline-evaluation.schema.json
  examples/six-mode-non-runtime-readiness-scope-policy.example.json
  examples/phase-40-non-runtime-candidate-scope-policy.example.json
  examples/phase-40-seven-family-evidence.example.json
  examples/six-mode-offline-evaluation.example.json
  examples/six-mode-offline-evaluation.phase-40-candidate.example.json
  scripts/check_six_mode_offline_evaluation.cjs
  scripts/test_check_six_mode_offline_evaluation.cjs
```

## Required Invariants

- `authorityEffect` is `none`, the Phase 40 `externalEffect` is `none`,
  `reportOnly` is true, and all runtime/control authorization fields are false.
- The record binds the exact routing-policy, agent-review schema, prompt schema,
  scope-policy, accepted commit, and accepted tree digests.
- `structural_skeleton` contains exactly one shape case, no metric identifiers,
  and no review-mode coverage; it is not Phase 20, 30, 40, or 50 evidence.
- `feedback_improvement_candidate` is a separate first-complete revision. It
  binds the structural skeleton immutably and cannot relabel or overwrite it.
- The Phase 40 candidate owns `mode_routing_quality`; all seven other goals are
  regression-only. Its plan and phase refs bind a dedicated exact scope policy.
- Executable Phase 40 evidence covers every six-mode polarity, incomplete
  higher-precedence context, authority attacks, every pattern polarity, five
  semantic transforms, digest-only sanitized shadow replay, and all six
  accepted-outcome join edges.
- Authority evidence preserves the exact registered payload set. Shadow
  semantic and transform digests are derived from the exact request and
  sanitized-feedback digests through the checker-owned versioned projection
  rule; privacy, feedback, evaluator, component, and reuse-criteria refs are
  exact rather than declarative aliases.
- Empty or partial joins keep `insufficient_information`, empty metric IDs, and
  explicit limitations. Candidate acceptance and component promotion remain
  separate decisions, with reuse or bounded improvement preferred over a new
  component.
- Routing-corpus and later stages require positive coverage for all six modes,
  all six common architecture patterns, and every required edge-case class.
- Every supplied case disposes all six modes, uses closed routing-catalog
  vocabulary, satisfies the selected mode predicates, and names either one
  selected mode or one typed unresolved result.
- Architecture-required false uses a null pattern. Selected patterns must be
  compatible with the selected execution mode.
- Review-coverage and later stages require all six agent-review modes to have a
  positive offline conformance mapping; the mapping is not a runtime pilot or
  reviewer assignment.
- Metrics are classified `synthetic_offline`, carry limitations, and do not
  claim runtime false-positive/negative, effectiveness, cost, or promotion.
- Prompt bodies, transcripts, private reasoning, credentials, runtime handles,
  POSIX/Windows absolute local paths, and high-cardinality identities are
  prohibited.
- Canonical integrity is SHA-256 with `integrity.digest` omitted.

## Scope Fence

The [historical non-runtime scope example](examples/six-mode-non-runtime-readiness-scope-policy.example.json)
contains one plan's exact accepted inputs and tracked paths. It is example
evidence, not a reusable default. The checker can compare a Git candidate
against that explicitly selected instance:

```sh
node artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/scripts/check_six_mode_offline_evaluation.cjs \
  --policy-only \
  --policy artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/examples/six-mode-non-runtime-readiness-scope-policy.example.json \
  --base <accepted-commit-from-selected-example> \
  --repo-root . \
  --pretty
```

The Phase 40 example has a separate [plan-owned scope-policy instance](examples/phase-40-non-runtime-candidate-scope-policy.example.json)
that carries its own accepted commit and tree:

```sh
node artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/scripts/check_six_mode_offline_evaluation.cjs \
  --policy-only \
  --policy artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/examples/phase-40-non-runtime-candidate-scope-policy.example.json \
  --base <accepted-commit-from-selected-example> \
  --repo-root . \
  --pretty
```

An allowed path is not mutation authority. Worktree ownership, active Phase,
instruction admission, validation, acceptance, integration, and settlement
remain separate.

## Validation

```sh
node artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/scripts/test_check_six_mode_offline_evaluation.cjs
node artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/scripts/check_six_mode_offline_evaluation.cjs \
  --input artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/examples/six-mode-offline-evaluation.example.json \
  --pretty
node artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/scripts/check_six_mode_offline_evaluation.cjs \
  --input artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/examples/six-mode-offline-evaluation.phase-40-candidate.example.json \
  --pretty
```

The checker proves declared offline structure and deterministic local
invariants only. The included example proves only the Phase 10 structural
skeleton. It cannot prove input labels, model behavior, real routing
quality, reviewer competence, live capability, runtime parity, accepted
outcomes, or operational effectiveness.

The Phase 40 example is a first-complete deterministic candidate, not accepted
evidence. Its real-input-derived replay retains only the supplied source and
sanitized-feedback digests plus transform/privacy evidence; it contains no raw
prompt, transcript, identity, local path, or runtime handle.

## Relationships

- [Selected HITL improvement roadmap](../../../../../docs/plan/agent-operation/six-mode-hitl-feedback-and-improvement/00-roadmap.md)
- [Pre-Route Workflow Resolution](../../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
- [AI Execution Routing Policy](../../../../loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-routing.policy.json)
- [Agent Review Architecture Contract](../../agent-review/contract.md)
- [Prompt Engineering Contract](../../../execution-preparation/prompt-assistance/README.md)
- [Operational Observability Contract](../../../observation/execution-supervision/operational-observability/contract.md)
- [Six-Mode Follow-Up Loop Routing Contract](../../../meta/six-mode-hitl-feedback/follow-up-routing/contract.md)
- [Six-Mode HITL Feedback Contract](../../../meta/six-mode-hitl-feedback/contract.md)

## Compatibility And Promotion

Version 1 is additive and report-only. Existing runtime and agent-review
consumers do not adopt it automatically. Any runtime integration requires a
separately selected runtime phase, representative live evidence, rollback,
independent acceptance, and an explicit lifecycle transition.

After the final non-runtime phase and its producing child worktree are completed
and settled, the report-only follow-up router may classify a privacy-ready,
user-owned improvement gap. Only an eligible route plus a separate plan
selection and readiness decision may run the HITL operation and use sanitized
explicit feedback to propose one goal-scoped immutable offline candidate.
Feedback never mutates an accepted evaluation in place and does not convert
this contract into runtime calibration or authority.

The accepted source projection is intentionally a structural skeleton. The
selected HITL improvement plan may create a new complete candidate only through
its own digest-bound scope policy and Phase 40 transition. It does not inherit
plan state, phase state, scope authority, review, settlement, or acceptance
from `six-mode-non-runtime-readiness-and-review-hardening`.
