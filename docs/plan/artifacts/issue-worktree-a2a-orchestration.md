# Issue, Worktree, And A2A Orchestration Plan

## Plan Status

- selected for the 2026-08-11 Issue 42 / PR 57 integration slice;
- objective: make issue-driven parallel work, mid-flight objective change,
  semantic fan-in, tool neutrality, terminology, and reusable agent/loop
  extraction consistent and auditable;
- control strength: governance and report-only contracts in this PR; runtime
  mutation remains in separately authorized follow-up issues;
- integration target: `main` through PR 57;
- integration owner: PR 57 branch owner.

This plan is active only for the stated slice. Other documents under
`docs/plan/**` remain planning history unless separately selected.

## Baseline Findings

Existing architecture already separates GitHub durable intent, Orca execution,
Git contributions, external effects, worktree isolation, active-work impact,
semantic contribution reconciliation, reusable profiles, and provider-neutral
model selection. The missing seams were:

1. no revision-bound A2A delivery/acknowledgement/convergence contract after an
   active-work impact decision;
2. no common vocabulary and anti-corruption mapping across GitHub, Orca, Git,
   work sessions, agents, workers, tasks, and artifacts;
3. no uniform external-tool adapter and necessary procedural-extension gate;
4. no end-to-end reusable loop for issue priority through worktrees and PR;
5. semantic work tracking did not bind contribution decisions to objective
   revision, change receipts, agent profile, adapter, extension, and sources;
6. runtime implementations for reliable objective-change delivery and
   evidence-based profile promotion are not yet present.

## Work-Item Priority

Priority is derived from dependency and effect readiness, not issue number,
label, or open/closed status.

