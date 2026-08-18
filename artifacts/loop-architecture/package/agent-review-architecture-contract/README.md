# Agent Review Architecture Contract

## Purpose

`agent-review-architecture/v1` is a provider-neutral, report-only selection and
binding record for agent-backed review. It chooses the smallest viable common
workflow pattern, freezes the exact subject and reviewer contracts, bounds
correction and fan-in, separates recommendation from acceptance, and declares
runtime observation and settlement requirements.

The companion `review-investigation-resolution/v1` packet makes an actionable
review reusable. It binds reproducible evidence, a causal explanation,
solution options, one recommendation, acceptance tests, residual risks, role
separation, runtime lifecycle limitations, and independent revalidation to the
exact reviewed candidate. It remains recommendation-only evidence.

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
  examples/review-investigation-resolution.example.json
  schemas/review-investigation-resolution.schema.json
  scripts/check_agent_review_architecture.cjs
  scripts/check_review_investigation_resolution.cjs
  scripts/compute_review_candidate_fingerprint.cjs
  scripts/test_agent_review_loop_shape.cjs
  scripts/test_check_agent_review_architecture.cjs
  scripts/test_check_review_investigation_resolution.cjs
  scripts/test_compute_review_candidate_fingerprint.cjs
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

## Investigation And Resolution Packet

Use `review-investigation-resolution/v1` for a finding that should inform a
correction or an explicit no-change decision. The packet is an immutable
review output, not a mutable issue tracker or workflow engine.

The reviewer owns only:

- exact observation and expected behavior;
- bounded reproduction steps and evidence refs;
- root-cause statement, causal evidence, confidence, and unknowns;
- affected scope and blast radius;
- feasible solution options, tradeoffs, one recommendation, acceptance tests,
  and residual risks.

The packet keeps the following owners distinct:

- the candidate owner owns a new immutable correction revision;
- the solution-decision owner selects, rejects, or escalates an option;
- the reviewer cannot apply a solution, accept the candidate, transition the
  phase, integrate, or settle resources;
- an independent revalidator evaluates the corrected exact candidate;
- acceptance, integration, phase transition, and settlement remain with their
  existing owner contracts.

Candidate and correction ownership form one writer group. The writer,
reviewer, solution-decision, revalidation, acceptance, and integration groups
are pairwise distinct. A project that intentionally combines any protected
groups needs a versioned contract and explicit owner acceptance; v1 fails
closed.

Review content and worker lifecycle are separate. A useful finding received
before `worker_done` may be retained as a review observation only when the
missing completion receipt is explicit and runtime resources have separate
settlement evidence. It cannot be represented as accepted completion.

The checker additionally enforces candidate/writer/reviewer/revalidator role
separation, candidate-owner correction, solution ownership, bounded repeated
fingerprints, status/next-action agreement, lifecycle receipt truth, and a
canonical packet digest. Prompt bodies, transcripts, private reasoning,
credentials, and runtime handles are prohibited from the sanitized packet.

Cross-field enforcement also requires:

- `correction.currentFingerprint` equals the exact subject fingerprint;
- every actionable finding supplies at least two feasible options;
- `sameFingerprintLimit` counts rejected occurrences including the current
  packet, rather than counting only retries after it;
- justified retention supplies disposition evidence plus owner, reason, and
  wake-condition refs;
- `review_observation` may request owner decision or stop/replan, while
  `owner_decision_required`, `correction_planned`, `revalidation_required`, and
  `closed` map only to their declared next actions.

The agent-review loop owns architecture selection signals, default sequence,
exceptional modes, and unresolved policy under `reviewArchitecture`.
`reviewInvestigationResolution` is an additive sibling and cannot inherit
those keys.

Git-backed candidate fingerprints use the report-only v1 recipe implemented by
`compute_review_candidate_fingerprint.cjs`: resolve both commits, refuse
deletions, sort changed candidate paths, hash each raw candidate blob, render
`<content-sha256><two spaces><path><LF>`, and SHA-256 the complete manifest.
Newline-bearing paths fail closed because the v1 manifest would be ambiguous.
A deletion-aware representation requires a versioned recipe and review.

## Runtime Use

1. Inventory existing loops and profiles.
2. Resolve the six-mode execution mode, then select the deterministic baseline
   and review mode from current risk and evidence.
3. Validate and digest the architecture record.
4. Resolve exact runtime assignments under `.collab/memory/**`; the reusable
   record is not an assignment.
5. Execute reviewers read-only and store sanitized immutable
   `review-investigation-resolution/v1` packets under
   `.collab/artifacts/<work-id>/<run-id>/reviews/` when findings need an owner
   decision or correction.
6. Return selected corrections to the exact candidate owner and require a new
   immutable candidate plus a distinct independent revalidation assignment.
7. Record a separate workflow-pattern observation, operational metric snapshot,
   acceptance/integration decisions, and per-resource settlement.
8. Revalidate the architecture on candidate, rubric, policy, prompt, profile,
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
node --test \
  artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/test_check_review_investigation_resolution.cjs
node --test \
  artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/test_agent_review_loop_shape.cjs
node --test \
  artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/test_compute_review_candidate_fingerprint.cjs
node artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/compute_review_candidate_fingerprint.cjs \
  --base <accepted-commit> --candidate <candidate-commit> --pretty
node artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/check_review_investigation_resolution.cjs \
  --pretty \
  artifacts/loop-architecture/package/agent-review-architecture-contract/examples/review-investigation-resolution.example.json
```

The checker proves declared shape and deterministic local invariants only. It
does not prove source truth, reviewer quality, relationship truth, external
authority, finding correctness, accepted outcomes, cost attribution, or
runtime convergence.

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

Version 1 remains report-only with no accepted runtime adoption. The
investigation-and-resolution packet is an additive output contract: existing
finding contracts remain valid until a loop explicitly adopts it. Adoption by
reference does not change current profile ids, authority mappings, or runtime
interpretation. Any future mandatory field or hard gate requires a versioned
migration and explicit lifecycle transition.
