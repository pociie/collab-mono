# Visual Parity Remediation Loop Governance Structure

## Purpose

This package supports repeatable UI remediation loops where a current
application render is compared against a target screenshot, design reference, or
design-system direction.

The loop is intended for component-level visual parity work. It helps workers
separate design-system drift from dynamic data differences, generate bounded
subagent packets, and validate improvement through current screenshots,
component crops, scorecards, and completion audits.

This package is task-neutral. It can be used for the Option E observer work, but
it must not become Option E-only.

## Artifact Layout

```text
artifacts/agent-loop/design/visual-parity-remediation/
  loop.yaml
  visual-parity-remediation-governance-structure.md
  agents/
    coordinator.yaml
    capture-auditor.yaml
    component-reviewer.yaml
    remediation-worker.yaml
    validation-synthesizer.yaml
  skill/
    visual-parity-loop-operation/
      SKILL.md
      references/
        component-comparison-contract.md
        subagent-dispatch-protocol.md
  templates/
    loop-run-profile.md
    subagent-packet.md
    completion-audit.md
  schemas/
    component-registry.schema.json
    scorecard.schema.json
    dispatch-queue.schema.json
```

## Context Boundary

Use this loop when the work has all of these signals:

- a target visual reference exists;
- a current app render can be captured or inspected;
- the desired outcome is component-level UI/design-system convergence;
- exact runtime values may differ from the target reference;
- work can be split by component group, visual contract, or bounded file scope.

Do not use this loop for:

- pure backend behavior changes;
- one-off copy edits with no visual target;
- runtime data correctness debugging where the visual system is not the concern;
- product behavior changes that require a new UX model before parity can be judged.

## Governance

Run this loop in evidence order.

1. Identify the target reference, current app URL, viewport, data state, and workspace setup.
2. Discover the active plan documents and comparison artifacts from the current request.
3. Confirm the component registry before assigning any subagent work.
4. Run or inspect the visual audit command that produces crops and structured reports.
5. Read the preflight report before reading component scores.
6. Read the scorecard to identify component drift.
7. Read the subpart matrix to identify the internal slot or visual contract involved.
8. Read the dispatch queue to decide whether work is serial, parallel-safe, read-only-review, or monitor.
9. Assign subagents only from bounded remediation packets or explicitly named component lanes.
10. Re-run validation after a write batch and record the score movement, accepted dynamic-data differences, and residual risk.

## Role Separation

Governance describes how the visual parity loop is operated.

It covers:

- evidence loading order;
- preflight and comparison order;
- serial versus parallel dispatch decisions;
- component packet assignment;
- validation and reporting expectations.

Guardrails describe what the loop must not cross while executing.

They cover:

- stop conditions;
- dynamic data masking boundaries;
- shared file and shared token conflicts;
- selector and slot preservation;
- product behavior boundaries.

## Guardrails

Stop or re-scope work when:

- the current capture is not in the declared data state;
- generated artifacts are stale relative to source, registry, or validation script changes;
- target/current crop boundaries include different component regions;
- dynamic live/local values are being scored as required visual equality;
- multiple subagents need to edit the same shared token, registry, validation script, or layout container;
- a component selector or required slot is missing and the packet asks for visual polish first;
- the requested change would alter product behavior rather than visual presentation;
- the target reference is ambiguous enough that a component contract cannot be inferred.

## Guaranteed Local References

The following local references are guaranteed by this package:

- [visual-parity-loop-operation](./skill/visual-parity-loop-operation/SKILL.md)
- [component-comparison-contract](./skill/visual-parity-loop-operation/references/component-comparison-contract.md)
- [subagent-dispatch-protocol](./skill/visual-parity-loop-operation/references/subagent-dispatch-protocol.md)
- [legacy-design-review-skills](./skill/visual-parity-loop-operation/references/legacy-design-review-skills.md)
- [loop-run-profile template](./templates/loop-run-profile.md)
- [subagent-packet template](./templates/subagent-packet.md)
- [completion-audit template](./templates/completion-audit.md)
- [component registry schema](./schemas/component-registry.schema.json)
- [scorecard schema](./schemas/scorecard.schema.json)
- [dispatch queue schema](./schemas/dispatch-queue.schema.json)

