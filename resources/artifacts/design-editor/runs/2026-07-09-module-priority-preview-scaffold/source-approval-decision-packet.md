# Source Approval Decision Packet

Run: `2026-07-09-module-priority-preview-scaffold`
Approval: `source-apply-approval-initial-preview-scaffold` (approved)
Packet status: `ready-for-manual-decision`
Recommended decision: `manual-review-required`

## Available Decisions

| Decision | Allowed | Result | Modes |
|---|---|---|---|
| `keep-pending` | yes | pending | none |
| `approve-apply` | yes | approved | apply |
| `approve-apply-and-revert` | yes | approved | apply, revert |
| `reject` | yes | rejected | none |
| `block` | yes | blocked | none |

## Notes

- This packet lists approval decisions but does not mutate source-apply-approval.json.
- Approve decisions require manual coordinator action plus explicit destructive command flags before source files can change.
- Dynamic runtime values remain outside approval decisions.
