# Agent Review Architecture Contract

## Purpose

`agent-review-architecture/v1` is a provider-neutral, report-only selection and
binding record for agent-backed review. It chooses the smallest viable common
workflow pattern, freezes the exact subject and reviewer contracts, bounds
correction and fan-in, separates recommendation from acceptance, and declares
runtime observation and settlement requirements.

The contract does not appoint a reviewer, prove competence or independence,
execute a review, accept a finding or candidate, integrate a change, accept
risk, activate a control, or settle a runtime resource.

## Package Layout

```text
agent-review-architecture-contract/
  README.md
  schemas/agent-review-architecture.schema.json
  examples/multi-lens-review.example.json
  examples/panel-quorum.example.json
  scripts/check_agent_review_architecture.cjs
  scripts/test_check_agent_review_architecture.cjs  # positive coverage for all modes plus negative regressions
```

## Review Modes

| Mode                          | Required primary pattern | Reviewer shape                                                      | Intended use                                            |
| ----------------------------- | ------------------------ | ------------------------------------------------------------------- | ------------------------------------------------------- |
| `deterministic_gate`          | `pipeline`               | no model reviewer                                                   | closed mechanical criteria and baseline comparison      |
| `single_independent_reviewer` | `pipeline`               | one read-only validator                                             | one clear semantic rubric                               |
| `multi_lens_review`           | `fan_out_fan_in`         | two or more distinct lenses                                         | parallel independent concerns with lossless fan-in      |
| `evaluator_optimizer`         | `generator_validator`    | one or more read-only validators                                    | clear criteria and bounded candidate revision           |
| `panel_quorum`                | `fan_out_fan_in`         | three or more eligible reviewers                                    | explicitly governed vote, veto, abstention, and dissent |
| `qualified_assurance_chain`   | `pipeline`               | distinct safety and architecture lenses plus assurance predecessors | protected authority or control-transition decisions     |

Common pattern ids come from the Loop Phase Workflow Candidate and delivery
adapters. Review modes specialize review semantics; they do not introduce new
generic architecture patterns and are not the six execution modes. Every
selection records both `selection.executionMode` and `selection.reviewMode`.

`expert_pool` means that one specialist is selected from multiple capability
candidates; it does not mean that all candidates vote. It may be nested only
when reviewer-selection evidence exists. `supervisor` and
`hierarchical_delegation` are execution wrappers and do not change review or
acceptance semantics.

## Required Boundaries

- `subject` binds an exact candidate owner, candidate ref and digest, phase,
  policy/evidence/rubric digests, risk, and exact-before-activation identity
  rule.
- `selection` records the six-mode `executionMode`, the review-specific
  `reviewMode`, activation signals, simplest baseline, selected reason, common
  pattern stack, and rejected review candidates.
- `reviewContract.reviewerBindings` binds one lens to one responsibility,
  exact reviewer owner, profile or validated dynamic blueprint, output, prompt
  contract, read-only boundary, unique output artifact, independence,
  correlation evidence, and a shared correlation matrix.
- `aggregation` names the input rule, conflict policy, synthesis owner, and
  mandatory dissent retention.
- `correction` returns feedback to the candidate owner, requires a new
  immutable revision, and stops after at most two rounds or two identical
  fingerprints.
- `decisionBoundary` fixes the review effect to `recommendation_only` and
  names separate acceptance and integration owners/contracts.
- `assurance` composes the existing competence, authority, and transition
  contracts when the protected mode requires them.
- `runtimePolicy` binds the execution surface and capability probe, queue and
  concurrency capacity, fan-in timeout, bounded context requests, unavailable
  reviewer behavior, partial completion, and cost envelope.
- `observability` digest-binds workflow-pattern and operational-observation
  contracts, canonical joins, the common agent-review metrics, and the common
  pattern metric bundle;
  calibration artifacts remain separately owned evidence.
- `privacy` and `integrity` keep sensitive payloads out and bind the exact
  candidate record.

## Deterministic Semantics

The checker adds semantic rules that JSON Schema alone cannot express:

- review mode, common primary/nested pattern, reviewer count, aggregation,
  input, and correction shape must agree;
- the primary, nested, and wrapper patterns must be compatible with the
  separately selected six-mode execution mode;
- a primary pattern cannot repeat as nested topology, and `expert_pool`
  requires specialist-selection evidence;
- reviewer binding ids, lenses, and output artifact refs are unique; multiple
  reviewers may use the same output contract type;
- every reviewer is an independent, read-only validator with a unique owner;
  reviewer binding and owner identities cannot alias candidate, acceptance, or
  integration owners, and the separation set names all three without naming
  the reviewer itself;
