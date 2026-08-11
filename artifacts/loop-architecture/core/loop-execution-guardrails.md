# Loop Execution Guardrails

## Purpose

This document records reusable guardrails for any documented work loop.
It is intentionally not tied to a specific module, bounded context, framework, or refactor target.

Use module-specific governance documents for domain ownership rules, public contract rules, import rules, or architecture constraints that belong to one workstream.

## Scope

These guardrails apply when a loop is operated from markdown plans, skills, checklists, work orders, or current/next documents.

They answer:

- how to start from evidence;
- how to choose a safe slice;
- when to stop and ask for a model change;
- how to validate and report progress;
- when to improve the loop skill or planning documents.

They do not define module-specific architecture constraints.

## Universal Guardrails

### 1. Start From Current Evidence

Before acting, identify the current loop evidence:

- canonical boundary or purpose document;
- operating/current/next document;
- checklist, roadmap, work order, or proposal when relevant;
- latest user request;
- current source or test evidence when code changes are requested.

Do not rely only on prior conversation memory.

### 2. Classify The Request

Classify the request as one of:

- status audit;
- next-slice planning;
- slice execution;
- document update;
- validation or evidence review;
- skill improvement;
- model-change pause.

If the request is ambiguous, perform a status audit before choosing implementation work.

### 3. Choose One Slice

A loop slice should change one kind of thing:

- one decision;
- one projection;
- one compatibility wrapper;
- one validation rule;
- one document role;
- one skill improvement;
- one governance check.

Do not combine broad redesign, file movement, validation rewrite, and behavior change in the same slice.

Use [Plan Execution Efficiency Governance](plan-execution-efficiency-governance.md)
when the selected source is a multi-phase roadmap, when execution cost is
material, or when roles, validation matrices, or external tools are proposed.
Derive a compact active-slice contract before implementation.

### 4. Stop On Boundary Uncertainty

Stop implementation when the current evidence does not explain how to proceed without changing the loop model, public expectation, or ownership boundary.

When stopping, write a concise model-change note:

- what failed;
- why the current loop cannot express it;
- what concept or boundary must change;
- what compatibility impact is expected;
- what the first safe slice would be after approval.

### 5. Validate Before Completion

Do not mark a slice complete unless validation evidence exists or the work is explicitly documentation-only.

Validation evidence may include:

- focused tests;
- typecheck or build;
- structure or governance checks;
- search checks;
- skill shape checks;
- script smoke tests.

If validation cannot run, record why and keep the residual risk visible.

Select validation as a ladder from focused behavior to owner boundary,
integration, and final acceptance. After a correction, rerun the smallest scope
invalidated by the change and escalate when shared contracts, fixtures,
configuration, or harness behavior changed.

### 6. Update The Right Document

Update the document that matches the role of the change:

- operating document for current execution status;
- current document for accepted direction;
- next document for immediate next slice;
- checklist for repeatable checks;
- work order for target queues;
- roadmap for phase ordering;
- proposal for model-change pauses;
- skill for stable reusable behavior.

Do not create another plan document when an existing document role fits.

### 7. Improve Skills From Repeated Evidence

If the same mistake, skipped step, validation gap, or repeated explanation appears across loop runs, treat it as a skill improvement candidate.

Do not promote temporary loop status into a skill.
Extract only stable reusable behavior, hook protocols, validation checks, or scripts.

### 8. Preflight Expensive Execution

Before dispatch or implementation, establish the relevant baseline, mutable
resource ownership, tool capability, runner semantics, context capsules,
evidence strategy, and advisory revision budget. Existing failures must be
corrected separately, explicitly ratcheted, or treated as a stop condition.

Do not discover systemic formatting, environment, or completion-capability
failures only at the final gate when a cheap smoke check can expose them.

### 9. Ask Instead Of Expanding Missing-Intent Discovery

At phase entry, load the selected plan/current record, exact work order or
profile, owner boundary, Git state, and focused validation once. If that bounded
pass cannot resolve a choice that changes behavior, scope, compatibility,
authority, acceptance criteria, or the next phase, ask the user directly.

- Publish one consolidated question with known facts, the missing decision, why
  it matters, a recommended choice, material alternatives, and resume action.
- Do not dispatch an auditor, create another context capsule, add a plan, or
  broaden source discovery to infer the user's intent.
- After the response, resume the same phase and recheck only the fields changed
  by that response.
- Cheap deterministic repository facts may be inspected; speculative cause
  discovery is not a substitute for a required human decision.

### 10. Preserve Monotonic Phase Progress

A completed phase is terminal unless the user reopens it or a material
invalidation ref proves its accepted output is no longer usable. When the
roadmap declares a successor, select it directly and do not run a successor
audit. When no successor is declared, ask the user rather than generating and
reviewing candidate phases recursively.

## Completion Criteria

A loop action is complete when:

- the request classification is clear;
- one slice or explicit pause is recorded;
- an expensive slice has a recorded readiness decision and preflight evidence;
- the correct document or skill was updated;
- validation evidence or validation limitation is recorded;
- the next slice or blocker is named.
