# Phase 1 — Lifecycle Report And Operator View

- Phase ID: `local-worktree-lifecycle-report`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/local-worktree-operation/00-roadmap.md`
- Phase revision: `1`
- Owner: `owner:shared-worktree-coordination`
- Predecessor phase: `local-worktree-capability-baseline`
- Successor phase: `local-worktree-admission-settlement-projection`
- Canonical state ref: `.collab/memory/plans/local-worktree-operation/phase-1.json`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Implement a deterministic, read-only report that joins Git and Orca inventory,
canonical lifecycle evidence, and optional GitHub delivery observations into
authority-separated worktree rows and next-action groups.

## Entry Gate

- accepted Phase 0 transition and exact contract/schema digests;
- fresh worktree preflight with one implementation writer;
- installed Git/Orca capability smoke and declared optional GitHub fallback;
- fixture ownership and generated-output policy are explicit.

## Inputs And Evidence

Use the accepted Phase 0 transition, frozen schema/contract digests, exact Git
and Orca capability observations, optional GitHub adapter policy, declared
fixtures, and a clean worktree preflight receipt.

## Execution Readiness

- Active slice: deterministic read-only inventory/report implementation;
  currently not selected.
- Owner: one shared-worktree package writer; reviewer and integration owner are
  independent.
- Non-scope: Git/Orca/GitHub mutation, product UI, cleanup, hard gates, and
  agent-architecture changes.
- Dependencies: accepted Phase 0 transition, frozen schema/contracts, exact
  base, and package write claim.
- Preflight baseline: capture exact worktree/HEAD/tree, dirty digest, contract
  digests, claims, and generated-output policy before writing.
- Context budget: phase contract, normalized field catalog, relevant fixtures,
  and package owner docs; historical reports stay coordinator-local.
- Evidence strategy: fixture inputs are canonical; JSON/Markdown reports are
  deterministic projections with digests.
- Tool readiness: smoke-test Git porcelain and Orca JSON parsing; optional
  GitHub failure must return typed unknown.
- Retry policy: rerun failed-only unit/package checks after a changed fix;
  repeated or false-safe fingerprints require replan.
- Completion criteria: use the completion contract below and require
  independent validation plus scoped integration.

## Owned Scope

- package-local schema, report script, tests, fixtures, and README updates under
  `artifacts/agent-loop/operation/shared-worktree-coordination/**`;
- sanitized examples under the package or `.collab/artifacts/**`;
- no Orca/Git/GitHub mutations and no application/UI source.

## Non-Scope

Exclude provider mutation, product UI, cleanup, hard gates, runtime authority,
and agent-architecture changes.

## Allowed Task Kinds

Allow one report/schema implementation Task, focused fixture validation, and
read-only independent review after the writer checkpoint and release.

## Execution Contract

1. Parse stable Git porcelain and normalized Orca JSON through adapters.
2. Join exact identities without persisting absolute paths or handles.
3. Represent missing axes as typed `unknown` with freshness.
4. Derive report-only next-action classes and reason codes.
5. Render bounded JSON and Markdown views with no private runtime content.
6. Add adversarial fixtures for dirty attribution, wrong base, stale card,
   provider absence, contribution reachability, and retirement denial.

Every attempt carries this phase ID/revision, exact write and semantic-domain
claims, stable work/retry fingerprint, generated-output policy, and declared
validation. Worker terminal and release state remain canonical runtime facts.

## Observation

Capture adapter revisions, input/output digests, freshness per axis, unknown and
reason codes, changed paths, validation, candidate commit/tree, blocker digest,
and every phase-owned resource disposition.

## Completion Contract

- deterministic fixtures produce stable report digests;
- no report output claims mutation, acceptance, settlement, or retirement;
- every false-safe fixture is denied or unknown;
- provider absence degrades only provider-dependent fields;
- tests, package checks, loop checks, and fitness pass on the exact candidate.

## Stop Conditions

Stop for ownership overlap, target/contract drift, raw sensitive output,
unstable normalization, false-safe ownership/retirement, or undeclared writes.

## HITL Conditions

Require HITL for scope/authority widening, destructive cleanup, a public schema
change, unresolved false-safe decision, or ambiguous integration target.

## Worker Settlement

Transition only when implementation and review resources are released or
explicitly retained with owner/wake condition. Unknown or stale metadata blocks
transition; unrelated phase resources are not projected into this phase.

## Validation

The validation ladder for this phase is:

```sh
python3 -m unittest discover \
  -s artifacts/agent-loop/operation/shared-worktree-coordination/scripts \
  -p 'test_*.py'
python3 artifacts/loop-architecture/scripts/check_loop_package.py \
  artifacts/agent-loop/operation/shared-worktree-coordination --strict
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
npm run fitness
git diff --check
```

## Retry And Replan

Retry one failed-only fixture/check scope after a changed implementation. Two
equivalent failures or any false-safe ownership/retirement result stop for
replan or HITL.

## Blocked External Policy

Orca/GitHub unavailability is owned by the adapter/provider owner and contained
as unknown unless exact evidence is required. Wake only on a changed capability
or provider fingerprint; do not create an equivalent polling/retry loop.

## Transition And Successor

After independent acceptance, scoped integration, and settlement, the
transition owner may select `local-worktree-admission-settlement-projection`.

## Rollback

Revert the additive reporter/schema/tests; no stored runtime migration or
worktree cleanup is permitted.

## Evidence

Preserve exact candidate commit/tree, fixture matrix, deterministic report
digests, validation logs, independent decision, integration, and settlement.

## Outputs

Produce a validated package-local schema/reporter/fixtures, sanitized views,
candidate/integration evidence, and a transition record. Readiness remains in
the [plan readiness record](../../../../../.collab/artifacts/plan-readiness/local-worktree-operation/review.md).
