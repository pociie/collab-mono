# Reusable Loop Package Lifecycle

> Native owner: `reusable-artifact-capability-lifecycle`. This source lifecycle
> is an improvement Loop responsibility, not a Loop Architecture root lifecycle.

## Purpose

This document owns only the source lifecycle of a reusable Loop package. It
does not own generated-plan readiness, phase transition, runtime work-session
state, dynamic Loop or Agent execution, runtime artifacts, delivery, or
settlement.

## 1. Candidate

A Loop package is a candidate when repeated same-purpose work needs stable
governance, local guardrails, recurring capability selection, consistent
validation, reusable reporting, and protection from repeated mistakes.

Do not create a reusable Loop for one-off task state. Keep the candidate
report-only until its purpose, owner, scope, inputs, outputs, and reuse boundary
are evidenced.

## 2. Draft Or Pilot

A draft or pilot has enough repeated evidence to test one reusable package
shape. It includes:

- package entry and `loop.yaml`;
- purpose, exclusions, primary requirements, and Loop-local Workflow;
- framework, team, or personal scope binding with exact owner and parent, or a
  typed unresolved entry;
- Agent Architecture and Agent-profile or dynamic-Agent refs;
- Gate definitions and exact bindings;
- capability, Contract/Checker, and runtime-evidence contract refs;
- initial validation, fallback, and lifecycle policy.

Checks remain report-only unless separately promoted by an accepted hardening
decision.

## 3. Operating

A Loop package is operating only when accepted consumers use the same versioned
source responsibility for same-purpose work. During operation:

- use current source and external evidence;
- resolve parent-to-child scope and freeze authority, effect, budget, privacy,
  and retention ceilings before runtime selection;
- keep assignment, Task, Run, session, and mutable capability state outside
  reusable source;
- record repeated failures as improvement candidates;
- update local Skills when reusable behavior changes;
- update governance, manifests, checkers, and migration evidence when artifact
  responsibilities change.

Source presence, a valid schema, or a generated inventory row does not prove
operating adoption.

## 4. Improving

Improve a Loop when evidence shows repeated user corrections, skipped
validation, stale links, duplicate Loop or plan creation, missing local Skill
guidance, unclear governance/guardrail separation, or a persistent composition
gap.

Also reassess scope when the durable owner, parent, component set, capability
trust, privacy boundary, or upward aggregation policy changes. A scope change
does not move runtime state into source or grant a lifecycle transition.

Use reusable artifact assessment and composition-improvement evidence. An
improvement finding is not self-acceptance or promotion authority.

## 5. Hardening

Promote a report-only check to a stronger control only after:

- the rule and protected invariant are stable;
- current violations and false-positive risk are understood;
- the Loop owner and separate control owner accept the transition;
- compatibility, migration, rollback, and operational evidence exist;
- the exact Gate binding and activation boundary are recorded.

Hardening one checker does not promote the whole Loop.

## 6. Merging

Merge Loop packages only when they support the same purpose, share governance
and capabilities, differ only historically or nominally, and one package can
express the other without losing requirements, guardrails, consumers, or
rollback.

The merge requires one successor identity, consumer migration, negative-case
parity, and removal of dual semantic ownership.

## 7. Deprecated

A deprecated Loop remains readable for bounded compatibility but is not the
default owner for new composition. Record:

- exact successor and version;
- affected consumers and migration window;
- retained compatibility surface;
- unsupported new uses;
- rollback and retirement entry conditions.

Deprecation does not mean that runtime consumers have migrated.

## 8. Retired

Retire a Loop only when the work context no longer exists, an accepted broader
package supersedes it, it contains only history, or it cannot be used without
unavailable external context—and consumer, recreation, readback, and settlement
closure are proven.

Remove or archive the retired package according to its accepted disposition and
regenerate navigation projections. Zero discovered references alone is not
retirement authority.

## Other Lifecycle Owners

Use these owners instead of adding their state machines here:

- generated-plan readiness and phase realization:
  [Harness Phase Contract](../../../work/issue-worktree-orchestration/harness-phase/contract.md) and
  [Plan Execution Efficiency Governance](../../../document/plan-execution-readiness/plan-execution-efficiency-governance.md);
- phase acceptance and successor opening:
  [Phase Acceptance Gate Governance](../../../../gates/phase-acceptance/phase-acceptance-gate-governance.md);
- runtime work sessions, checkpoints, handoff, recovery, and close:
  [Runtime Work Session Governance](../../../work/session-handoff-resume/runtime-work-session-governance.md);
- dynamic Loop and Agent blueprints:
  [Dynamic Loop Composition](../../../spec/dynamic-loop-composition/contract.md)
  and
  [Dynamic Agent Composition](../../../../agents/spec/dynamic-agent-composition/contract.md);
- generated bundles and promotion evidence:
  [Runtime Artifact Bundle Contract](../../../spec/runtime-artifact-bundle/contract.md)
  and [Runtime Artifact Governance](../../../../loop-architecture/spec/runtime-artifact-governance.md);
- delivery and resource convergence:
  [Slice Delivery And Observability Governance](../../../work/session-slice-delivery/slice-delivery-observability-governance.md)
  and
  [Runtime Operation Convergence Contract](../../../observation/post-completion-reconciliation/runtime-operation-convergence-contract.md).

These references are routing boundaries, not imported lifecycle states. Their
records grant no authority to this reusable source lifecycle.
