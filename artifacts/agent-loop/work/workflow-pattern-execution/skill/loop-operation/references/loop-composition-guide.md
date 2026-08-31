# Loop Composition Guide

## Purpose

This guide explains how common loop architecture, context-specific loop packages, and skills are combined during work.

Before composition, resolve the reusable package's framework, team, or
personal scope through
[Loop Scope Hierarchy Governance](../../../../../../knowledge/architecture/loop-scope-hierarchy-governance.md).
Scope selects the parent policy and narrowing envelope; it does not select the
six-mode route, workflow pattern, agent count, or effect authority.

## Composition Order

Use this priority order:

1. Latest user request.
2. Common framework scope and exact parent policy.
3. Context-specific team loop package entry document.
4. Optional identity-free personal template and runtime narrowing.
5. Local skills and capability bindings from the selected packages.
6. Discovered source evidence.
7. Historical plans or supporting notes.

The latest user request may narrow or redirect the loop.
It should not silently override hard guardrails without explicit approval.

## Common Documents

Common loop documents provide mechanics:

- [Loop Governance Management](../../../../../management/loop-governance-management/governance.md)
- [Governance-Managed Loop Inspection Workflow](../../../../../../workflows/loop-assurance/governance-managed-loop-inspection/workflow.json)
- [Plan Execution Efficiency Governance](../../../../../document/plan-execution-readiness/plan-execution-efficiency-governance.md)
  when a plan must be bounded and cost-reviewed before execution.
- [Pre-Route Workflow Resolution](../../../../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md) when the
  loop plan needs agent architecture, parallel review, root-cause discovery, or
  token/speed/quality improvement evidence.

They should not contain context-specific architecture rules.

## Context Package Documents

Context package documents specialize loop mechanics for a work context.

They may define:

- context boundary;
- local guaranteed references;
- refactor, planning, testing, or execution guardrails;
- local skill selection;
- local reporting expectations.

They should not store transient current task status.

## Skill Selection

Choose skills by the current work:

- loop operation skill for continuing, auditing, or updating loops;
- loop plan generation skill for repeatable plan creation;
- loop skill improvement skill for improving skills from loop evidence;
- skill extraction skill for turning repeated behavior into a reusable skill;
- context package skills for domain, structure, test, or implementation support.

Use the minimal skill set that covers the request.

## Agent Workflow Composition

When a plan needs agent architecture, do not start by assigning agents. First
review execution readiness, then compose evidence:

1. Separate the roadmap from one bounded active slice.
2. Establish baseline, context capsules, validation ladder, evidence strategy,
   tool readiness, and advisory budgets.
3. Identify the loop or workflow boundary.
4. Extract phase candidates from the current plan, prompt, source, package, or
   validation evidence.
5. Detect whether each phase is ordered handoff, independent review,
   capability-specific branching, produce/validate/revise, dynamic worker
   assignment, or multi-level ownership.
6. Select the smallest architecture pattern that fits the evidence.
7. Compare the required topology with registered loops. Reuse full coverage;
   compose distinct partial coverage; create a dynamic-loop blueprint only for
   a named remaining gap.
8. Bind roles only when each role has a distinct output contract and can use a
   bounded context capsule.
9. Resolve the selected roles through
   [Agent Configuration Governance](../../../../../../agents/spec/agent-configuration-governance.md). Freeze
   project and loop-local profile sources, coordinator mode, authority,
   delegation, validators, integration owner, user-selection narrowing and
   human gates.
10. Define communication, fan-in, validation, stop conditions, and report-only
    findings before implementation.
11. Bind the selected or inferred pattern stack through
    [Slice Delivery And Observability Governance](../../../../session-slice-delivery/slice-delivery-observability-governance.md)
    before commit or completion claims.
12. Materialize sanitized dynamic blueprints and execution evidence through
    [Runtime Artifact Governance](../../../../../../loop-architecture/spec/runtime-artifact-governance.md), while keeping
    mutable assignments and claims in runtime memory.
13. After settlement, apply the Composition Improvement Review and record
    separate loop, agent, and skill dispositions.

The composition report should state how the selected architecture improves the
current work. Use concrete dimensions such as root-cause discovery, token use,
speed, quality, governance safety, and reusability.

Parallelism is not automatically an improvement. Record whether it shortens the
critical path after duplicated context, mutable-resource contention, and fan-in
cost are considered.

## Conflict Resolution

When guidance conflicts:

1. Ask whether the conflict is due to the latest user request.
2. Prefer context-specific guardrails over common loop suggestions.
3. Prefer common loop mechanics over ad hoc behavior.
4. Treat missing evidence as a reason to pause or audit, not to guess.
5. If a public boundary or model change is required, stop and explain.

## Composition Report

When a composed loop is used, report:

- which context package was used;
- which common loop document was used;
- which skills were used;
- which source evidence was discovered;
- which pre-route workflow pattern was selected when agent architecture was
  part of the plan;
- which agent composition, bindings, coordinator mode and integration owner
  resolved the selected roles;
- which reusable loops were reused, which coverage gap justified a dynamic
  loop or agent, and where its validated blueprint was materialized;
- which post-completion reuse, improvement, task-specific retention, or
  promotion disposition was recorded for loops, agents, and skills;
- which token, speed, quality, or root-cause improvement was targeted;
- which rule decided the next action.
