# Open Issue Triage Snapshot — 2026-08-11

## Knowledge Identity

- Knowledge ID: `knowledge:snapshot:open-issues:2026-08-11`
- Knowledge type: `snapshot`
- Status: `current`
- Scope: 18 open issues observed in `pociie/collab-mono` on 2026-08-11
- Owners: GitHub issue planning loop coordinator
- Tags: `github`, `triage`, `priority`, `dependencies`, `parallel-lanes`, `handoff`
- Last reviewed: `2026-08-11`
- Content revision: provider snapshot observed 2026-08-11; repository base `main@27225c737ba7e9cb84ecfb4290c8e2685ffd3ed2`

## Summary

This snapshot records the classification and dependency reasoning used to
reconcile the open backlog. GitHub remains the current work-item projection;
this page makes the reasoning discoverable across sessions without becoming a
mutable board.

## Scope And Applicability

Use this page to reconstruct the 2026-08-11 ordering baseline, not to infer
current readiness. Re-read issue bodies, Types, labels, relationships, PRs, and
merged predecessors before dispatch or reclassification.

## Knowledge Claims

| Claim ID                 | Kind          | Statement                                                                                         | Confidence | Source refs                                             |
| ------------------------ | ------------- | ------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------- |
| `triage.63.settle`       | `observation` | #63 is in review and should settle PR #64 instead of receiving duplicate implementation work.     | high       | `github:issue-63`, `github:pr-64`                       |
| `triage.51.gate`         | `inference`   | #51 is the next Work History delivery gate because #52–#56 depend on its clean integration base.  | high       | `github:issue-51..56`                                   |
| `triage.harness.unblock` | `inference`   | Refining #46, #48, and #49 provides the largest Harness-lane unblocking value.                    | high       | `github:issue-46..50`, `github:issue-58..59`            |
| `triage.60.62.separate`  | `fact`        | #60 and #62 are related to #63 but own distinct runtime-observability and runtime-DevEx outcomes. | high       | `github:issue-60`, `github:issue-62`, `github:issue-63` |
| `triage.project.fields`  | `observation` | Project custom fields were unavailable because the observing token lacked `read:project`.         | high       | `provider:capability-observation`                       |

## Sources And Provenance

- GitHub issues, Types, labels, parent/sub-issue relationships, dependency
  relationships, and PR state observed through the authorized provider client.
- Repository owner documents and accepted/merged commit identities available at
  the observed base.
- Provider limitation: Project custom fields were not read and therefore were
  not classification authority.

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

## Relationships

- #45 is the durable coordination epic for the Issue 42 follow-up family.
- #51 is the clean integration/delivery gate for #52–#56.
- #46 and #49 are shared prerequisites for #58 and #59; #46 also precedes #47.
- #54 depends on #53 and current HITL authority.
- #55 contains dependency-granularity rules: a blocked sub-slice must not block
  unrelated evidence publication or trigger equivalent retries.
- Related knowledge: `knowledge:work-item:issue-63`.

## Retrieval Cues

Search this page for: open issue priority, backlog triage, parallel lane,
dependency graph, #45, #46–#63, next ready work, needs-reconciliation, blocked,
tracking, and PR #64.

## Unknowns And Conflicts

- Project custom fields were unavailable at observation time.
- Any issue or PR mutation after 2026-08-11 may invalidate ordering.
- Priority remains a project decision when new risk or user impact conflicts
  with this dependency-based recommendation.

## Invalidation And Refresh

Refresh when issue bodies, Types, labels, dependencies, merged predecessors,
active PRs, project fields, or review/integration capacity changes materially.
Keep this dated page as historical evidence; publish a new dated snapshot for a
new full-backlog observation.

## Non-Authority Boundary

This snapshot does not dispatch work, reserve a lane, transfer a source claim,
close an issue, or approve an external effect. Current provider, Orca, Git, and
gate evidence controls those decisions.

## Change History

- 2026-08-11: captured classification for 18 open issues.
- 2026-08-11: normalized into the project knowledge-page contract with claims,
  source limitations, retrieval cues, and refresh rules.
