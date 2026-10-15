# Runtime Artifact Governance

## Purpose

This governance separates reusable source, mutable runtime state, generated
execution artifacts, and preserved history when loops and agents are composed
for one task.

It defines where task-specific loop/agent blueprints and sanitized outputs live
and how they close. It does not grant execution authority, install a runtime
adapter, accept outputs, publish artifacts, or perform automatic promotion of
reusable components.

## Five Artifact Identities

| Identity                            | Canonical location                                            | Lifecycle                                          | Authority effect                      |
| ----------------------------------- | ------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------- |
| reusable loop/agent/skill/knowledge | `artifacts/**`                                                | versioned source lifecycle                         | none until selected and bound         |
| task-specific dynamic blueprint     | `.collab/artifacts/<work>/<run>/{loops,agents}/**`            | tracked, validated, expired/revised/quarantined    | none                                  |
| mutable runtime assignment/state    | `.collab/memory/**`                                           | active, resumable, settled, archived               | only through owning runtime contracts |
| runtime-private generated output    | `.collab/runtime/<work>/<run>/{deliverables,tmp}/**`          | private, delivered/expired/quarantined             | none                                  |
| generated execution evidence        | `.collab/artifacts/<work>/<run>/**`                           | tracked, materialized, validated, settled/retained | none                                  |

`.collab/archive/**` remains namespaced preservation rather than active state or
a run artifact bundle. Retired singular artifact roots are not compatibility
surfaces and must not receive any new output. In particular,
`.collab.artifact/**` is never a private-output fallback.

## Output Disposition Before Materialization

Before a filesystem-producing action, bind the output's content class, purpose,
retention class, target root, and repository-relative target path. Unknown or
conflicting disposition is a non-compensatory privacy/filesystem blocker.

Use these closed placements:

- user deliverables or temporary working files that contain personal data,
  secrets, or other runtime-private content go under
  `.collab/runtime/<work>/<run>/deliverables/**` or
  `.collab/runtime/<work>/<run>/tmp/**` respectively;
- mutable assignment, callback, claim, retry, and provider state goes under
  `.collab/memory/**`; this root is not a user-deliverable directory;
- only sanitized immutable execution evidence goes under
  `.collab/artifacts/<work>/<run>/**`;
- only reviewed reusable source goes under `artifacts/**`; and
- an external delivery target requires its own capability, authority, and
  effect decision rather than a local path substitution.

The declared target class and path must agree. A path under
`.collab.artifact/**`, an absolute path, a traversal path, an unscoped
`.collab/runtime/**` or `.collab/artifacts/**` path, or a private deliverable
declared as tracked evidence must fail closed before materialization.

## Bundle Boundary

One bundle owns immutable, sanitized material for one work/run identity:

- dynamic loop and agent blueprints;
- reusable component selection and coverage-gap evidence;
- assignment projections that omit live/replayable identity;
- agent outputs and fan-in summaries;
- validation and acceptance references;
- lifecycle/resource settlement;
- composition improvement and promotion review.

The bundle may reference `.collab/memory` through opaque, digest-bound refs. It
must not become a fallback state store, replay approvals, rehydrate a session,
or claim current ownership.

Each bundle also owns a sanitized execution trace. It binds the selected
workflow revision to explicit branch and worktree topology, then binds every
agent assignment to one loop, one reusable/dynamic agent identity, one
worktree/branch pair, one mutable-state reference, and its artifact paths.
Non-agent orchestration outputs bind to named workflow activities. Artifact
paths, branch names, card state, or Orca lineage never substitute for these
links, and live worker/session handles remain only in `.collab/memory`.

The trace also binds one `work-execution-binding/v1`: an opaque originating
session/turn and instruction digest, the reuse-first loop/agent decision, exact
assignment and execution surface, delivery owner and target, and the callback
policy. Callback resolution remains runtime-private; only its opaque ref and
sanitized delivery receipt may enter the tracked bundle.

## Orthogonal Views

Every material composition records these views independently:

1. origin and reuse disposition;
2. responsibility and output ownership;
3. authority and explicit non-authority;
4. workflow topology and bounded termination;
5. execution surface and worktree isolation;
6. knowledge, instructions, and model bounds;
7. evidence role, validation independence, and acceptance owner;
8. privacy, sensitivity, retention, and publication eligibility;
9. recovery, settlement, and resource release;
10. improvement, extraction, and promotion disposition.

Do not infer one view from another. `dynamic` does not imply broad authority;
`reusable` does not imply current applicability; `completed` does not imply
settled; and `retained` does not imply active.

