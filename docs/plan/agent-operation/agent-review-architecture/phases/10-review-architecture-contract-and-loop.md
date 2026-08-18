# Phase 10: Review Architecture Contract And Loop

- Phase ID: `phase-10-review-architecture-contract-and-loop`
- Plan status: `selected`
- Plan ref: `docs/plan/agent-operation/agent-review-architecture/00-roadmap.md`
- Phase revision: `5`
- Owner: `loop-architecture-and-agent-review-owners`
- Predecessor phase: `none`
- Successor phase: `phase-20-runtime-calibration-and-control-disposition`
- Canonical state ref: `.collab/memory/agent-review-architecture/phase-10/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Turn the existing distributed review capabilities into one reusable,
provider-neutral selection contract and one specific-purpose report-only loop.

Revision 2 was a bounded correction of the initial candidate. The common
`expert_pool` pattern selects one specialist and cannot represent a panel whose
members all execute. The corrected candidate uses `fan_out_fan_in` for quorum,
makes specialist selection optional and evidenced, and strengthens immutable
subject, independence, correlation, quorum and runtime-capacity bindings.

Revision 3 separates the six-mode `executionMode` from the review-specific
`reviewMode`, binds common-pattern compatibility and exact observability
contract digests, requires canonical acceptance joins and the common pattern
metric bundle, and installs these checks in central governance fitness.

Revision 4 aligns the owner-directed runtime hold with the governing phase
state machine and closes review-derived gaps in read-only routing eligibility,
acceptance/integration separation, worker concurrency, and the complete common
review metric bundle.

Revision 5 binds every reviewer to an exact, unique owner identity; prevents
reviewer identities from aliasing candidate, acceptance, or integration owners;
and adds explicit digest-mismatch regression coverage.

## Entry Gate

- repository, branch, worktree, HEAD, tree, dirty digest, and integration
  target are captured;
- worktree settlement permits the current writer and shared-worktree preflight
  permits exactly one writer;
- workflow/loop/agent responsibility, reviewer profile, competence,
  assurance, prompt, and observability owner sources are revision-bound;
- external pattern evidence is primary or owner-authored and has explicit
  applicability limits.

## Inputs And Evidence

- selected base `a0e017ada9b394e244872f3674f4a65e10e5bcc2`;
- reusable agent profiles, authority map, 14 loop manifests, and their review
  bindings at that base;
- common workflow-pattern, runtime-artifact, observability, competence, and
  assurance contracts;
- OpenAI, Anthropic, Google ADK, NIST, and primary evaluation research observed
  on 2026-08-17;
- settlement and preflight reports under the canonical runtime boundary.

## Owned Scope

- publish a project-purpose review architecture comparison and gap analysis;
- define a closed report-only `agent-review-architecture/v1` selection record;
- add deterministic schema, semantic checks, example, and regression tests;
- add a reusable `artifacts/agent-loop/operation/agent-review/` package and
  loop-operation skill;
- route the package through loop and knowledge indexes;
- define Phase 20 pilot, calibration, observability, and promotion evidence.

## Non-Scope

- live reviewer appointment, external authority issuance, source repair,
  candidate acceptance, integration, PR review, risk acceptance, or control
  activation;
- renaming existing profiles or outputs;
- replacing reviewer-competence, assurance-authority, assurance-transition,
  workflow-pattern observation, or runtime-settlement contracts;
- storing live assignments, prompts, transcripts, credentials, private
  reasoning, or provider handles in tracked artifacts.

## Allowed Task Kinds

- `research`: collect and compare local and primary external evidence;
- `architecture_authoring`: create the bounded knowledge, contract, loop, and
  skill candidate;
- `implementation`: add deterministic report-only checks and fixtures;
- `independent_validation`: review one immutable candidate without repair;
- `bounded_correction`: repair one changed schema, semantic, link, or fixture
  fingerprint;
- `transition_only`: record acceptance, settlement, and successor selection.

## Execution Contract

Use one writer for the exact plan, reference, common contract, loop package,
skill, and registry paths. Bind every attempt to this phase id/revision, base
HEAD/tree, write set, governing digests, and stable failure fingerprint. The
writer may run validation but cannot independently accept its own candidate.

## Observation

Observe source inventory and counts, execution-mode and review-mode selection, exact changed
paths, contract digest, checker and test outcomes, loop/profile mapping parity,
link and fitness results, candidate commit/tree, validator identity,
integration disposition, and per-resource settlement.

## Completion Contract

- the research page distinguishes supported patterns, tradeoffs, reuse
  boundaries, operating gaps, and unknowns;
- the contract rejects self-mutation, missing candidate identity, unbounded
  evaluator loops, invalid fan-in, missing model-backed prompt contracts, and
  assurance without competence/authority/transition refs;
- panel quorum uses fan-out/fan-in and rejects bare expert-pool topology,
  invalid participation/threshold/veto policy, or a missing human owner;
- exact candidate, policy, evidence-bundle and rubric-set digests are required;
- multi-reviewer plans require unique reviewer owners and output artifacts,
  downstream-owner separation, per-reviewer correlation evidence and one
  correlation matrix;
- worker-backed plans require capability, capacity, timeout, bounded-context,
  partial-completion and cost policy;
- the candidate record cannot claim independently validated status;
- execution and review modes are distinct, and every selected common pattern is
  compatible with the execution mode;
- observability contract digests, canonical acceptance joins, and the full
  common pattern metric bundle are required;
- the loop reuses existing project profiles and common architecture patterns;
- runtime evidence, findings, acceptance, integration, and settlement remain
  separate;
- focused checks and repository fitness pass at one exact candidate;
- an independent reviewer accepts the exact candidate and all resources settle.

Worker completion or checker success alone does not satisfy this contract.

## Stop Conditions

Stop on authority widening, profile/output rename pressure, duplicate contract
ownership, missing exact candidate identity, an unbounded correction loop,
unknown correlation or reviewer ownership, unsupported checker runtime,
contract drift, dirty-path conflict, or exhausted retry/rejection limits.

## HITL Conditions

Require HITL for a breaking compatibility choice, authority-policy change,
strict-control proposal, debate/quorum default, privacy exception, residual
risk acceptance, or unresolved owner conflict.

## Worker Settlement

Do not transition while the current attempt, worker, terminal, release,
candidate, validator, integration, or projection state is live, pending,
unknown, or divergent. Classify retained and other-phase resources separately;
never use Run-wide totals as this phase's settlement state.

## Validation

Bind results to the exact candidate commit/tree and run:

```sh
node artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/test_check_agent_review_architecture.cjs
node artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/check_agent_review_architecture.cjs --pretty artifacts/loop-architecture/package/agent-review-architecture-contract/examples/multi-lens-review.example.json
node artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/check_agent_review_architecture.cjs --pretty artifacts/loop-architecture/package/agent-review-architecture-contract/examples/panel-quorum.example.json
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agent-loop/operation/agent-review --strict
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agent-loop/operation/agent-review --strict
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/agent-loop/operation/agent-review --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/loop-architecture/package/agent-review-architecture-contract --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/reference/operations/agent-review-architecture.md --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/agent-operation/agent-review-architecture --strict
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/check_phase_plan_documents.py docs/plan/agent-operation/agent-review-architecture
npm run fitness
```

## Retry And Replan

Allow one correction for each changed schema, semantic, fixture, mapping, or
link fingerprint. Two identical rejections close that fingerprint. Three total
rejections require a revised phase and HITL rather than another equivalent
task.

## Blocked External Policy

Record an unavailable source, runtime, dependency, or owner decision with
owner, locator, blocker digest, and wake condition. An unchanged digest creates
no new task. A changed digest permits one reassessment, not automatic
acceptance.

## Transition And Successor

Advance Phase 10 only to `accepted` from a digest-bound transition that
references the plan and phase digests, immutable candidate commit/tree,
independent validation, integration disposition, and complete resource
settlement. The owner-directed runtime-calibration hold defers completion. A
later explicit release must complete Phase 10 and make the exact Phase 20
revision `ready` in the same governing transition; until then Phase 20 remains
`planned` and unselected.

## Rollback

Preserve the candidate and evidence, supersede this revision, and remove the
contract, loop, skill, and routes as one unit if rejected. Do not change
existing reviewer profiles or assurance records during rollback.

## Evidence

Durable evidence includes the research claim/source table, inventory method,
multi-lens and panel contract examples and digests, checker/tests, loop/skill checks, composition and
fitness outputs, candidate commit/tree, independent review, integration, and
transition receipts. Mutable execution facts remain under the canonical state
ref.

## Outputs

- agent-review architecture knowledge page and index route;
- report-only architecture contract, schema, checker, tests, and examples;
- reusable agent-review loop package, skill, and registry routes;
- exact validation candidate and independent review handoff;
- Phase 10 acceptance transition or explicit replan/blocker record.
