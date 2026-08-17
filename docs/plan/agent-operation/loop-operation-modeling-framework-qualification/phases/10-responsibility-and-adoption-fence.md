# Phase 10: Responsibility And Adoption Fence

- Phase ID: `phase-10-responsibility-and-adoption-fence`
- Plan status: `selected`
- Plan ref: `docs/plan/agent-operation/loop-operation-modeling-framework-qualification/00-roadmap.md`
- Phase revision: `3`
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
framework dependency or source module is added. Revision 3 is the single
bounded correction authorized after independent review rejected revision 2
fingerprint
`7c72f9aec933cb358c49b6ea1bbccc7c852bcc00bb84d095d4b6dd948901030e`.
It retains the revision 2 DDD and test-maintenance scope while closing catalog
substitution, privacy-free-text, malformed-input, state-owner, and dependency-
inventory defects.

## Entry Gate

- accepted input commit and tree resolve exactly;
- the worktree is clean at initial entry, or contains only the exact owned
  rejected predecessor candidate during this bounded correction;
- the engineering, module, phase, privacy, and reference-knowledge owner
  documents are current;
- the existing six-mode revision 9 candidate remains unchanged;
- runtime integration and authority effects remain prohibited.

## Inputs And Evidence

- engineering operating model and module operating model;
- workflow/loop/agent responsibility architecture;
- harness phase contract and phase operation protocol;
- runtime document-management planning evidence, used only for responsibility
  comparison;
- six-mode offline privacy findings and current checker boundary;
- Langium, XState, JSON Schema, property-based testing, OPA, Cedar, and Temporal
  primary-source observations recorded in the maintained reference page.

## Owned Scope

- this roadmap and all five phase documents;
- `docs/reference/operations/loop-operation-modeling-framework-qualification.md`;
- the matching reference-index entry;
- `artifacts/loop-architecture/package/operation-modeling-framework-contract/**`;
- the matching loop-artifact index entry.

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
- one `bounded_correction` is allowed for a new accepted fingerprint;
- `transition_only` is allowed after exact-candidate validation and settlement.

## Execution Contract

Use one serialized writer: source inventory -> decision reference -> phase
contracts -> provider-neutral responsibility schema/catalog/example -> checker
and tests -> candidate validation. Every attempt binds this phase id, revision,
and a stable responsibility-boundary fingerprint.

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
- limitation values are closed catalog references, never prompt, transcript,
  credential, local-path, runtime-handle, or replay-approval free text;
- malformed nested fields produce deterministic findings rather than an
  exception;
- canonical phase-state ownership is expressed provider-neutrally outside all
  qualified frameworks;
- positive and negative fixtures pass deterministically;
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
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/check_phase_plan_documents.py docs/plan/agent-operation/loop-operation-modeling-framework-qualification --pretty
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/agent-operation/loop-operation-modeling-framework-qualification --strict
node governance/documentation/reference-knowledge-fitness.mjs
git diff --check
npm run fitness
```

An independent architecture/privacy/domain-test reviewer validates the exact
candidate commit and tree before transition.

## Retry And Replan

Revision 2 is closed by the accepted independent `REJECT` disposition for the
fingerprint above. The owner's explicit instruction to continue the selected
plan authorizes revision 3 as the one bounded correction; it must produce a new
fingerprint. Another rejection, the same rejected fingerprint, or unchanged
external evidence exhausts this Phase 10 implementation path and requires a
new replan/HITL decision. Do not translate a rejection into an equivalent task.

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
schema/catalog/example/checker digests, the revision 2 rejected fingerprint and
review disposition, test reports, candidate commit/tree, independent review,
transition record, and settlement receipt.

## Outputs

- selected five-phase qualification roadmap;
- maintained framework responsibility reference candidate;
- provider-neutral responsibility contract, checker, tests, and example;
- Phase 10 candidate and transition, or a typed blocker/replan record.