## Materialization Flow

```text
accepted objective and runtime preflight
  -> reusable inventory and gap resolution
  -> validated dynamic blueprint when required
  -> mutable assignment under .collab/memory
  -> classify output content, purpose, retention, target root, and target path
  -> create private deliverables or temporary files under .collab/runtime when required
  -> execution and sanitized evidence projection
  -> workflow/branch/worktree/loop/agent provenance projection
  -> materialize new .collab/artifacts bundle without overwrite
  -> validate content, origin, privacy, and digests
  -> settle worktree/session/resources separately
  -> composition improvement review
  -> expire/retain/archive or propose report-only promotion
```

Materialization is append/new-root only. A settled bundle is immutable. A
correction creates a revised blueprint or successor bundle and links the prior
digest; it does not silently rewrite accepted evidence.

## Privacy And Instruction Boundary

Tracked bundles must not contain raw prompt bodies, transcripts, private reasoning,
credentials, replayable approvals, mutable provider handles, personal data, or
absolute user paths. Material model instructions remain runtime-private and are
reconstructable only from source refs/digests governed by the
Prompt Engineering Contract.

Runtime-private output is not tracked evidence. It may contain the minimum
personal or otherwise private content required for the requested deliverable,
but it must bind purpose and retention, remain under the scoped
`.collab/runtime` root, and be expired or quarantined through the owning runtime
lifecycle. A sanitized projection may be created under `.collab/artifacts` only
as a distinct artifact after content validation; renaming or copying the raw
file does not make it sanitized.

Removing the broad `.collab/` Git ignore rule does not make mutable runtime
state publishable. `.collab/memory/**` remains private by default through its
nested allowlist; only a reviewed, sanitized, source-namespaced
`.collab/memory/shared/**` projection is eligible for version control.
`.collab/session/**`, runtime/cache roots, and unreviewed archives remain
ignored. A shared projection remains non-authoritative and is distinct from a
validated artifact bundle.

Sanitization is a declared and validated constraint, not proof that arbitrary
content is safe to publish. Public publication requires its own owner,
capability, review, and effect receipt.

## Completion And Improvement

A bundle may be `completed` only with output and validation refs. It may be
`settled` only when required resources have per-resource terminal settlement
and no active resource contradicts closure.

Every completed or settled bundle applies the
[Composition Improvement Review Hook](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/reusable-artifact-improvement-governance.md).
The review compares observed behavior with current reusable loops, agents, and
skills, then records `reuse_existing`, `improve_existing`,
`promotion_candidate`, `retain_task_specific`, or `no_candidate` separately.

Promotion stays report-only until the evidence threshold, independent
validation, owner acceptance, versioning, migration, and rollback requirements
in [Agent And Loop Extraction Governance](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/agent-loop-extraction-governance.md)
are satisfied.

## Failure And Recovery

- Missing or invalid blueprint: do not materialize or dispatch it.
- Missing, unknown, conflicting, or path-inconsistent output disposition: do
  not create the file; return the unresolved content/retention/filesystem fact.
- Target resolves under `.collab.artifact/**`: stop; choose a current canonical
  root instead of treating the retired root as private storage.
- Output contains prohibited content: quarantine the candidate; do not publish
  or copy it into reusable source.
- Partial materialization: discard only the validated temporary directory and
  retry into a new root.
- Lifecycle contradiction: keep the bundle open and reconcile the owning
  runtime/worktree ledgers.
- Changed objective or governing digest: revise the blueprint/assignment and
  create successor evidence.
- Repeated unchanged rejection or blocker: stop equivalent attempts and route
  to replan or human decision.

## Adoption

The common schema and checker are report-only. Hard runtime enforcement needs
shadow evidence, false-positive review, runtime adapter parity, recovery and
rollback behavior, owner acceptance, and an explicit lifecycle transition.

## Related Contracts

- [Runtime Artifact Bundle Contract](../../agent-loop/spec/runtime-artifact-bundle/contract.md)
- [Dynamic Loop Composition Contract](../../agent-loop/spec/dynamic-loop-composition/contract.md)
- [Dynamic Agent Composition Contract](../../agents/spec/dynamic-agent-composition/contract.md)
- [Runtime Work Session Governance](../../agent-loop/work/session-handoff-resume/runtime-work-session-governance.md)
- [Working Memory Governance](../../agent-loop/execution-preparation/working-memory/governance.md)
- [Worktree Lifecycle Governance](../../agent-loop/work/shared-worktree-coordination/worktree-lifecycle-governance.md)
