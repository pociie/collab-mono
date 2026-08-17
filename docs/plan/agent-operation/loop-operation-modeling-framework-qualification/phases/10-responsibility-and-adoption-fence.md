# Phase 10: Responsibility And Adoption Fence

- Phase ID: `phase-10-responsibility-and-adoption-fence`
- Plan status: `selected`
- Plan ref: `docs/plan/agent-operation/loop-operation-modeling-framework-qualification/00-roadmap.md`
- Phase revision: `4`
- Owner: `loop-architecture-framework-qualification-owners`
- Predecessor phase: `none`
- Successor phase: `phase-20-langium-semantic-document-graph`
- Canonical state ref: `.collab/memory/loop-operation-modeling-framework-qualification/phase-10/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `1`
- Phase rejection limit: `1`

## Purpose

Freeze the framework responsibility boundary and provide one deterministic,
provider-neutral contract that rejects ownership amplification before any
framework dependency or source module is added. Revision 4 is the explicit
replan authorized after revision 3 fingerprint
`318ce67b6fff21f4ae68b0ab539d92e20ffaf04bc90e927244ab1d0b9beb59b6`
was rejected for published schema/catalog/example cardinality drift. It uses
the reusable review investigation-and-resolution contract to preserve the
reproduction, cause, alternatives, owner decision, correction, independent
revalidation, and settlement boundaries. The selected correction is limited
to restoring the two cardinalities and adding a deterministic parity oracle;
general schema runtime adoption remains outside this phase.

## Entry Gate

- accepted input commit and tree resolve exactly;
- the worktree is clean at initial entry, or contains only the exact owned
  rejected predecessor candidate during this bounded correction;
- the engineering, module, phase, privacy, and reference-knowledge owner
  documents are current;
- the existing six-mode revision 9 candidate remains unchanged;
- reusable review-process checkpoint `2286ae09` is present as the replan base;
- runtime integration and authority effects remain prohibited.

## Inputs And Evidence

- engineering operating model and module operating model;
- workflow/loop/agent responsibility architecture;
- harness phase contract and phase operation protocol;
- runtime document-management planning evidence, used only for responsibility
  comparison;
- six-mode offline privacy findings and current checker boundary;
- revision 3 investigation-and-resolution packet and settled rejection state;
- agent-review architecture, prompt-engineering, and reviewer profile
  contracts used to separate investigation, correction, and revalidation;
- Langium, XState, JSON Schema, property-based testing, OPA, Cedar, and Temporal
  primary-source observations recorded in the maintained reference page.

## Owned Scope

- this roadmap and all five phase documents;
- `docs/reference/operations/loop-operation-modeling-framework-qualification.md`;
- the matching reference-index entry;
- `artifacts/loop-architecture/package/operation-modeling-framework-contract/**`;
- the matching loop-artifact index entry.
- `artifacts/loop-architecture/package/agent-review-architecture-contract/**`;
- `artifacts/agent-loop/operation/agent-review/**` and the bounded engineering
  reviewer profile/reporting fields adopted by the reusable review process;
- `docs/reference/operations/agent-review-architecture.md` and matching
  loop-architecture registry/readme entries.
- sanitized immutable revision 3 investigation-and-resolution evidence under
  `.collab/artifacts/loop-operation-modeling-framework-qualification/phase-10/`.

## Non-Scope

- package installation, root manifest/workspace/TypeScript changes;
- Langium grammar, AST generation, LSP, workspace watcher, or editor extension;
- XState machine/actor source;
- Unicode checker modification;
- product/runtime source, persistence, dispatch, telemetry, Git integration, or
  any phase transition outside this plan.

## Allowed Task Kinds

- one `contract_writer` may create the immutable Phase 10 candidate;
- `independent_validation` may inspect only the exact candidate;
- one revision 4 `bounded_correction` is allowed from the approved replan;
- `transition_only` is allowed after exact-candidate validation and settlement.

## Execution Contract

Use one serialized writer: settled rejection -> reusable resolution packet ->
owner-approved replan -> cardinality repair -> schema/catalog/example parity
oracle -> checker and tests -> candidate validation. Every attempt binds this
phase id, revision, and a stable responsibility-boundary fingerprint.

## Observation

Record accepted input identity, changed paths, plan and contract digests,
framework responsibility coverage, prohibited ownership findings, validation
receipts, candidate identity, reviewer disposition, and per-resource
settlement. Mutable observations stay in the canonical state ref.

## Completion Contract

- all phase documents pass the phase-plan checker;
- the knowledge page states sources, limitations, non-authority, refresh, and
  execution-context boundaries;
- the contract names Langium, XState, JSON Schema, property-based testing,
  Vitest, domain policy, application composition, and effect adapter
  responsibilities;
- the contract fixes ubiquitous language, DDD modeling principles, five test
  layers, immutable fixture builders, port-fake preference, domain-owned
  oracles, deterministic replay, and mutation isolation;
- the checker rejects framework ownership of authority, approval, settlement,
  acceptance, domain invariants, test oracles, canonical runtime state, or
  external effects;
- the checker digest-binds its catalog and schema trust inputs, accepts no CLI
  replacement for them, and rejects a jointly tampered catalog/document;
- the checker rejects schema/catalog cardinality drift for domain principles
  and ubiquitous-language references, and the positive fixture proves parity
  with the published example;
- limitation values are closed catalog references, never prompt, transcript,
  credential, local-path, runtime-handle, or replay-approval free text;
- malformed nested fields produce deterministic findings rather than an
  exception;
- canonical phase-state ownership is expressed provider-neutrally outside all
  qualified frameworks;
- positive and negative fixtures pass deterministically;
- the reusable review-resolution checker rejects missing reproduction, causal
  evidence, solution ownership, role separation, independent revalidation,
  worker lifecycle truth, and bounded-fingerprint semantics;
- no dependency, generated source, root configuration, runtime path, or current
  six-mode candidate is changed;
- exact-candidate validation and independent review are accepted.

## Stop Conditions

Stop on accepted-input drift, scope expansion into a framework implementation,
duplicate semantic ownership, ambiguous canonical source, authority widening,
privacy-sensitive tracked data, current-plan interference, validation failure,
or exhausted retry limits.

## HITL Conditions

Require HITL to let a framework own domain decisions, waive a prohibited
responsibility, change root structure early, activate runtime behavior, proceed
without independent review, or create a second Phase 10 implementation attempt.

## Worker Settlement

Do not transition while any phase-owned task, review, correction, terminal,
validation, or publication resource is active, releasable, pending, or unknown.
External terminals, other-phase resources, and explicitly retained resources
remain separately classified.

## Validation

```sh
node artifacts/loop-architecture/package/operation-modeling-framework-contract/scripts/test_check_operation_modeling_framework_contract.cjs
node artifacts/loop-architecture/package/operation-modeling-framework-contract/scripts/check_operation_modeling_framework_contract.cjs --input artifacts/loop-architecture/package/operation-modeling-framework-contract/examples/operation-modeling-framework.example.json --pretty
node --test artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/test_check_review_investigation_resolution.cjs
node artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/check_review_investigation_resolution.cjs --pretty artifacts/loop-architecture/package/agent-review-architecture-contract/examples/review-investigation-resolution.example.json
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/check_phase_plan_documents.py docs/plan/agent-operation/loop-operation-modeling-framework-qualification --pretty
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/agent-operation/loop-operation-modeling-framework-qualification --strict
node governance/documentation/reference-knowledge-fitness.mjs
git diff --check
npm run fitness
```

An independent architecture/privacy/domain-test reviewer validates the exact
candidate commit and tree before transition.

## Retry And Replan

Revision 2 and revision 3 are closed rejected predecessors. Revision 3 did not
receive `worker_done`; its content finding is retained as a review observation,
while the stopped Dispatch and released terminal are separate settlement
evidence. The owner's explicit request to install the reusable review process
before handling current state authorizes revision 4 and only the selected
bounded parity correction. Revision 4 must produce a new fingerprint and use a
distinct independent revalidator. Any further rejection, repeated fingerprint,
or unchanged blocker requires another replan/HITL decision; do not translate it
into an equivalent Task.

## Blocked External Policy

Record an unavailable source, owner, reviewer, or tool with an owner ref,
observed digest, limitation, and wake condition. An unchanged blocker permits
no equivalent task; a changed digest permits one reassessment.

## Transition And Successor

Only a digest-bound `planned -> ready`/phase-completion transition record that
names the exact candidate, independent validation, unchanged non-runtime fence,
and complete settlement may select Phase 20 revision 1.

## Rollback

Revert only Phase 10 paths to the accepted input checkpoint. Preserve the plan
and rejection evidence required to explain any supersession; do not rewrite
unrelated history or modify the held six-mode candidate.

## Evidence

Evidence includes input commit/tree, source observations, path inventory,
schema/catalog/example/checker digests, revision 2 and revision 3 rejected
fingerprints, the revision 3 investigation-and-resolution packet, review
lifecycle limitation, worker settlement, test reports, candidate commit/tree,
independent revalidation, transition records, and final settlement receipt.

## Outputs

- selected five-phase qualification roadmap;
- maintained framework responsibility reference candidate;
- provider-neutral responsibility contract, checker, tests, and example;
- reusable review investigation-and-resolution contract and operation binding;
- Phase 10 candidate and transition, or a typed blocker/replan record.