| Priority              | Work                                                                                                 | Reason                                                                          | Delivery        |
| --------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | --------------- |
| P0                    | PR 57 governance convergence                                                                         | Defines language and contracts required by later runtime work                   | this PR         |
| P0                    | preserve Issue 42 semantic contributions                                                             | Prevents patch-conflict or “already present” decisions from losing intent       | this PR         |
| P1                    | [#58 objective-change transport/runtime adapter](https://github.com/pociie/collab-mono/issues/58)    | Required before A2A can move from report-only evidence to reliable operation    | follow-up issue |
| P1                    | [#59 reusable agent/loop observation and promotion](https://github.com/pociie/collab-mono/issues/59) | Required before profiles can be recommended or spawned from Run evidence safely | follow-up issue |
| P1                    | #46 and #48 live binding / stale metadata                                                            | Supplies authoritative runtime identity and lifecycle evidence                  | existing issues |
| P2                    | #47 and #49 shadow coverage / retention                                                              | Depends on trustworthy binding and policy                                       | existing issues |
| P3                    | #50 bounded enforcement                                                                              | Depends on #46–#49 and a fresh HITL decision                                    | existing issue  |
| separate product lane | #51–#56 Work History and integration slices                                                          | Follow their declared granular dependencies and gates                           | existing issues |

Opening, linking, or ranking an issue does not authorize dispatch, source
integration, runtime mutation, external effect, or merge.

## Phase And Parallelism Plan

### Phase 0 — Freeze And Reconcile Baseline

- inspect the integration worktree, target branch, PR, open issues, current
  Run/Task/Dispatch state, related worktrees, and prior reconciliation packet;
- freeze objective revision, target HEAD, governing refs, write ownership,
  semantic conflict domains, and validation capacity;
- run shared-worktree preflight before source writing.

Gate: one clean integration owner and no unowned overlap.

### Phase 1 — Parallel Read-Only Audits

Run up to four isolated review lanes with no source-write authority:

| Lane                  | Output                                                                 | Conflict domain             |
| --------------------- | ---------------------------------------------------------------------- | --------------------------- |
| issue/A2A operations  | priority, dependencies, architecture-pattern propagation, runtime gaps | distributed coordination    |
| ubiquitous language   | canonical terms, ambiguity, aliases, provider mappings                 | contracts and documentation |
| tool neutrality       | port/adapter boundary and procedural-extension criteria                | integration architecture    |
| agent/loop extraction | promotion, spawn, provenance, privacy, drift                           | reusable configuration      |

Gate: every lane reports accepted, rejected, and unresolved findings; the
coordinator releases its worker before acknowledging completion. Review
parallelism must not exceed synthesis capacity.

### Phase 2 — Single-Owner Contract Synthesis

- add distributed coordination, ubiquitous language, tool integration, and
  extraction governance;
- add objective-change and tool-adapter machine-readable contracts;
- add one reusable issue-worktree orchestration loop;
- add coordinator and semantic-integration reviewer profiles;
- update semantic reconciliation operating context and project routing;
- retain provider-specific commands only in adapter-specific operation notes.

Gate: one canonical term per concept, no duplicated decision authority, and no
raw executable command inside declarative manifests.

### Phase 3 — Runtime Gap Routing

Compare identified runtime gaps with #45–#56. Update an existing issue when its
scope and acceptance already cover the gap; otherwise create the smallest
bounded follow-up issue with dependencies, non-scope, report-only first slice,
authority, fixtures, rollback, and promotion boundary.

No runtime code is implied by creating an issue. A later implementation must
select that issue and rerun readiness.

The audit created #58 and #59. A separate generic procedural-extension runtime
issue was intentionally not created: this slice selects no procedural
extension, and the immediate message and observation capabilities are bounded
by those two issues. Create another issue only when a concrete unsupported
capability and its deterministic boundary are known.

## Parallel Audit Synthesis

The four review-only lanes completed against an isolated baseline. Their
findings were reconciled as follows:

- accepted: objective-change delivery needs exact binding, idempotent receipts,
  acknowledgement, per-pattern convergence, and dependent fences; routed to
  #58;
- accepted: reusable extraction needs version, owner, drift, retirement,
  privacy-safe provenance, a digest-bound spawn receipt, and stronger promotion
  evidence; routed to #59 and the candidate-profile contracts;
- accepted: `.collab/session` wording was stale. `.collab/memory` is canonical,
  while direct writes remain forbidden to the evidence-reuse loop; the profile
  field now has a canonical replacement and tested legacy read compatibility;
- accepted: provider/tool capabilities need composition-bound manifests,
  default-deny unknown behavior, and procedural-extension limits;
- narrowed: provider names are valid inside adapter instructions, catalogs,
  exact evidence, and compatibility notes. A repository-wide name removal would
  erase useful anti-corruption mappings and was not selected;
- rejected as environment-specific: the composition checker dependency was
  reported unavailable in one audit checkout, but the integration checkout ran
  its baseline and tests successfully;
- classified as in-progress rather than omitted: the audit observed the new
  files as dirty and absent from PR 57 before integration. The final commit and
  PR-head check are the closure evidence;
- retained as runtime evidence: injected worker completion capabilities were
  invalid after delayed terminal startup, so completion messages were rejected
  by Orca even though the audits finished. The coordinator preserved results,
  settled Tasks explicitly, and stopped only the exact owned terminals. This
  reinforces #46/#48 and #58 rather than manufacturing successful delivery.

The history sample contained many unlinked or nominally in-progress worktrees;
counts and comments were therefore treated as discovery evidence, not
acceptance or promotion authority.

### Phase 4 — Validate And Publish

- run objective-change checker tests and the canonical example;
- run semantic reconciliation tests and canonical PR packet;
- validate JSON/YAML/Markdown formatting and links;
- run agent composition, loop architecture, registry, root typecheck, and
  governance fitness in blast-radius order;
- inspect the staged diff and semantic packet;
- commit intentionally, push the existing PR branch, and update PR 57 with
  implementation, validation, new issue refs, and remaining boundaries.

Gate: no unresolved contribution is relabeled ready and no report-only contract
is described as activated runtime behavior.

## Objective-Change Operational Rule

The accepted order is:

```text
requirement change
  -> freeze active baseline
  -> owner impact acknowledgements
  -> fresh HITL decision when material
  -> publish next objective/plan revision
  -> deliver revision-bound messages
  -> acknowledge impact per assignment
  -> apply checkpoint/replan/fence through owning lifecycle
  -> prove convergence
  -> renew readiness and dispatch
```

Delivery is idempotent and at-least-once. Missing, stale, unknown, rejected, or
escalated acknowledgement fences only the dependent slice. It does not erase
independent accepted work. Architecture-pattern rules are defined in
`distributed-work-coordination-governance.md`.

## Tool And Expression Policy

Declarative structures are the default for stable closed contracts, schemas,
state vocabularies, assignments, manifests, and receipts. A procedural
extension is allowed only for dynamic discovery, negotiation, bounded control,
conditional recovery, streaming, or provider variance that cannot be modeled
without embedding code in data. It must stay behind a named capability port,
declare deterministic input/output boundaries and authority, and fail closed.

This preserves expressive implementation freedom inside the accepted goal,
scope, safety, ownership, and effect envelope. The architecture governs
boundaries and observable outcomes, not every internal reasoning step.

## Research Applied

- [Stop Using /init for AGENTS.md](https://addyosmani.com/blog/agents-md/): root
  context is a small routing layer; recurring friction belongs in scoped docs,
  hooks, and fitness checks.
- [Agentic Autonomy Levels](https://addyosmani.com/blog/agentic-autonomy-levels/):
  agency and orchestration are separate; parallel source work uses isolated
  worktrees and explicit verification.
- [Cognitive Parallel](https://addyosmani.com/blog/cognitive-parallel-agents/)
  and [Coding Agents Manager](https://addyosmani.com/blog/coding-agents-manager/):
  human integration/review capacity bounds concurrency.
- [What Makes a Good Spec](https://addyosmani.com/blog/good-spec/): bounded
  specification, read-only planning, clear ownership, definition of done, and
  phase validation precede implementation.
- [Agent Harness Engineering](https://addyosmani.com/blog/agent-harness-engineering/):
  recurring failures should become context, hooks, sandbox, feedback, and
  recovery mechanics.

## Completion Evidence

Completion requires committed contract and documentation refs, checker/test
receipts, audit worker receipts, created or updated runtime issue refs, PR 57
head and body evidence, a clean integration worktree, and a semantic
reconciliation packet that records the current objective and coordination
context. External runtime activation, issue enforcement, automatic worker
mutation, and PR merge remain outside this slice.
