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
- routing-policy catalog ref/digest, selected objective revision, and normalized
  routing facts when the request is broader than direct communication.

## Steps

1. Identify the loop or workflow boundary.
2. Classify work purpose and high-level AI execution-mode candidates using
   [AI Execution Governance](../core/ai-execution-governance.md). Keep this
   separate from coordinator mode and execution surface.
3. Normalize effects, output/time/contribution shapes, uncertainty, risk,
   reversibility, validation/context partitioning, and capability/lifecycle
   readiness through the routing-policy catalog. Preserve unknowns and source
   conflicts; never use purpose or a composite score as sufficient selection.
4. Apply non-compensatory blockers and choose the smallest complete structural
   mode before agent architecture. Record eligible, incomplete, selected, and
   rejected candidates.
5. Derive capability requests and evidence-tier candidates without granting
   them. Apply deterministic owner policy before treating any effect as usable.
6. Extract phase candidates from the source evidence.
7. Detect the evidence signal for each phase.
8. Compare compatible patterns, their minimum activation evidence,
   disqualifiers, expected benefit, coordination cost, and rejected reasons.
   Select primary and nested patterns using
   [Pre-Route Workflow Resolution](../core/pre-route-workflow-resolution.md).
9. Assign roles only when each role has a distinct output contract.
10. Resolve framework defaults, project profiles, loop-local profiles and any
    user runtime selection through
    [Agent Configuration Governance](../core/agent-configuration-governance.md).
    Freeze the composition ref, binding refs, coordinator mode, authority
    envelopes, delegation limits, validators, integration owner and human gates.
11. Select execution surface using
    [Execution Provenance Governance](../core/execution-provenance-governance.md)
    when the pattern needs workers, subagents, or coordinator-owned provenance.
12. Define communication policies, including fan-out, aggregation, disagreement,
    and final synthesis rules.
13. Define dispatch waves and artifact materialization requirements when the
    selected pattern uses role-based execution.
14. Resolve each primary, nested, or inferred pattern through a delivery adapter
    and name aggregation, decision and commit authority, partial completion,
    recovery, and metric aggregation.
15. Bind hooks, skills, and owner-approved tool grants.
16. Select improvement dimensions: root-cause discovery, token use, speed,
    quality, governance safety, reusability, routing quality, or lifecycle
    convergence. Preserve component observations instead of one score.
17. Add validation refs and stop conditions.
18. For every worker-backed pattern, run one bounded exact-adapter probe that
    verifies requested/observed worktree and HEAD, worker-side Task instruction
    acknowledgement, bounded output, `worker_done` acceptance, Dispatch closure,
    terminal disposition, and resource release/retention/transfer. Preserve each
    receipt independently; `input_accepted` is transport evidence only.
19. If the probe fails, keep the pattern selected-but-not-activated, close an
    unchanged repeated fingerprint, and choose the declared coordinator-only or
    alternate-adapter fallback only before activation. Otherwise route to replan
    or a typed blocker.
20. Mark findings report-only unless lifecycle hardening already accepted a hard
    gate.

## Output Report

Record:

- selected loop or plan;
- source evidence consulted;
- work purpose, AI execution-mode candidates, capability requests, evidence
  tier, policy refs, and rejected candidates;
- routing-policy revision, normalized dimension facts, blockers, mode-candidate
  classifications, and missing context;
- extracted phase refs;
- pattern selection table;
- pattern eligibility, minimum activation evidence, disqualifiers, expected
  benefit, coordination cost, and rejected reasons;
- roles and output contracts;
- composition and binding refs, source layers, coordinator mode, authority
  envelopes, delegation, validators, integration owner and human gates;
- selected execution surface;
- dispatch wave plan;
- provenance requirements;
- communication policy;
- fan-out/fan-in gate;
- delivery adapter stack and authority contract;
- execution matrix contract;
- improvement dimensions and measurement refs;
- routing coverage, escalation pressure, context sufficiency, independence,
  convergence/recovery risk, stability, and outcome-quality components;
- report-only findings;
- blockers or stop conditions;
- capability-probe stage results, adapter fingerprint, fallback timing, and
  resource disposition;
- next slice.

## Improvement Questions

Ask these before approving the plan shape:

- Which failure could a linear plan miss?
- Which role is responsible for identifying the root cause?
- Which work can run in parallel without sharing mutable state?
- What is the synthesis contract after parallel work?
- Which execution surface proves the selected pattern actually ran?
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
- role labels that do not resolve to authority-bounded composition bindings;
- a coordinator mode that conflicts with commit or integration ownership;
- missing fan-in or aggregation policy;
- missing execution surface for role-based execution;
- missing provenance requirements for selected roles;
- subagent or worker output without a materialized artifact;
- phase pattern selected from a phase name instead of evidence signal;
- no token or speed strategy for large evidence sets;
- validation that does not map finding to owner;
- report-only finding treated as a hard gate;
- tool grant broader than the phase output requires.
- an AI execution mode, work purpose, workstream, coordinator mode, or
  execution surface treated as permission evidence;
- an evidence tier selected without additive capability requirements;

## Stop Conditions

Stop and request a model-change or governance proposal if:

- a public route/runtime/socket contract must change;
- report-only evidence is being promoted to an enforcement gate;
- ownership is ambiguous after role assignment;
- a tool grant widens project or framework policy;
- a phase depends on hidden memory instead of evidence refs;
- fan-out work has no fan-in synthesis contract.
- role-based execution has no execution surface, dispatch wave plan, or provenance
  requirement.