## Discovered Source Evidence

The package guarantees its own loop files and local skill.
The following are discovered at runtime and must not be treated as required
package files:

- active plan documents under `resources/plan`;
- target images such as `option-e.png`;
- current user screenshots;
- app source directories;
- validation scripts and package commands;
- generated scorecards, crops, preflight reports, matrices, queues, and packets.

For the current observer work, likely discovered evidence includes:

- `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-component-subagent-remediation-plan.md`;
- `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-component-comparison-registry.json`;
- `resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`;
- `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/`.

These examples help discovery. They are not hard package dependencies.

## Phase Profile

Recommended phase extraction for a visual parity remediation plan:

| Phase                     | Pattern             | Purpose                                                                                    | Output                        |
| ------------------------- | ------------------- | ------------------------------------------------------------------------------------------ | ----------------------------- |
| Evidence Intake           | pipeline            | collect target, current render, registry, plan, and validation command                     | loop run profile              |
| Capture Preflight         | generator_validator | verify freshness, data state, crop boundary, mask coverage, and selector visibility        | preflight report              |
| Component Contract Review | fan_out_fan_in      | compare component existence, slots, typography roles, surfaces, density, chart/bar grammar | scorecard and subpart matrix  |
| Dispatch Planning         | supervisor          | classify components into serial-first, parallel-safe, read-only-review, monitor            | dispatch queue and packets    |
| Remediation Batch         | fan_out_fan_in      | assign bounded component lanes where write scopes do not conflict                          | patches or read-only findings |
| Validation Synthesis      | generator_validator | rerun validation, compare score deltas, accept/reject changes, update loop evidence        | completion audit              |

## Parallel Work Policy

Parallel work is allowed only after preflight passes and the dispatch queue marks
items as parallel-safe or read-only-review.

Parallel-safe work must have:

- distinct component ownership;
- distinct primary files or CSS sections;
- no registry, crop, validation-script, global token, or grid-track edit;
- a remediation packet that names allowed write scope;
- validation commands that the main coordinator will rerun after integration.

Serial work includes:

- registry and mask changes;
- target crop corrections;
- validation script changes;
- shared layout or design token changes;
- changes that redefine pass/fail thresholds;
- capture-state setup changes.

## Relationship To Common Loop Architecture

Use the
[evidence and validation reuse loop](../../evidence-validation-reuse/evidence-validation-reuse-governance-structure.md)
as a conditional predecessor when captures, component contracts, scorecards,
and validation results are consumed across parallel remediation roles. Its
impact graph and exact passing receipts may reduce repeat validation, while
this loop remains responsible for visual comparison and completion decisions.
Do not infer or directly write a `.collab/memory` layout from the portable
handoff; use a resolved runtime adapter.

This package depends on common loop standards:

- [Loop Package Standard](../../spec/legacy-loop-package-standard.md)
- [Loop Context Contract](../../spec/loop-context-contract.md)
- [Loop Governance Management](../../management/loop-governance-management/governance.md)
- [Governance-Managed Loop Inspection Workflow](../../../workflows/loop-assurance/governance-managed-loop-inspection/README.md)

Common loop architecture should stay task-neutral. This package owns design
parity-specific rules such as target masking, component crops, subpart matrices,
visual contracts, and subagent lane dispatch.

## Reporting Format

When this loop is used, report:

- context boundary used;
- discovered target/current evidence;
- capture state and preflight result;
- lowest-scoring or highest-risk components;
- dispatch classification counts;
- serial blockers before UI edits;
- parallel lanes assigned or intentionally skipped;
- validation evidence and score movement;
- residual visual differences that are accepted because values are live/local data.

## Update Rules

Update this package when repeated loop runs reveal a stable missing rule,
schema, template, dispatch condition, or guardrail.

Do not add current task status, exact Option E scores, one screenshot path, or
temporary implementation details to this package. Keep those in active plans or
generated run artifacts.
