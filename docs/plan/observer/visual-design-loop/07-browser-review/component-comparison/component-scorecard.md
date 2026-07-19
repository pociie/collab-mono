# Option E Component Scorecard

Generated: 2026-07-11T16:32:53.922Z

| Component | Group | Structural | Masked Similarity | Masked Pixel Diff | Layout Share Delta | Identity Coverage | Visual Contracts | Target Masks | Priority | Root | Slots | Current Crop | Target Crop | Contract | Route | Next Action |
|---|---:|---:|---:|---:|---:|---:|---|---:|---|---|---|---|---|---|---|---|
| Sidebar Navigation | shell | 100% | 93% | 7.08% | 0 | 100% | layoutRatio, navigationStyle | 0 | low | pass | pass | pass | pass | pass | Lane A: Shell | monitor |
| Global Command Bar | shell | 100% | 20% | 80.09% | 0 | 100% | layoutRatio, commandStyle | 4 | high | pass | pass | pass | pass | pass | Lane A: Shell | review visual drift |
| Runtime Risk Overview | runtime | 100% | 20% | 79.56% | 0.002 | 100% | layoutRatio, barStyle | 7 | high | pass | pass | pass | pass | pass | Lane B: Runtime | review visual drift |
| Module Priority Table | module-priority | 100% | 18% | 81.76% | 0.028 | 89% | layoutRatio, tableStyle | 100 | high | pass | pass | pass | pass | pass | Lane C: Module Priority | review visual drift |
| Runtime + Static Correlation | analysis | 100% | 17% | 83.19% | 0.02 | 100% | layoutRatio, chartStyle | 3 | high | pass | pass | pass | pass | pass | Lane D: Analysis | review visual drift |
| Architecture Signals | analysis | 100% | 20% | 80.03% | 0.005 | 100% | layoutRatio, signalStyle | 10 | high | pass | pass | pass | pass | pass | Lane D: Analysis | review visual drift |
| Selected Module Detail | investigation | 100% | 19% | 80.92% | 0 | 100% | layoutRatio, detailStyle | 13 | high | pass | pass | pass | pass | pass | Lane E: Investigation | review visual drift |
| Evidence Timeline | investigation | 100% | 21% | 79.2% | 0.02 | 100% | layoutRatio, timelineStyle | 10 | high | pass | pass | pass | pass | pass | Lane E: Investigation | review visual drift |
| Refactor Recommendations | investigation | 100% | 18% | 81.75% | 0 | 100% | layoutRatio, recommendationStyle | 6 | high | pass | pass | pass | pass | pass | Lane E: Investigation | review visual drift |
| System Status Strip | status | 100% | 17% | 83.18% | 0.002 | 100% | layoutRatio, barStyle | 5 | high | pass | pass | pass | pass | pass | Lane F: Status | review visual drift |

Value note: score ignores dynamic metric values and validates component roots, required slots, and crop artifact availability.
Advisory note: layout delta, identity coverage, registered visual contracts, chart style, and bar style contracts are emitted for the next polish loop but do not yet fail the scorecard.
