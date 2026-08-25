# Operational Observability Review Hook

## Trigger

Run this hook:

- at a rolling Run checkpoint and before a completion claim;
- before phase fan-in, integration, and pull-request publication;
- after objective revision, recovery, or a repeated failure fingerprint;
- after persistent queue growth, coordinator saturation, oldest-pending age,
  or worker-imbalance evidence suggests an architecture bottleneck;
- during a bounded periodic engineering-improvement review.

## Inputs

- objective, plan revision, Run, Task, Dispatch, assignment, and worktree refs;
- source-control, validation, contribution, PR, and check refs;
- worker-resource and settlement receipts;
- context/tool/memory binding and loop-step receipt refs for material
  non-communication steps;
- prior comparable snapshot or an explicit baseline declaration;
- the operational metric catalog and selected adapter manifests.

## Procedure

1. Freeze the observation window and declare included and excluded
   populations.
2. Collect immutable facts through resolved read-only adapters. Do not infer
   authority or completion from a projection.
3. Reconcile correlation keys across objective revision, Run, Task, Dispatch,
   assignment, worktree, commit, PR, validation, and resource settlement.
4. Reconcile the context-to-tool-to-observation-to-session-event-to-checkpoint
   path. Keep context selection/omission, effect settlement, and memory
   candidate publication as distinct measurements.
5. Mark missing joins, clocks, timestamps, events, and denominators as data
   quality limitations. Unknown is not zero.
6. Produce catalog-aligned observations with source refs, quality, ratios, and
   distributions.
7. Validate the snapshot with the report-only checker.
8. Compare only equivalent populations and windows. Use guard metrics with
   every optimization target.
9. Classify signals as baseline, improving, degrading, threshold-breached, or
   unknown. Retain `authorityEffect: none`.
10. Route any pause, replan, capacity, recovery, promotion, or investment action
    to its named decision owner and lifecycle contract.
11. When an architecture bottleneck is suspected, produce a report-only
    `workflow-bottleneck-diagnostic/v1`; require persistence, cause and affected
    closure, transitionability, safe point, and rollback evidence before a
    transition candidate. Do not transition from this hook.
12. Publish the snapshot by immutable ref and record the selected next review.

## Required Review Questions

- Did accepted output or only activity increase?
- Did quality, safety, or recovery guards worsen while flow improved?
- Are queue, worker, wall, and terminal-state durations being confused?
- Are failed and blocked states typed and causally linked?
- Are retained resources intentionally retained with owner and expiry?
- Can the value be reproduced from source refs?
- Did source completeness or join coverage change enough to invalidate the
  comparison?
- Can each material step trace selected context and omissions through the tool
  attempt, observed result, canonical event, checkpoint, and any reusable
  memory publication without treating correlation as authority?
- Could a metric create pressure to inflate Task, commit, message, or token
  counts?

## Output

- validated `operational-observation-snapshot/v1` ref;
- accepted limitations and excluded-population codes;
- signal and recommendation codes;
- separately owned decision or improvement-experiment refs;
- optional adaptive-architecture diagnostic or comparison ref;
- follow-up issue refs for missing runtime instrumentation.

## Guardrails

- No individual productivity ranking.
- No raw prompt, transcript, hidden reasoning, credential, source content, or
  unbounded identifier in dimensions.
- No automatic completion, merge, dispatch, cancellation, ownership transfer,
  or authority change.
- No threshold promotion without baseline, minimum sample, hysteresis, owner,
  runbook, and rollback evidence.
- No comparison across materially different objective revisions or
  populations without an explicit normalization decision.
