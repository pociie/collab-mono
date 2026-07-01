---
name: agent-runtime-metric-intelligence
description: >-
  Use when designing, implementing, reviewing, or improving an observer/dashboard that turns agent-runtime, conversation, workflow quality, runtime trace, or static module quality metrics into derived signals, decision-ready UI, refactor priorities, operational recommendations, and metric improvement loops.
---

# Agent Runtime Metric Intelligence

Use this skill to convert raw runtime and structure metrics into useful decisions. The goal is not to display every field; it is to help users decide what to inspect, improve, approve, block, or refactor next.

## Core Rules

- Start from the user decision, then choose metrics.
- Preserve raw values, but surface derived signals first.
- Pair every score with `why`, `evidence`, and `next action`.
- Group metrics by problem cause, not by DTO name.
- Keep raw JSON in detail/drawer surfaces, not the primary dashboard.
- Treat contradictory signals as `needs review`, not as a silent average.
- Make every warning actionable or explicitly mark it as observational.

## Metric Purpose Groups

Classify each metric into one primary purpose before designing UI or calculations.

| Purpose | Answers | Typical metrics |
|---|---|---|
| Readiness | Can execution continue? | context inspection, sufficiency, budget, reviewed coverage |
| Confidence Diagnosis | Why is confidence low? | score, threshold, decision, missing context, risks, approvals |
| Routing and Policy | Was the execution path appropriate? | route kind, topology, selected agents, model, tool policy, approval policy |
| Coordination Recovery | What is blocking progress? | coordination status, recommended action, responses, required approvals |
| Workflow Improvement | Is the workflow getting better? | low confidence ratio, recovery rate, handoff gap, evidence refs, feedback resolution |
| Refactor Priority | What should be changed first? | module score, fan-in/out, instability, cycle, hotspot, test ratio, migration debt |
| Audit and Traceability | Can the decision be reconstructed? | manifest count, trace event count, event group coverage, evidence refs |

If a metric does not support one of these purposes, keep it out of the primary view or move it to evidence detail.

## Workflow

1. Inventory raw inputs.
   - List available runtime reports, trace events, manifest snapshots, coordination requests, workflow profiles, and static module reports.
   - Note missing sources separately from zero values.
   - Record timestamp/freshness for each source.

2. Normalize into view-model fields.
   - Use stable common fields: `tone`, `severity`, `priority`, `summary`, `recommendedAction`, `evidenceRefs`, `isActionable`, `isStale`, `blockingReason`.
   - Normalize status labels before mapping colors.
   - Preserve source IDs and raw references for drill-down.

3. Derive decision signals.
   - Calculate derived signals only when the required inputs are present.
   - Mark partial calculations as `limited evidence`.
   - Explain the calculation in the detail surface.

4. Map signals to user action.
   - For each signal, define the question answered, UI location, next action, and evidence.
   - Make high-priority cards navigate to the workspace where the cause can be inspected.

5. Correlate across domains.
   - Combine runtime, workflow, and static structure signals when they point to the same cause.
   - Create one grouped issue for the same problem instead of scattering duplicate warnings.

6. Create an improvement loop.
   - Treat repeated warnings as backlog candidates.
   - Connect each improvement proposal to the metric it should improve.
   - After the change, compare before/after values and update thresholds if the old threshold was misleading.

## Derived Signals

Prefer these derived signals when the corresponding inputs exist.

