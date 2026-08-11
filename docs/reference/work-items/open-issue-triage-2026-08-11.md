# Open Issue Triage Snapshot — 2026-08-11

## Purpose

This is the evidence snapshot used to classify the 18 open issues observed in
`pociie/collab-mono` on 2026-08-11. GitHub remains the durable work-item source;
this file records classification reasoning and does not become mutable backlog
state.

## Priority And Lane Result

| Issue | Type    | Priority | Status               | Lane                   | Work item | Next bounded action                                                             |
| ----- | ------- | -------- | -------------------- | ---------------------- | --------- | ------------------------------------------------------------------------------- |
| #63   | Task    | P1       | in-review            | engineering-governance | slice     | review and settle PR #64; do not redispatch the completed authoring scope       |
| #62   | Feature | P2       | needs-refinement     | runtime-devex          | epic      | select Phase 0 and write its own execution contract                             |
| #61   | Task    | P2       | needs-reconciliation | runtime-devex          | slice     | refresh the now-merged #57 base and split owner/path slices                     |
| #60   | Feature | P2       | needs-refinement     | runtime-observability  | slice     | bind owner, immutable base, adapters, and first report-only slice               |
| #59   | Feature | P2       | blocked              | harness                | slice     | wait for #46 and #49; fixtures may remain report-only                           |
| #58   | Feature | P2       | blocked              | runtime-coordination   | slice     | wait for #46 and #49; keep contract work report-only                            |
| #56   | Feature | P2       | blocked              | work-history           | slice     | wait for #51 and reconcile shared storage paths with #52                        |
| #55   | Task    | P3       | blocked              | work-history           | slice     | execute only dependency-ready sub-slices after #51/#52/#56 evidence             |
| #54   | Task    | P3       | blocked              | work-history           | decision  | obtain #53 evidence and a current exact HITL receipt                            |
| #53   | Feature | P3       | blocked              | work-history           | slice     | wait for #51 and #52 accepted contracts                                         |
| #52   | Feature | P2       | blocked              | work-history           | slice     | wait for #51 clean integration base and owner                                   |
| #51   | Task    | P1       | ready                | work-history           | delivery  | refresh target HEAD and begin clean-base/candidate reconciliation               |
| #50   | Task    | P3       | blocked              | harness                | decision  | wait for accepted or explicitly waived #46–#49 evidence                         |
| #49   | Task    | P1       | needs-refinement     | harness                | decision  | bind policy owner, evidence classes, and first report-only contract slice       |
| #48   | Bug     | P1       | needs-refinement     | harness                | slice     | bind runtime owner and reproduce stale-retention classification in fixtures     |
| #47   | Task    | P2       | blocked              | harness                | slice     | wait for #46 binding evidence, then freeze sample thresholds                    |
| #46   | Feature | P1       | needs-refinement     | harness                | slice     | bind exact owner/base/paths and select the first provider-neutral adapter slice |
| #45   | Task    | P1       | tracking             | coordination           | epic      | reconcile child statuses and select #51 as the next executable delivery gate    |

## Ordering Rationale

1. Settle #63 through its existing PR; issue status must not create duplicate
   implementation work.
2. Run #51 first in the Work History lane because #52–#56 depend on a clean,
   owned integration base.
3. Refine #46, #48, and #49 in the Harness lane. #46/#49 unblock #47–#50,
   #58, and #59; #48 addresses observed lifecycle-accounting drift.
4. Keep #62 and #60 as separate P2 discovery/implementation lanes after each
   receives a bounded first-phase contract.
5. Do not start P3 recovery/enforcement work before its evidence and HITL gates.

## Relationship Notes

- #45 is the durable coordination epic for the Issue 42 follow-up family.
- #51 is the clean integration/delivery gate for #52–#56.
- #46 and #49 are shared prerequisites for #58 and #59; #46 also precedes #47.
- #54 depends on #53 and current HITL authority.
- #55 contains dependency-granularity rules: a blocked sub-slice must not block
  unrelated evidence publication, and it must not trigger equivalent retries.
- #60 and #62 are related to #63 but remain separate runtime/DevEx outcomes.

## Evidence Limitation

The GitHub token used for this snapshot could read issues, labels, types, PRs,
and relationships but lacked `read:project`; Project custom fields were not
used as classification authority. Refresh this snapshot when issue bodies,
dependencies, merged predecessors, or project fields change materially.
