# Score Delta

Status: `source-applied`

Source changes have been applied for this run, so this summary records the post-apply visual parity state for editable pilot components.

## Summary

- scorecard generated at: `2026-07-11T16:32:53.915Z`
- measured components: `1/1`
- average current score: `100`
- average masked visual similarity: `18.24%`
- average diff percent: `81.76%`
- source apply changed operations: `24`
- source revert changed operations: `0`

## Components

| Component | Score | Masked Similarity | Diff |
|---|---:|---:|---:|
| `module-priority-table` | 100 | 18.24% | 81.76% |

## Notes

- This summary reads the current visual parity scorecard and records the pilot components covered by the design editor run.
- Delta is marked no-source-apply until source-apply-approval.json approves apply mode and a source apply report is generated in apply mode.
- Dynamic runtime values remain excluded by the visual parity masking contracts.
- A revert report exists for audit context, but post-apply visual validation should be captured before destructive revert.