| Signal | Inputs | Use |
|---|---|---|
| `readinessScore` | context status, missing/risky/misplaced counts, exceeded budget kinds, sufficiency status, reviewed coverage | Decide whether to proceed, request context, or block execution |
| `confidenceGap` | confidence score and threshold | Show whether execution meets the required confidence bar |
| `confidenceRecoverySignal` | low confidence ratio, recovery rate, confidence/context events | Distinguish self-correcting workflows from chronically weak workflows |
| `contextDebtIndex` | missing/risky/misplaced context, budget warnings, evidence missing refs | Prioritize context assembly and evidence traceability fixes |
| `handoffRisk` | handoff gap, selected agent count, policy adjustments, recommended agents, coordination count | Identify fragile agent handoffs and package gaps |
| `coordinationBlockerScore` | request status, approvals, response count, response age, feedback resolution | Sort coordination requests by actual blocking risk |
| `workflowHealthScore` | low confidence, recovery, handoff gap, budget warnings, unresolved skills, evidence, feedback, approval gates | Summarize workflow health for trend/release review |
| `refactorPriorityScore` | module score, fan-in/out, instability, cycle, hotspot, test ratio, fitness, wrappers, aliases | Sort modules by refactor urgency |
| `architectureDebtSignal` | wrappers, deprecated aliases, layer counts, generated ignored count, fitness | Find migration and architecture boundary debt |
| `traceCompleteness` | manifest count, trace event count, required event groups, evidence refs | Decide whether audit/debug evidence is sufficient |

## Decision Mapping

Use this mapping before creating cards, tables, or charts.

- `readinessScore` low: show missing context, risky context, budget excess, and a context recovery action.
- `confidenceGap` negative: show missing context, risks, recommended agents, and required approvals.
- `contextDebtIndex` high: group context warnings with evidence traceability gaps.
- `handoffRisk` high: show selected agents, handoff package gaps, and coordination blockers together.
- `coordinationBlockerScore` high: sort open/stale requests above informational requests.
- `workflowHealthScore` low: show which harness metrics drove the score, not only the aggregate.
- `refactorPriorityScore` high: include test-before-refactor guidance when test ratio is low.
- `architectureDebtSignal` high: separate migration debt from immediate runtime failure.
- `traceCompleteness` low: recommend instrumentation or richer import before drawing strong conclusions.

## UI Expression Rules

- Overview: show only conclusions, severity, and next action.
- Workspace: show cause breakdown, filters, sorting, and comparison.
- Detail: show evidence refs, source fields, calculation notes, and raw JSON.
- Table rows: include status text, not color alone.
- Metric cards: include value, threshold/delta, helper text, and action link.
- Queues: sort by actionable priority, then freshness.
- Trends: label whether higher or lower is better.
- Static quality: default sort by refactor priority, not alphabetic module name.
- Empty states: say which source field or event is missing.
- Stale/disconnected states: label explicitly and avoid pretending values are current.

## Cross-Signal Correlation

Look for these combined findings:

- Negative `confidenceGap` plus high `contextDebtIndex`: confidence likely fails because context is weak.
- High `handoffRisk` plus high handoff gap ratio: improve agent handoff contract or package template.
- High `coordinationBlockerScore` plus high approval gate ratio: approval policy may be creating workflow bottlenecks.
- Low `traceCompleteness` plus high evidence missing refs: improve instrumentation before relying on audit conclusions.
- High `refactorPriorityScore` plus low test ratio: add characterization tests before broad refactoring.
- High `architectureDebtSignal` plus many wrappers/aliases: create a migration plan instead of local cleanup only.

## Validation

- Check that every primary metric has a purpose group and a user action.
- Check that every derived score exposes evidence and calculation rationale.
- Check that high-risk signals navigate to the relevant workspace/detail.
- Check that raw JSON is available for audit but not used as the primary explanation.
- Check that color is paired with status text.
- For UI changes, run typecheck/build and inspect desktop/mobile for overflow, clipping, unreadable tables, and missing empty/error states.

## Avoid

- Showing raw DTO fields as the information architecture.
- Averaging unrelated risks into a single opaque score.
- Treating missing data as zero.
- Letting aggregate health hide a critical blocker.
- Displaying thresholds without explaining whether higher or lower is better.
- Creating charts that do not change a decision.
- Making recommendations without evidence refs or a metric they are expected to improve.
