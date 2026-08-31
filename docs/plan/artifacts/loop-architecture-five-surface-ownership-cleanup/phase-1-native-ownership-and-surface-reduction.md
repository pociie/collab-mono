# Phase 1 — Native Ownership And Five-Surface Reduction

## Status

- Plan status: `completed`
- Execution scope: one bounded structural phase
- Authority effect: none
- Runtime effect: none

## Objective

Align `artifacts/loop-architecture/{core,hooks,scripts,lifecycle,skill}` with
the responsibility model in
`docs/architecture/loop-architecture-artifact-composition.md`.

## Decisions

1. `core` retains only genuine framework composition, routing, responsibility,
   scope, and reusable/runtime boundary semantics. Functional governance moves
   to the matching native Loop, Agent, Gate, or spec unit.
2. `hooks` retains only actual lifecycle timing protocols. Compatibility
   routers are removed after active consumers point to the semantic owner or
   an actual Hook.
3. Do not create a framework-wide inspection Loop. Source-package checks belong
   to `agent-loop/spec`, documentation checks belong to the documentation
   surface, and Skill/registry checks belong to the reusable-artifact
   lifecycle. The existing exact-target inspection Loop may consume those
   source-owned results without acquiring their meaning.
4. reusable Loop package lifecycle belongs to the
   `reusable-artifact-capability-lifecycle` improvement Loop.
5. plan generation belongs to the plan-execution-readiness document Loop;
   Skill extraction and Skill improvement belong to the reusable-artifact
   lifecycle Loop. Only the bounded framework-wide Loop operation Skill
   remains under Loop Architecture.

## Execution Composition

Execution order is a Workflow responsibility. The existing
`artifacts/workflows/loop-assurance/governance-managed-loop-inspection/workflow.json`
owns the order from governance-baseline resolution to one exact-target
inspection. Repository fitness may invoke that Workflow or its native
Checkers, but it must not become a second semantic or ordering owner.

The broad `loop-architecture-framework-inspection` candidate, its Gate, and its
Workflow were withdrawn. Framework-wide coverage is obtained by applying the
exact-target Workflow to an explicit target set and preserving each native
Checker result; it is not modeled as one Loop responsibility.

## Completion Criteria

- every moved responsibility has one native source owner;
- no active source consumer uses a removed core, compatibility Hook, root
  script, lifecycle, or moved Skill path;
- actual Hook protocols remain bindable and compatibility routers are absent;
- the exact-target assurance Workflow and all affected native artifact-family
  checks pass;
- focused links, formatting, Python/Node tests, typecheck, and repository
  fitness are run and attributed; and
- the architecture document records the final retained surfaces and any
  remaining external drift.

## Rollback And Stop

Stop on an unresolved semantic owner, broken active consumer without a native
replacement, loss of negative-case behavior, or a generated projection being
the only asserted owner. Rollback is the inverse path migration for the
bounded unit; do not restore retired package ownership.

## Execution Record

### Final Surface Disposition

| Selected surface | Final disposition                                                                                                                                                                |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core/**`        | Removed the three duplicate universal governance routers. Retained framework semantics and domain documents whose unique requirement parity is not yet proven at a native owner. |
| `hooks/**`       | Removed compatibility routers. Retained only the README and seven actual timing protocols.                                                                                       |
| `scripts/**`     | Removed the root command and compatibility layer. Shape, documentation, Skill/registry, and functional checks now live with native owners.                                       |
| `lifecycle/**`   | Removed the root surface. Reusable Loop package lifecycle now belongs to `reusable-artifact-capability-lifecycle`.                                                               |
| `skill/**`       | Retained only `loop-operation`. Moved plan generation to plan-execution-readiness and Skill extraction/improvement to the reusable-artifact lifecycle.                           |

No framework-wide inspection Loop, Gate, or Workflow remains. Assurance of a
set of Loops is expressed as repeated exact-target instances of
`governance-managed-loop-inspection`; the Workflow graph is the only owner of
the management-to-inspection execution order.

### Consumer And Projection Closure

- Active source references to the removed core, root lifecycle, and root
  script paths were migrated to their native owners and exact Workflow.
- Old paths inside current historical-candidate projections remain Git-history
  observations, not live consumers or compatibility authority.
- Documentation-surface, reusable-artifact inventory, portfolio, and semantic
  graph projections were rebuilt and passed parity immediately after source
  migration. A later concurrent removal of the out-of-scope
  `artifacts/loop-architecture/registry/**` tree prevents claiming current
  repository-wide projection closure; this phase does not restore or overwrite
  that external deletion.

### Validation

Passed focused validation includes:

- Loop Architecture, management, inspection, design, knowledge, reference,
  and composition-document link checks;
- Workflow Composition v2 validation and six Workflow tests;
- Agent Composition validation across 38 Loops and 68 project profiles;
- Agent Loop v2 validation and four negative/positive specification tests;
- four management baseline tests and four exact-target inspection tests;
- documentation-surface, reusable inventory, registry, portfolio, semantic
  graph, and architecture-domain coverage checks; and
- repository TypeScript typecheck from the wider refactor validation run.

The repository-wide fitness entrypoint was run. Remaining failures outside
this phase are the concurrently reorganized harness, GitHub handoff/reference,
six-mode evaluation/follow-up, HITL custody, and the subsequently removed
registry projection surface. They do not justify restoring root script,
lifecycle, Hook-router, or duplicate core ownership. Projection parity passed
before the external registry deletion and is now explicitly unresolved rather
than hidden by recreating deleted files.
