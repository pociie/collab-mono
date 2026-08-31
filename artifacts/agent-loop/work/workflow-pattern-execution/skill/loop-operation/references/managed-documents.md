# Loop Managed Documents

Use this reference to classify markdown planning documents in a long-running work loop. The categories were extracted from the `resources/plan/agent-runtime` loop, but they are intentionally generic. Do not require `.svg` files for this skill unless the user explicitly asks for diagram work.

## First Pass: Inventory The Loop

Start by listing markdown files in the requested plan directory.

Classify each file by role, not by filename alone. Useful signals:

- title words: `responsibility`, `boundary`, `interface`, `operating`, `current`, `next`, `roadmap`, `checklist`, `work-order`, `proposal`, `behavior-preserving`, `application-structure`, `modeling`;
- sections: `Purpose`, `Source Material`, `Required References`, `Public Contract`, `Compatibility Boundary`, `Target`, `Stop Conditions`, `Validation`, `Completion Criteria`;
- update language: current slice, next slice, status, blocked, completed, work order, baseline, validation evidence.

## Canonical Document Roles

### Boundary Document

Purpose:

- Defines what the module/workstream owns and must not own.
- Defines externally visible use cases or capabilities.
- Defines public contracts and non-responsibilities.

Use when:

- confirming whether a slice belongs in the loop;
- checking ownership before implementation;
- resolving conflicts between older plan documents.

Agent-runtime example:

- `agent-runtime-responsibility-boundary.md`

### Interface Or Modeling Rule Document

Purpose:

- Defines code patterns, collaboration interfaces, aggregate/policy/service/factory rules, or architecture vocabulary.
- Explains how implementation should look once the loop advances.

Use when:

- deciding whether behavior belongs in domain, application, adapter, composition, or governance;
- judging whether a planned change violates the loop's modeling rules.

Agent-runtime example:

- `agent-runtime-domain-collaboration-interface-draft.md`

### Operating Plan

Purpose:

- Primary running document for repeated execution.
- Records the active slice, operating rules, status, stop conditions, and validation criteria.

Use when:

- continuing an interrupted loop;
- updating status after a slice;
- deciding whether to implement or pause.

Agent-runtime example:

- `agent-runtime-domain-collaboration-refactor-operating-plan.md`

### Current Plan

Purpose:

- Captures the currently accepted direction and working assumptions.
- Connects boundary, interface rules, target state, and implementation workflow.

Use when:

- confirming the current design direction before code changes;
- aligning old plans with the latest accepted direction.

Agent-runtime example:

- `agent-runtime-domain-collaboration-refactor-current-plan.md`

### Next Plan

Purpose:

- Names the immediate next pass or next slice.
- Keeps the loop from re-discovering the next step on every turn.

Use when:

- the user says continue, next, proceed, or asks what remains.

Agent-runtime example:

- `agent-runtime-domain-collaboration-refactor-next-plan.md`

### Roadmap

Purpose:

- Orders phases across the whole loop.
- Separates near-term slice execution from long-running milestones.

Use when:

- a slice could affect phase order;
- the user asks how the entire loop reaches the goal.

Agent-runtime example:

- `agent-runtime-domain-collaboration-refactor-execution-roadmap.md`

### Checklist

Purpose:

- Turns the plan into repeatable before/during/after checks.
- Tracks completion evidence and validation requirements.

Use when:

- validating whether a slice is complete;
- auditing whether the loop was fully followed.

Agent-runtime example:

- `agent-runtime-domain-collaboration-refactor-execution-checklist.md`

### Work Order

Purpose:

- Converts the loop goal into concrete classification surfaces, target files, and execution order.
- Helps choose one slice from many possible candidates.

Use when:

- starting implementation;
- deciding which current source files to inspect.

Agent-runtime example:

- `agent-runtime-domain-collaboration-refactor-work-order.md`

### Model-Change Proposal

Purpose:

- Captures a stop condition that prevents safe behavior-preserving implementation.
- Explains the model change required before code should continue.

Use when:

- public contracts must change;
- ownership boundaries are insufficient;
- the current aggregate/module/model cannot express the required collaboration;
- validation reveals current behavior conflicts with the planned model.

Agent-runtime example:

- `agent-runtime-collaboration-root-model-change-proposal.md`

### Specialized Supporting Plans

Purpose:

- Elaborate a narrower concern, such as application structure, behavior preservation, bounded contexts, CLI/DIP, or runtime driver migration.

Use when:

- the active slice touches that concern.

Agent-runtime examples:

- `agent-runtime-application-structure-refactor-plan.md`
- `agent-runtime-behavior-preserving-domain-refactor-plan.md`
- `agent-runtime-domain-modeling-refactor-plan.md`
- `agent-runtime-bounded-context-refactor-execution-plan.md`
- `runtime-execution-driver-refactor.md`
- `agent-runtime-cli-dip-refactor.md`

## Document Precedence

When documents conflict, use this order:

1. Latest explicit user request.
2. Boundary document.
3. Interface/modeling rule document.
4. Operating plan.
5. Current plan.
6. Next plan.
7. Checklist and work order.
8. Roadmap.
9. Specialized supporting plans.
10. Older drafts, starts, working notes, or superseded plans.

Never let an older draft override an accepted boundary or the current user request.

## Update Rules

- Update the operating plan when the loop's active execution status changes.
- Update the current plan when accepted direction changes but no model-change proposal is needed.
- Update the next plan when the immediate next slice changes.
- Update the checklist when a repeatable verification item is added or completed.
- Update the work order when the classification surface or slice queue changes.
- Update the roadmap only when phase ordering or milestone structure changes.
- Create or update a model-change proposal only when implementation must pause.
- Avoid creating new plan files when a managed document already fits the update.

## Shared Publication Rule

When an agent updates a tracked document used by other agents, follow
[Shared Document Publication Governance](../../../../../document/documentation-surface/shared-document-publication-governance.md).
Write the revision in the assignment-private workspace, validate it, and
publish a digest-bound handoff. Only the selected publication owner may acquire
the target claim and materialize the accepted revision.

`cp` is used only from the accepted private draft into a uniquely named
temporary sibling in the target directory. Verify the draft, temporary, and
expected target digests, then use same-filesystem rename to replace the target.
Never run direct `cp <draft> <shared-target>`, never edit `.collab/memory`
projections, and never infer publication or commit authority from a worker
completion message.

Use a compact publication intent instead of a full preparation packet for one
existing role and target with known ownership and checks. Escalate to full
readiness when the role, boundary, authority, trust boundary, hard gate, or
runtime capability changes.

## Status Language

Use concrete status language:

- `pending`: identified but not started.
- `in_progress`: actively being changed.
- `completed`: validation evidence exists, or documentation-only completion is explicitly stated.
- `blocked`: a stop condition or missing external decision prevents progress.
- `superseded`: another managed document now owns the same loop.

Do not mark a slice `completed` merely because a plan exists.
