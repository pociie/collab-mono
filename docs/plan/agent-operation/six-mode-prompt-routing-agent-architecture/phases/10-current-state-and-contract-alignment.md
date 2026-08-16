# Phase 10: Current-State And Contract Alignment

- Phase ID: `phase-10-current-state-and-contract-alignment`
- Plan status: `selected`
- Plan ref: `docs/plan/agent-operation/six-mode-prompt-routing-agent-architecture/00-roadmap.md`
- Phase revision: `3`
- Owner: `six-mode-routing-and-agent-architecture-owners`
- Predecessor phase: `none`
- Successor phase: `phase-20-per-prompt-report-only-shadow-integration`
- Canonical state ref: `.collab/memory/six-mode-prompt-routing-agent-architecture/phase-10/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Bind the current repository state, research, runtime gap, routing ownership,
metrics, and agent-review correction into one coherent report-only contract
before any prompt-runtime change.

Revision 2 aligns the owner-directed runtime hold with the governing phase
state machine and closes review-derived gaps in read-only routing eligibility,
acceptance/integration separation, runtime-capacity declarations, and required
observability metrics.

Revision 3 binds every reviewer to an exact, unique owner identity; prevents
reviewer identities from aliasing candidate, acceptance, or integration owners;
and adds explicit digest-mismatch regression coverage.

## Entry Gate

- repository, worktree, branch, HEAD, tree, dirty digest, and integration target
  are captured;
- worktree settlement permits exactly one current writer and preserves the
  existing agent-review candidate;
- all review workers and terminal resources are settled before mutation;
- six-mode, routing, responsibility, prompt, admission, observability, and
  assurance owner sources are revision-bound;
- primary external sources have applicability limits and no runtime authority.

## Inputs And Evidence

- selected base `a0e017ada9b394e244872f3674f4a65e10e5bcc2`;
- current six-mode catalogs, pre-route governance, instruction admission,
  responsibility governance, prompt-engineering contract, and runtime source;
- the preserved uncommitted agent-review candidate at the entry dirty digest;
- two independent read-only review reports used as non-authoritative fan-in
  input because their Orca `worker_done` receipts were rejected;
- Google SRE autonomy/guardrail and launch/configuration sources, NIST AI RMF,
  and existing local primary-source research.

## Owned Scope

- add the every-prompt routing rule to root `AGENTS.md`;
- publish the current project routing, responsibility, authority, phase, and
  observability reference;
- correct agent-review execution-purpose vocabulary, execution-mode/review-mode
  separation, canonical join requirements, metric bundle, and central fitness;
- extend the common metric catalog with bounded routing observations;
- publish this roadmap and the exact Phase 20/30 contracts.

## Non-Scope

- effective prompt-route changes, runtime admission enforcement, external
  effects, source-control delivery, or control activation;
- changing public package names, root workspaces, or module boundaries;
- treating the current agent-review candidate or review reports as accepted;
- storing prompt bodies, transcripts, private reasoning, secrets, credentials,
  absolute local paths, or runtime handles in tracked artifacts.

## Allowed Task Kinds

- `research`: compare current owner sources and runtime behavior;
- `architecture_authoring`: create the roadmap, reference, root routing rule,
  metric vocabulary, and bounded cross-contract correction;
- `independent_validation`: review one exact candidate without repair;
- `bounded_correction`: repair one changed schema, semantic, link, or fixture
  fingerprint;
- `transition_only`: record acceptance, settlement, and successor selection.

## Execution Contract

Use one coordinator writer for the settlement-approved paths. Preserve the
existing candidate and make only review-derived cross-contract corrections.
Bind every validation run to the resulting dirty manifest; an immutable
candidate commit/tree and independent acceptance are still required for phase
transition.

## Observation

Observe source/catalog digests, exact dirty paths, review finding disposition,
purpose/mode/pattern vocabulary parity, required routing dimensions, join and
metric coverage, validation results, candidate identity, reviewer identity,
integration state, and per-resource settlement.

## Completion Contract

- root instructions require six-mode assessment for every prompt and explicitly
  separate routing from authority/admission;
- the reference maps all six modes to goals, escalation facts, compatible
  patterns, owners, gates, and metrics;
- agent-review records distinguish `executionMode` from `reviewMode`, use only
  canonical purposes, bind exact observability contracts, and require the
  canonical acceptance/delivery/settlement joins and pattern metric bundle;
- reviewer bindings use unique owner identities separated from candidate,
  acceptance, and integration owners;
- focused tests reject each corrected cross-contract failure;
- central fitness invokes the agent-review checker tests and examples;
- Phase 20 has an exact module-owned, report-only implementation slice.

Worker completion or checker success alone does not satisfy this contract.

## Stop Conditions

Stop on dirty ownership drift, source/catalog divergence, authority widening,
schema compatibility ambiguity, incorrect canonical vocabulary, wrong-tree
validation, unavailable exact candidate identity, or exhausted retry limits.

## HITL Conditions

Require HITL for an effective-route or enforcement change, public contract
break, destructive recovery, sensitive-data exception, acceptance-owner
conflict, or exhausted phase rejection policy.

## Worker Settlement

Every review Task, Dispatch, worker terminal, and replacement attempt must be
released or explicitly retained before transition. A rejected completion
receipt is a lifecycle failure even when its text can be used as
non-authoritative review input.

## Validation

```sh
node artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/test_check_agent_review_architecture.cjs
node artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/check_agent_review_architecture.cjs --pretty artifacts/loop-architecture/package/agent-review-architecture-contract/examples/multi-lens-review.example.json
node artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/check_agent_review_architecture.cjs --pretty artifacts/loop-architecture/package/agent-review-architecture-contract/examples/panel-quorum.example.json
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agent-loop/operation/agent-review --strict
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agent-loop/operation/agent-review --strict
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/test_check_operational_observation.py
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/check_phase_plan_documents.py docs/plan/agent-operation/six-mode-prompt-routing-agent-architecture
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/reference/operations/six-mode-prompt-routing-agent-architecture.md --strict
git diff --check
npm run fitness
```

## Retry And Replan

Permit one bounded correction for each changed cross-contract, schema, metric,
link, or fitness fingerprint. Two identical rejections close that fingerprint;
three phase rejections require a revised phase and HITL.

## Blocked External Policy

Record an unavailable source, owner, adapter, or validator with its owner,
locator, failure digest, and wake condition. Unchanged evidence creates no
equivalent Task. A changed digest permits reassessment, not acceptance.

## Transition And Successor

Advance Phase 10 only to `accepted` from a digest-bound transition that
references the plan and phase digests, immutable candidate commit/tree,
independent validation, integration disposition, and complete resource
settlement. The current owner-directed hold defers Phase 10 completion and keeps
Phase 20 `planned`. A later explicit release must complete Phase 10 and make the
exact Phase 20 revision `ready` in the same governing transition; only then may
Phase 20 be selected or executed.

## Rollback

Preserve the entry checkpoint and existing candidate. Revert only the Phase 10
owned correction as one unit, never unrelated work or history. Rerun every
invalidated cross-contract and link check after recovery.

## Evidence

Durable evidence consists of this roadmap, the project reference, corrected
agent-review contract and fixtures, metric catalog, focused checks, immutable
candidate identity, independent review, and transition receipt. Mutable state
stays under the canonical state ref.

## Outputs

- current roadmap and phase contracts;
- root every-prompt routing protocol;
- six-mode project reference and metric vocabulary;
- corrected report-only agent-review candidate;
- exact Phase 20 implementation contract;
- Phase 10 acceptance transition or typed blocker/replan record.
