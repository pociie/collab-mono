# Active Work Change Impact Human Operational View Plan

## Status And Role

- Status: `active_bounded_correction`
- Document role: `execution_plan`
- Exact follow-up correction base: `711d28d945f22356f7c3aab7efbbd82ec0dd4a32`
- Exact follow-up correction base tree: `cb98e73de5686dd77597e9b6f0ef6ea63281e729`
- Control strength: `report_only`
- Output relationship: deterministic one-way projection of the canonical
  active-work change-impact packet

This plan is selected for the bounded human-view implementation task. After
delivery it remains planning history; it never becomes current operational
state.

## Selected Safety Correction

Independent validation rejected three invariants in the initial projection.
This correction closes only semantic content smuggling through syntactically
safe refs, incomplete freshness coverage appearing fresh, and decision-receipt
effect-scope widening. The canonical machine schema, evaluator, and tests
remain unchanged.

Semantic validation and strict schema validation now share one case- and
separator-independent deny policy across every rendered opaque slot, including
separators inserted between letters. Freshness requires all five invalidation
dimensions and binds the four canonical dimensions to packet values. Decision
receipts use exact per-decision eligible-follow-up allowlists, preserve every
non-authority effect, grant no effect for defer/reject, and keep owner transfer
as intent only.

Independent validation rejected candidate
`711d28d945f22356f7c3aab7efbbd82ec0dd4a32` only for residual opaque-secret
references: `sk-proj-opaque`, `token:opaque`, `private:data`, and
`evidence:private` were accepted and rendered. This follow-up extends the same
shared policy with generic token/private markers and an explicit `sk-proj`
secret-key prefix rule. It does not claim independent acceptance.

## Problem

The canonical JSON Schema, evaluator, result, and contract correctly fail
closed, but their machine vocabulary is expensive for a human operator to scan.
Copying that data into a hand-maintained dashboard would create a second mutable
truth. Rendering unchecked prose would also risk exposing terminal transcripts,
secrets, or misleading positive action language after source drift.

## Target

Add a closed human-view envelope and deterministic renderer that:

- contains exactly one canonical machine packet without changing its semantics;
- imports and runs the existing evaluator;
- shows Korean/English labels in the fixed order Current state, Why it matters,
  Decisions needed, Next actions, Ownership, Evidence, Sources, History;
- derives status and freshness with safety-first, fail-closed precedence;
- validates source provenance, decision bindings, expiry, invalidation, and
  supersession;
- suppresses positive action language when state is stale, unknown, blocking,
  held, or superseded;
- never reverse-parses Markdown and never treats `docs/plan/**` as current
  operations;
- emits stdout suitable for
  `.collab.artifact/active-work-change-impact/<digest>/human-view.md` without
  committing generated runtime output.

## Ownership And Exact Allowlist

The task owns only:

- this plan and its paired delivery document;
- `human-view/README.md` and `human-view/source-ledger.md`;
- the new human-view schema, renderer, tests, illustrative fixture, and golden;
- package-local `loop.yaml`, governance structure, skill, and impact protocol.

The existing machine schema, evaluator and tests, common contract/hook, nine
fenced shared paths, package manifests, Runtime/Gateway/Orca source, and every
other worktree are excluded.

## Active Slice, Non-Scope, Dependencies, And Baseline

The selected correction slice is the dispatched allowlist, with the smallest
necessary renderer, schema, tests, fixture/golden, durable protocol, and paired
plan/delivery subset. Its sole owner is this dispatched writer; synthesis,
correction, validation evidence, and the single commit stay with that owner.

Non-scope is explicit: no canonical machine-contract change, shared workflow
integration, package registration, runtime activation, generated output commit,
or mutation outside this worktree. Follow-up entry depends on rejected
candidate commit `711d28d945f22356f7c3aab7efbbd82ec0dd4a32` and its clean exact
tree `cb98e73de5686dd77597e9b6f0ef6ea63281e729`. Preflight confirmed both
before correction; the earlier `4d9875fd003db2d417285239951582d17f8891df`
implementation base remains history only.

## Context Budget And Evidence Strategy