- every model-backed reviewer has a prompt-engineering contract;
- multiple reviewers require a correlation matrix and each reviewer binds
  material-correlation evidence;
- evaluator feedback can only create a new candidate revision through the
  candidate owner;
- quorum binds exact eligible/participating/approval counts, veto lenses,
  abstention, missing-input, tie, and human-owner policy;
- safety and architecture lenses plus all three assurance predecessors are
  mandatory for a qualified assurance chain;
- worker-backed execution requires a capability probe and usable concurrency;
  queue capacity must cover bound reviewers and concurrency;
- acceptance and integration use distinct owners and contracts;
- selected architecture cannot also appear as a rejected candidate;
- required common metric ids must exist in the operational metric catalog;
- all common agent-review metrics, pattern
  selection/output/activation/acceptance/convergence/join metrics, canonical
  acceptance joins, and exact observability contract digests are present;
- the canonical SHA-256 digest must match with `integrity.digest` omitted.

The record status cannot self-assert `validated`. Independent acceptance of an
exact architecture candidate belongs in a separate validation or phase
transition receipt; a checker pass means only that the declared candidate is
locally consistent.

## Runtime Use

1. Inventory existing loops and profiles.
2. Resolve the six-mode execution mode, then select the deterministic baseline
   and review mode from current risk and evidence.
3. Validate and digest the architecture record.
4. Resolve exact runtime assignments under `.collab/memory/**`; the reusable
   record is not an assignment.
5. Execute reviewers read-only and store sanitized immutable finding packets
   under `.collab/artifacts/<work-id>/<run-id>/reviews/`.
6. Record a separate workflow-pattern observation, operational metric snapshot,
   acceptance/integration decisions, and per-resource settlement.
7. Revalidate the architecture on candidate, rubric, policy, prompt, profile,
   model, assignment, correlation, or governing-contract drift.

## Validation

```sh
node artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/test_check_agent_review_architecture.cjs
node artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/check_agent_review_architecture.cjs \
  --pretty \
  artifacts/loop-architecture/package/agent-review-architecture-contract/examples/multi-lens-review.example.json
node artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/check_agent_review_architecture.cjs \
  --pretty \
  artifacts/loop-architecture/package/agent-review-architecture-contract/examples/panel-quorum.example.json
```

The checker proves declared shape and deterministic local invariants only. It
does not prove source truth, reviewer quality, relationship truth, external
authority, finding correctness, accepted outcomes, cost attribution, or
runtime convergence.

The test suite derives sanitized positive records for deterministic gate,
single reviewer, evaluator-optimizer, and qualified assurance from the accepted
multi-lens fixture, then recomputes their canonical digests. These are offline
contract cases, not reviewer assignments, runtime pilots, competence evidence,
or acceptance receipts.

## Governance Fitness

- Framework owners: workflow/loop/agent responsibility, agent composition,
  prompt, observability, runtime artifact, and settlement governance.
- Package owner: agent-review architecture contract owner.
- Runtime owner: exact review assignment and evidence owner.
- Control strength: strict schema/checker for tracked candidates, report-only
  adoption.
- Promotion: representative pilots, human or deterministic calibration,
  false-positive/negative analysis, runtime parity, rollback, settlement, and
  independent owner acceptance.
- Waiver: named owner, exact revision, reason, expiry, compensating review, and
  no authority, privacy, or self-review exception.

## Relationships

- [Agent Review Architecture](../../../../docs/reference/operations/agent-review-architecture.md)
- [Workflow, Loop, And Agent Responsibility Governance](../../core/workflow-loop-agent-responsibility-governance.md)
- [Loop Phase Workflow Candidate](../loop-phase-workflow-candidate.md)
- [Agent Role Profile Contract](../agent-role-profile-contract.md)
- [Prompt Engineering Contract](../prompt-engineering-contract/README.md)
- [Reviewer Competence Evaluation Contract](../reviewer-competence-evaluation-contract/README.md)
- [Assurance Agent Authority Contract](../assurance-agent-authority-contract/README.md)
- [Assurance And Control Transition Contract](../assurance-control-transition-contract/README.md)
- [Operational Observability Contract](../operational-observability-contract/README.md)
- [Runtime Artifact Bundle Contract](../runtime-artifact-bundle-contract/README.md)

## Compatibility

Version 1 remains a report-only candidate with no accepted runtime adoption.
Existing loops remain valid. Adoption by reference does not change current
profile ids, output contracts, authority mappings, or runtime interpretation.
Any future hard gate requires a versioned migration and explicit lifecycle
transition.
