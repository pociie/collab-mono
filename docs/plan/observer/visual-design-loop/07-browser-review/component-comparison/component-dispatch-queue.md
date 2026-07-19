# Option E Component Dispatch Queue

Generated: 2026-07-11T16:32:53.953Z

This queue combines the scorecard, preflight report, component subpart matrix, and remediation packet manifest. Use it to decide whether a component should be handled as serial measurement work, parallel component work, read-only review, or monitor-only.

| Classification | Count |
|---|---:|
| serial-first | 1 |
| parallel-safe | 9 |
| read-only-review | 0 |
| monitor | 0 |

| Component | Dispatch | Lane | Similarity | Pixel Diff | Primary Contract | Candidate Subparts | Top Diff Bands | Reason |
|---|---|---|---:|---:|---|---|---|---|
| Sidebar Navigation | parallel-safe | Lane A: Shell | 93% | 7.08% | `navigationStyle` | `nav`, `nav-children`, `nav-links`, `nav-groups`, `active-nav-link`, `nav-child-links` | 0:9.73%, 4:9.57%, 3:8.4% | below active polish threshold 95 |
| Global Command Bar | parallel-safe | Lane A: Shell | 20% | 80.09% | `commandStyle` | `action-cluster`, `advanced-drawer`, `environment-control`, `help-action`, `live-state`, `notification-action` | 9:85.87%, 0:85.75%, 6:74.69% | normal remediation candidate with component-local scope |
| Runtime Risk Overview | parallel-safe | Lane B: Runtime | 20% | 79.56% | `barStyle` | n/a | 0:87.3%, 2:86.74%, 1:85.56% | normal remediation candidate with component-local scope |
| Module Priority Table | serial-first | Lane C: Module Priority | 18% | 81.76% | `tableStyle` | `filter-buttons` | 4:85.65%, 3:84.67%, 11:84.36% | selector or component identity repair must precede visual work |
| Runtime + Static Correlation | parallel-safe | Lane D: Analysis | 17% | 83.19% | `chartStyle` | `chart-viewport`, `chart-axis-layer`, `chart-grid-layer`, `chart-points`, `chart-point-layer`, `selected-label` | 1:87.27%, 6:86.76%, 7:85.65% | normal remediation candidate with component-local scope |
| Architecture Signals | parallel-safe | Lane D: Analysis | 20% | 80.03% | `signalStyle` | n/a | 0:83.27%, 10:82.96%, 8:81.77% | normal remediation candidate with component-local scope |
| Selected Module Detail | parallel-safe | Lane E: Investigation | 19% | 80.92% | `detailStyle` | `identity-block`, `overflow-action`, `issue-list`, `issue-rows` | 11:85.04%, 0:84.68%, 1:84.35% | normal remediation candidate with component-local scope |
| Evidence Timeline | parallel-safe | Lane E: Investigation | 21% | 79.2% | `timelineStyle` | `timeline-header`, `evidence-list`, `filter-toggles`, `filter-button`, `toolbar` | 10:87.2%, 11:87.08%, 1:82.08% | normal remediation candidate with component-local scope |
| Refactor Recommendations | parallel-safe | Lane E: Investigation | 18% | 81.75% | `recommendationStyle` | `recommendation-list` | 11:86.79%, 10:84.84%, 7:84.7% | normal remediation candidate with component-local scope |
| System Status Strip | parallel-safe | Lane F: Status | 17% | 83.18% | `barStyle` | `status-body`, `status-items`, `trace-progress` | 0:87.31%, 10:86.77%, 2:83.59% | normal remediation candidate with component-local scope |

Dispatch guidance:

- `serial-first` items need measurement, selector, registry, capture, or preflight repair before UI edits.
- `parallel-safe` items can be assigned to lane subagents when write scopes do not overlap.
- `read-only-review` items are above the active threshold; inspect the listed subparts and crop evidence before patching.
- `monitor` items should not be patched unless a new screenshot or stricter threshold exposes concrete drift.
