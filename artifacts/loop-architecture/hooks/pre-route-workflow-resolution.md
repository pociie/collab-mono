# Pre-Route Workflow Resolution Hook

## Purpose

Use this hook before writing or executing a loop plan when the work would benefit
from explicit agent architecture, parallel review, root-cause discovery, or
report-only workflow evidence.

The hook helps workers avoid the failure mode where a simple loop plan lists
steps but does not explain why a failure happened, which roles should inspect it,
which work can run in parallel, or what evidence must be synthesized before the
next slice.

## When To Use

Use this hook when:

- a plan asks for agent architecture selection;
- work includes parallelizable review or remediation;
- failures repeat without a clear owner;
- token use or execution time is important;
- source evidence spans multiple modules or artifacts;
- validation must distinguish root cause from symptom;
- a plan will be reused by another worker.

Do not use it to force agent architecture into a small one-step change.

## Inputs

- latest user request;
- current plan or prompt evidence;
- context loop package entry document;
- relevant source files, tests, and artifacts;
- common loop architecture docs;
- project-specific harness vocabulary or examples when available;
- source-control state when the work will commit or push.

## Steps

1. Identify the loop or workflow boundary.
2. Extract phase candidates from the source evidence.
3. Detect the evidence signal for each phase.
4. Select primary and nested patterns using
   [Pre-Route Workflow Resolution](../core/pre-route-workflow-resolution.md).
5. Assign roles only when each role has a distinct output contract.
6. Select execution mode using
   [Execution Provenance Governance](../core/execution-provenance-governance.md)
   when the pattern needs workers, subagents, or coordinator-owned provenance.
7. Define communication policies, including fan-out, aggregation, disagreement,
   and final synthesis rules.
8. Define dispatch waves and artifact materialization requirements when the
   selected pattern uses role-based execution.
9. Bind hooks, skills, and tool grants.
10. Select improvement dimensions: root-cause discovery, token use, speed,
    quality, governance safety, or reusability.
11. Add validation refs and stop conditions.
12. Mark findings report-only unless lifecycle hardening already accepted a hard
    gate.

## Output Report

Record:

- selected loop or plan;
- source evidence consulted;
- extracted phase refs;
- pattern selection table;
- roles and output contracts;
- selected execution mode;
- dispatch wave plan;
- provenance requirements;
- communication policy;
- fan-out/fan-in gate;
- execution matrix contract;
- improvement dimensions and measurement refs;
- report-only findings;
- blockers or stop conditions;
- next slice.

## Improvement Questions

Ask these before approving the plan shape:

- Which failure could a linear plan miss?
- Which role is responsible for identifying the root cause?
- Which work can run in parallel without sharing mutable state?
- What is the synthesis contract after parallel work?
- Which execution mode proves the selected pattern actually ran?
- Which dispatch waves can proceed in parallel?
- Where will worker or subagent output be materialized?
- Which fan-in report records the execution matrix?
- Which evidence can be packaged once to reduce repeated token use?
- Which checks prove quality instead of only completion?
- Which findings must stay report-only?
- What would have to happen before a report-only finding becomes a hard gate?

## Warnings

Report these warnings without blocking by default:

- agent roles without distinct output contracts;
- missing fan-in or aggregation policy;
- missing execution mode for role-based execution;
- missing provenance requirements for selected roles;
- subagent or worker output without a materialized artifact;
- phase pattern selected from a phase name instead of evidence signal;
- no token or speed strategy for large evidence sets;
- validation that does not map finding to owner;
- report-only finding treated as a hard gate;
- tool grant broader than the phase output requires.

## Stop Conditions

Stop and request a model-change or governance proposal if:

- a public route/runtime/socket contract must change;
- report-only evidence is being promoted to an enforcement gate;
- ownership is ambiguous after role assignment;
- a tool grant widens project or framework policy;
- a phase depends on hidden memory instead of evidence refs;
- fan-out work has no fan-in synthesis contract.
- role-based execution has no execution mode, dispatch wave plan, or provenance
  requirement.
