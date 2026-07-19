# Governance RACI

## Purpose

This document records lightweight responsibility boundaries for changing
`governance/**` fitness rules.

| Activity                                     | Responsible             | Accountable        | Consulted                                  | Informed              |
| -------------------------------------------- | ----------------------- | ------------------ | ------------------------------------------ | --------------------- |
| Add report-only fitness rule                 | implementer             | governance steward | affected module owner                      | project owner         |
| Promote rule to strict                       | governance steward      | project owner      | affected module owners                     | contributors          |
| Add boundary-map governance metadata         | module owner            | project owner      | governance steward                         | contributors          |
| Add external tool dependency                 | governance steward      | project owner      | CI/runtime owner, security owner if needed | contributors          |
| Approve waiver                               | project owner           | project owner      | governance steward, affected owner         | contributors          |
| Update reusable loop-architecture governance | loop package maintainer | project owner      | project-structure loop owner               | future loop operators |

For this worktree, the user is the project owner and final approver.
