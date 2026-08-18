# Phase 10: Responsibility And Adoption Fence

- Phase ID: `phase-10-responsibility-and-adoption-fence`
- Plan status: `completed`
- Plan ref: `docs/plan/agent-operation/loop-operation-modeling-framework-qualification/00-roadmap.md`
- Phase revision: `5`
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
framework dependency or source module is added. Revision 5 is the explicit
replan authorized after revision 4 fingerprint
`4b83bb661cfffcb4e6e17c5e522c9607b47fa63486699784dd293665a7db887b`
was rejected for agent-review YAML ownership drift and incomplete reusable
review-resolution cross-field enforcement. The selected correction is limited
to restoring the two sibling ownership boundaries, strengthening the existing
v1 schema and policy object, adding adversarial regression coverage, and
preserving revision 3 and 4 evidence compatibility. General schema runtime
adoption and all runtime integration remain outside this phase.

## Entry Gate

- accepted input commit and tree resolve exactly;
- the worktree is clean at initial entry, or contains only the exact owned
  rejected predecessor candidate during this bounded correction;
- the engineering, module, phase, privacy, and reference-knowledge owner
  documents are current;
- the existing six-mode revision 9 candidate remains unchanged;
- revision 4 rejection evidence checkpoint `27e9cc2c` is present as the replan
  base;
- runtime integration and authority effects remain prohibited.

## Inputs And Evidence

- engineering operating model and module operating model;
- workflow/loop/agent responsibility architecture;
- harness phase contract and phase operation protocol;
- runtime document-management planning evidence, used only for responsibility
  comparison;
- six-mode offline privacy findings and current checker boundary;
- revision 3 and revision 4 investigation-and-resolution packets and settled
  rejection states;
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
- sanitized immutable revision 3 and revision 4 investigation-and-resolution evidence under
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
- one revision 5 `bounded_correction` is allowed from the approved replan;
- `transition_only` is allowed after exact-candidate validation and settlement.

## Execution Contract

Use one serialized writer: settled revision 4 rejection -> owner-approved
replan -> YAML sibling ownership repair -> v1 cross-field policy matrix ->
adversarial tests -> candidate validation. Every attempt binds this phase id,
revision, and a deterministic responsibility-boundary fingerprint.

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
- `reviewArchitecture` retains selection signals, default sequence,
  exceptional modes, and unresolved policy, while
  `reviewInvestigationResolution` cannot own those keys;
- correction and subject fingerprints must match exactly, and the documented
  same-fingerprint limit counts rejected occurrences including the current
  packet;
- each actionable finding has at least two feasible solution options;
- reviewer, writer, solution-decision, revalidation, acceptance, and
  integration owner groups remain distinct except that the exact candidate
  owner also owns correction;
- justified retention requires separate evidence plus an owner, reason, and
  wake-condition reference;
- every packet status is compatible with its next action, including observation
  and closed states;
- revision 3 and revision 4 immutable investigation packets remain valid under
  the strengthened checker;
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
node --test artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/test_agent_review_loop_shape.cjs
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

Revision 2, revision 3, and revision 4 are closed rejected predecessors.
Revision 3 did not
receive `worker_done`; its content finding is retained as a review observation,
while the stopped Dispatch and released terminal are separate settlement
evidence. Revision 4 repaired the schema/catalog/example parity defect but an
independent reviewer rejected the reusable review integration for YAML
ownership and cross-field enforcement gaps. The owner's explicit request to
apply that reviewer's proposed solutions authorizes revision 5 and only the
selected bounded artifact correction. Revision 5 must produce a new fingerprint
and use a distinct independent revalidator. Any further rejection, repeated
fingerprint, or unchanged blocker requires another replan/HITL decision; do not
translate it into an equivalent Task.

## Blocked External Policy

Record an unavailable source, owner, reviewer, or tool with an owner ref,
observed digest, limitation, and wake condition. An unchanged blocker permits
no equivalent task; a changed digest permits one reassessment.

## Transition And Successor

Only a digest-bound `planned -> ready`/phase-completion transition record that
names the exact candidate, independent validation, unchanged non-runtime fence,
and complete settlement may select Phase 20 revision 1.

## Rollback

Revert only revision 5 Phase 10 paths to checkpoint `27e9cc2c`. Preserve the
plan and rejection evidence required to explain supersession; do not rewrite
unrelated history or modify the held six-mode candidate.

## Evidence

Evidence includes input commit/tree, source observations, path inventory,
schema/catalog/example/checker digests, revision 2 through revision 4 rejected
fingerprints, revision 3 and revision 4 investigation-and-resolution packets,
review lifecycle limitations, worker settlement, adversarial test reports,
candidate commit/tree, independent revalidation, transition records, and final
settlement receipt.

## Outputs

- selected five-phase qualification roadmap;
- maintained framework responsibility reference candidate;
- provider-neutral responsibility contract, checker, tests, and example;
- reusable review investigation-and-resolution contract and operation binding;
- Phase 10 candidate and transition, or a typed blocker/replan record.
