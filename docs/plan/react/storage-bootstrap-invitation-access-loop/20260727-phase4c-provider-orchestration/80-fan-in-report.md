# Phase 4C Fan-In Report

## Execution Matrix

| Lane                        | Execution mode                          | Task / dispatch                                        | Status                       | Decision                                                  |
| --------------------------- | --------------------------------------- | ------------------------------------------------------ | ---------------------------- | --------------------------------------------------------- |
| Team Notion SDK v5          | Orca worker                             | recorded in `10-team-notion-v5-implementation.md`      | completed                    | accepted                                                  |
| Workspace Notion SDK v5     | Orca worker plus coordinator takeover   | recorded in `20-workspace-notion-v5-implementation.md` | completed with takeover      | accepted after explicit-parent correction                 |
| Team provisioning           | Orca worker plus coordinator correction | `task_c3bcfde9b18c` / `ctx_d269ba93853f`               | completed with correction    | combined storage/row call rejected; split scopes accepted |
| Board internal provisioning | Orca worker                             | `task_e9a14b03f34a` / `ctx_df88231777f6`               | completed                    | accepted                                                  |
| Admin journal/composition   | local coordinator                       | coordinator-owned serial lane                          | completed                    | accepted                                                  |
| React onboarding            | local coordinator                       | coordinator-owned integration lane                     | completed                    | accepted                                                  |
| Browser review              | local coordinator                       | Orca embedded browser                                  | completed for bounded states | accepted                                                  |

## Fan-In Decisions

- The Admin journal remains the only bootstrap journal.
- `team-storage`, `workspace-storage`, and `first-directory` are distinct,
  serial, independently replayable operations.
- Provider selection never uses an arbitrary first result.
- Credentials remain encrypted at rest and request-local during execution.
- Raw provider errors and identifiers do not cross the bounded receipt
  contracts.
- Obsidian first-time bootstrap is a visible stopped capability, not a no-op
  success.
- Recovery plaintext is one-time response material and is never placed in
  React Query, URLs, or browser persistence.

## Deferred Findings

- Live Notion mutation parity requires a disposable, explicitly confirmed
  parent.
- Obsidian atomic create-if-absent remains unproven.
- Recovery redemption/reissue and invitation redemption are later slices.
- Legacy broad Team route authorization remains Phase 7.
