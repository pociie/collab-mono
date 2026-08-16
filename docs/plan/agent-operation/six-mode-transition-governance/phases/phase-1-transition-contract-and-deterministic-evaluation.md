# Phase 1: Transition Contract And Deterministic Evaluation

- Phase ID: `phase-1-transition-contract-and-deterministic-evaluation`
- Plan status: `selected`
- Plan ref: `docs/plan/agent-operation/six-mode-transition-governance/six-mode-transition-governance-roadmap.md`
- Phase revision: `1`
- Owner: `six-mode-transition-contract-owner`
- Predecessor phase: `none`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/six-mode-transition-governance/phase-1/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Produce one provider-neutral report-only contract that distinguishes mode
selection, primary-ladder promotion/demotion, session suspend/resume, policy
decision, transition effect and observed convergence.

## Entry Gate

- Root instructions and execution workflow are read and bound.
- Current mode, operation and routing catalogs are readable and structurally
  valid.
- Current branch/tree and unrelated untracked runtime evidence are preserved.
- One serialized writer owns the transition-governance semantic domain.
- Runtime, session, integration, publication and external-effect authority are
  denied.

## Inputs And Evidence

- Six-mode catalogs, operation governance, instruction admission and project
  operation reference.
- W3C SCXML, OASIS XACML, etcd transaction, RFC 8342 and industrial
  state-machine evidence recorded in the selected knowledge page.
- Current architecture, operations and artifact-governance owner documents.

## Owned Scope

- `artifacts/knowledge/operations/ai-execution-mode-transition-governance.md`;
- a new package under
  `artifacts/loop-architecture/package/ai-execution-mode-transition-contract/`;
- focused six-mode catalog, governance, admission, registry and checker
  integration;
- project operation reference, this plan and a focused problem/solution report;
- knowledge and artifact indexes required by those additions.

## Non-Scope

- Product or agent-runtime source;
- deployment, release rollout, canary, traffic exposure or control-strength
  activation;
- live mode/session mutation, provider adapter selection or enforcement;
- authority registry creation, independent acceptance, push or PR delivery;
- unrelated plans, knowledge pages, runtime artifacts or worktree cleanup.

## Allowed Task Kinds

- One serialized `contract_writer` for the owned paths.
- Local deterministic `focused_validator` checks after each coherent slice.
- Read-only independent review only after a candidate commit/tree exists.
- One bounded correction for a changed failure fingerprint.

## Execution Contract

Use one local-owner loop: freeze baseline, write knowledge and plan, implement
schema/core/checker/tests, integrate catalogs and owner documents, run focused
checks, freeze candidate, request independent review. The checker consumes only
supplied JSON and local immutable catalog files. It never observes or mutates a
provider.

## Observation

Record changed paths, source and catalog digests, graph invariants, all
primary-ladder paths, session branch cases, stale-revision cases, requested and
observed divergence, validation commands, candidate commit/tree, residual
unknowns and resource settlement.

## Completion Contract

- The knowledge page distinguishes operating-shape transition from deployment
  and control activation.
- The schema and checker bind exact catalogs, objective/source revisions,
  selection, canonical path, guards, session branch and observation.
- Promotion and demotion cannot skip an adjacent primary boundary.
- Session resume cannot target a mode other than its saved primary mode.
- Stale expected revision, hard blocker, missing guard and divergent
  observation have distinct deterministic outcomes.
- Existing six-mode checker, focused tests, knowledge fitness, strict loop
  checks and repository fitness pass for the exact candidate.
- An independent reviewer accepts the exact candidate and resources settle.

## Stop Conditions

Stop on unrelated dirty overlap, unknown writer ownership, catalog ambiguity
that requires a breaking public change, provider-specific leakage, sensitive
runtime data, self-granted authority, runtime-effect need, repeated unchanged
failure, or inability to preserve existing six-mode compatibility.

## HITL Conditions

Require HITL for a seventh mode, primary-ladder reorder, accepted breaking
schema migration, runtime enforcement, authority appointment, destructive
recovery, external delivery or unresolved independent-review rejection.

## Worker Settlement

No delegated worker is required. Any later independent reviewer is read-only
and must settle before transition. Existing unrelated worktree/runtime evidence
is observed but not mutated, adopted or released.

## Validation

```sh
node artifacts/loop-architecture/package/ai-execution-mode-transition-contract/scripts/test_ai_execution_mode_transition.cjs
node artifacts/loop-architecture/scripts/test_check_ai_execution_contract.cjs
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/check_phase_plan_documents.py docs/plan/agent-operation/six-mode-transition-governance --pretty
node governance/documentation/artifact-knowledge-fitness.mjs
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py --strict
npm run fitness
git diff --check
```

## Retry And Replan

The failure fingerprint binds base/tree, owned paths, catalog and schema
digests, failing invariant IDs and validation command. Correct only the failed
slice. Two identical failures close that correction route; three rejected
candidates require HITL.

## Blocked External Policy

Record the missing owner, evidence, reviewer or authority and its wake event.
Do not create equivalent tasks while the blocker fingerprint is unchanged.
External acceptance is never synthesized from local tests.

## Transition And Successor

There is no automatic successor. After exact-candidate independent acceptance
and settlement, a transition owner may close this single-phase roadmap. Any
runtime adoption requires a separately selected plan and authority.

## Rollback

Recover only the owned paths from the recorded baseline or create a successor
candidate. Preserve unrelated runtime evidence and history. A rollback does
not change a live execution mode.

## Evidence

Evidence consists of source provenance, selected knowledge claims, baseline
catalog digests, schema/checker tests, graph/path fixtures, focused and
repository validation, candidate commit/tree, independent review and
settlement receipts.

## Outputs

- One source-backed transition-governance knowledge page.
- One executable phase plan and roadmap.
- One provider-neutral transition contract with deterministic tests.
- Catalog/governance/reference integration and a focused report.
- One candidate awaiting independent acceptance, with no runtime effect.
