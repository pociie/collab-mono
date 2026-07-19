# Option E Component Preflight Report

Generated: 2026-07-11T16:32:53.926Z

Advisory status: review

| Gate | Status | Note |
|---|---|---|
| Artifact freshness | pass | Generated scorecard is newer than tracked app source, registry, and validation script inputs. |
| Capture fingerprint | pass | local=true, standbyOrIdle=false, fixture=false, dialog=false, scrollY=0 |
| Parallel write risk | review | candidates=shell-sidebar, shell-command-bar, runtime-risk-overview, module-priority-table, runtime-static-correlation, architecture-signals, selected-module-detail, evidence-timeline, refactor-recommendations, system-status-strip |

| Component | Score | Diff | Status | Crop Boundary | Mask Coverage | Dynamic Slots | Score Delta |
|---|---:|---:|---|---|---:|---|---:|
| Sidebar Navigation | 93 | 7.08 | pass | pass | 0% | pass | 0 |
| Global Command Bar | 20 | 80.09 | pass | pass | 46% | pass | 0 |
| Runtime Risk Overview | 20 | 79.56 | pass | pass | 41.4% | pass | 0 |
| Module Priority Table | 18 | 81.76 | pass | pass | 21.7% | pass | 0 |
| Runtime + Static Correlation | 17 | 83.19 | pass | pass | 17.7% | pass | 0 |
| Architecture Signals | 20 | 80.03 | pass | pass | 15.8% | pass | 0 |
| Selected Module Detail | 19 | 80.92 | pass | pass | 32.4% | pass | 0 |
| Evidence Timeline | 21 | 79.2 | pass | pass | 47.3% | pass | 0 |
| Refactor Recommendations | 18 | 81.75 | pass | pass | 19.2% | pass | 0 |
| System Status Strip | 17 | 83.18 | pass | pass | 44.2% | pass | 0 |

| Component | Slot Geometry | Density | Typography | Surface | Overflow | Viewport | Interaction | Accepted Data | Visual Region |
|---|---|---|---|---|---|---|---|---|---|
| Sidebar Navigation | pass | pass | pass | pass | pass | pass | pass | pass | review |
| Global Command Bar | pass | pass | pass | pass | pass | pass | pass | pass | review |
| Runtime Risk Overview | pass | pass | pass | pass | pass | pass | pass | pass | review |
| Module Priority Table | pass | pass | pass | pass | pass | pass | pass | pass | review |
| Runtime + Static Correlation | pass | pass | pass | pass | pass | pass | pass | pass | review |
| Architecture Signals | pass | pass | pass | pass | pass | pass | pass | pass | review |
| Selected Module Detail | pass | pass | pass | pass | pass | pass | pass | pass | review |
| Evidence Timeline | pass | pass | pass | pass | pass | pass | pass | pass | review |
| Refactor Recommendations | pass | pass | pass | pass | pass | pass | pass | pass | review |
| System Status Strip | pass | pass | pass | pass | pass | pass | pass | pass | review |

| Component | Changed Coverage | Changed Bounds | Top Diff Bands |
|---|---:|---|---|
| Sidebar Navigation | 0.142 | 4,0 124x636 | 0:9.73%, 4:9.57%, 3:8.4% |
| Global Command Bar | 1 | 0,0 128x4 | 9:85.87%, 0:85.75%, 6:74.69% |
| Runtime Risk Overview | 1 | 0,0 128x12 | 0:87.3%, 2:86.74%, 1:85.56% |
| Module Priority Table | 1 | 0,0 128x68 | 4:85.65%, 3:84.67%, 11:84.36% |
| Runtime + Static Correlation | 1 | 0,0 128x149 | 1:87.27%, 6:86.76%, 7:85.65% |
| Architecture Signals | 0.997 | 0,0 128x196 | 0:83.27%, 10:82.96%, 8:81.77% |
| Selected Module Detail | 0.988 | 0,0 128x113 | 11:85.04%, 0:84.68%, 1:84.35% |
| Evidence Timeline | 1 | 0,0 128x110 | 10:87.2%, 11:87.08%, 1:82.08% |
| Refactor Recommendations | 1 | 0,0 128x86 | 11:86.79%, 10:84.84%, 7:84.7% |
| System Status Strip | 1 | 0,0 128x6 | 0:87.31%, 10:86.77%, 2:83.59% |

A `review` result is advisory unless the remediation plan promotes that gate to blocking. Fix serial measurement issues before assigning a component UI subagent.