The bounded context capsule consists of the selected plan/readiness/delivery,
canonical schema/evaluator/tests, common contract/hook, loop manifest,
governance structure, skill, and impact protocol. No unrelated Issue 42 runtime
history or hidden reasoning is loaded into the projection.

The canonical evidence strategy keeps the machine packet as the single source
for one review attempt. Source observations and decision receipts are bound
metadata; Markdown is a generated summary view. Validation output, commit, and
tree are delivery evidence only and are not copied into reusable defaults.

## Tool Readiness And Retry Policy

Tool readiness requires Python 3, the standard-library test runner, in-memory
compile, an available strict AJV 8.17.1 toolchain, repository loop checkers,
Prettier, Git, and the live Orca completion capability. The baseline smoke tests
confirmed the existing 21 tests and package checkers are executable.

Retry policy is bounded: after a focused failure, correct only the invalidated
allowlisted artifact and rerun the failed-focused check plus any dependent
level. A schema/renderer change invalidates new tests, AJV, package, format, and
diff checks. A package-doc change invalidates skill/link/package/fitness and
format checks. Baseline or canonical-contract drift is not a retry; stop and
revalidate the task scope.

## Data And Authority Model

`canonicalPacket` is machine truth for this review attempt. `sourceRecords`
record source kind, authority class, observation time and revision, optional
current revision, invalidation keys, collector and supersession. A decision
receipt must bind packet, request, target, assignment set and governing contract
and must state both eligible follow-up effects and retained non-authority.
History is append-only safe refs.

The renderer may classify and explain. It cannot modify Git, files, workers,
Tasks, gates, ownership, integration, security, migration, destructive, or
production state.

## Status And Freshness

Operational status precedence is:

1. `safety_blocked`
2. `revalidation_required`
3. `resolving_ownership`
4. `awaiting_owner_acknowledgements`
5. `awaiting_human_decision`
6. `held_by_human`
7. `approved_pending_effects`
8. `ready_for_successor`
9. `superseded`

Explicit supersession suppresses the two positive states without outranking a
blocking state. Freshness is one of `FRESH`, `STALE_TARGET`,
`STALE_ASSIGNMENTS`, `STALE_REQUEST`, `STALE_CONTRACT`,
`SOURCE_STATE_CHANGED`, or `UNKNOWN_FRESHNESS`. Every non-fresh value displays
`재검증 전 실행 금지 / Do not act before revalidation`.

## Safety And Redaction

The schema has no raw content field. Only safe opaque refs, strict timestamps,
enumerations, repository-relative paths, conflict domains, digests, and commits
may be rendered. Change-request summary, terminal output, secrets, hidden
reasoning, and arbitrary strings are never printed. Invalid input returns a
nonzero status without echoing the rejected value.

## Validation Ladder

1. Existing 21 machine contract/CLI tests.
2. New human-view tests for mapping exhaustiveness, fixed headings, golden
   determinism, binding, precedence, drift, suppression, redaction, and
   source/history separation.
3. In-memory Python compile and strict JSON Schema/AJV valid and adversarial
   fixtures.
4. Package, skill, link, architecture, package-loop, fitness, and readiness
   checks applicable to this unregistered package.
5. Supported-file Prettier, `git diff --check`, exact allowlist, single commit,
   and clean-tree verification.

## Stop Conditions

Stop rather than broaden scope if implementation requires changing canonical
machine semantics, common contract/hook, a fenced shared path, package manifest,
runtime source, or another worktree. Stop if a safe deterministic projection
cannot be produced without arbitrary raw content.

## Rollback

The slice is one commit containing only new projection artifacts and
package-local references. Reverting that commit removes the view while leaving
the canonical machine contract and evaluator unchanged.

## Completion Criteria

- only the necessary paths inside the dispatched correction allowlist are changed;
- the canonical schema, evaluator, tests, common contract/hook, shared paths,
  manifests, and runtime sources have no diff;
- existing and new tests, compile, strict AJV, package, skill, link,
  architecture, package-loop fitness, readiness, format, and diff checks pass;
- delivery evidence contains exact counts and deferred integration;
- exactly one commit is created, the worktree is clean, and one `worker_done`
  report contains commit, tree, files, and checks.
