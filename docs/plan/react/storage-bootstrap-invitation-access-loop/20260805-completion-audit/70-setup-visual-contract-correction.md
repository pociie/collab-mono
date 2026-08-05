# Setup Visual Contract Correction

Date: 2026-08-05

## Outcome

The bounded setup surface now carries the storage bootstrap from a successful protected storage test through an explicit schema-review confirmation, prepared team and project state, optional local invitation drafts, final review, and one-time completion-code handoff. The browser continues to display server-owned progress rather than asserting provider mutations: schema rows describe the canonical resources that the server will validate or reconcile, and completing the confirmation does not add a browser-side storage write.

After `/bootstrap/complete` succeeds, the returned authenticated session is published through the existing auth-session transition before any invitation is issued through the existing owner-protected invitation workflow. Recovery and invitation codes remain in component-local memory, are marked as visually sensitive, and are scrubbed from retained refs and state on dismissal or unmount.

## Canonical schema review

| Provider | Canonical resource rows shown for confirmation                                                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Notion   | `Collab Teams`, `Collab Users`, `Collab Memberships`, `Collab Projects`, `Collab Work Areas`, `Collab Documents`                                                                                  |
| Obsidian | `teams.collab.yaml`, `users.collab.yaml`, `memberships.collab.yaml`, `projects.collab.yaml`, `work-areas.collab.yaml`, `personal-settings.collab.yaml`, `agents.collab.yaml`, `collab/documents/` |

The review says that each row is awaiting server validation and that unknown schema is not overwritten. Provider tests and bootstrap responses remain the authority for whether storage is configured, healthy, or prepared.

## Invitation and one-time-code behavior

- Draft rows collect prospective user ID, display name, optional title, and `member` or `observer` role. Zero rows is valid; non-submitted rows are local, non-secret state and are not persisted to cache, browser storage, URLs, cookies, or logs.
- Bootstrap completion returns the recovery code and normal session. The session is published first; invitation issuance begins only after that transition succeeds and only when the returned session carries team invitation-management authority.
- Invitation issuance is serial and dispatches only `pending` rows. `issued` rows retain their displayed one-time codes, while a failed or unknown response permanently marks that row `failed` in this handoff and never automatically replays it.
- A continuation control appears only when later, never-attempted `pending` rows remain. Its label states that it continues unattempted rows; when none remain, the failed-row inspection guidance remains and no retry control is shown.
- An unknown response warns that the server may have accepted the request. The operator must inspect team administration and rotate or replace there instead of risking a duplicate issue from setup.
- The completion effect restores its mounted ref on every setup pass, including React StrictMode's setup-cleanup-setup cycle. Async continuations stop after a real unmount, and cleanup scrubs all one-time plaintext held in refs.

## Stable visual contract

| Component selector       | Important slots and states                                                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `setup-stepper`          | `progress-summary`, `step-list`, `current-step`; `current`, `visited`, `upcoming`                                                             |
| `schema-review-panel`    | `resource-list`, `resource-row`, `resource-state`, `confirm-action`, `status`                                                                 |
| `invitation-member-list` | `member-list`, `member-row`, `empty-state`, `add-action`, `remove-action`, `error-summary`, `primary-action`                                  |
| `setup-review`           | `storage-summary`, `team-summary`, `invitation-summary`, `complete-action`                                                                    |
| `setup-completion`       | `setup-recovery-code`, `invitation-code-list`, `invitation-code-row`, `code-value`, `issue-state`, `retry-action`, `dismiss-action`, `status` |

Error summaries are linked to invalid draft fields and focusable. Interactive controls have a minimum 44px target, layout contracts collapse for narrow viewports, motion is removed under `prefers-reduced-motion`, and the feature stylesheet uses semantic Display System variables rather than feature-local color, radius, shadow, type-size, or type-weight literals.

## Verification

| Check                                                                                                                                                                          | Result                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm --prefix apps/web/react run typecheck`                                                                                                                                    | Passed                                                                                                                                                                                |
| `npm --prefix apps/web/react run lint`                                                                                                                                         | Passed with three pre-existing unrelated warnings: two unnecessary `version` dependencies in `ToolsPanel.tsx`, and one Fast Refresh export warning in `PresetToolRuntimeProvider.tsx` |
| `npm --prefix apps/web/react run build`                                                                                                                                        | Passed all five Vite build stages; retained the informational client chunk advisory (`627.36 kB`, `179.64 kB` gzip, above 500 kB)                                                     |
| Targeted Prettier check on the two source files and this report                                                                                                                | Passed                                                                                                                                                                                |
| Static checks for browser persistence/logging of one-time values, inline styles, feature-local visual literals, sensitive markers, pending-only issuance, and stable selectors | Passed                                                                                                                                                                                |

## Residuals

- This slice does not add a component-test or browser-capture harness because package and root configuration are explicitly outside its ownership. The wider W-02 browser/viewport/contrast matrix remains an external completion-audit item.
- No live Notion or Obsidian mutation was performed by this audit. Provider truth still comes from the protected server test and bootstrap progress contracts.
- A failed or unknown invitation response is intentionally not recoverable by replaying the same row in this setup view. Team-administration inspection and, when needed, rotation or replacement remain the safe recovery path.
- The existing lint warnings and build chunk advisory above are unchanged and unrelated to this bounded UI correction.

## Coordinator Provenance Amendment — 2026-08-06

```text
execution_mode: orca_orchestration
executor: Codex setup visual-contract correction worker
task_or_agent_ref: task_066ef18afa70 / ctx_912af66f1e45
started_at: 2026-08-05T11:37:34Z
completed_at: 2026-08-05T12:11:23.728Z
files_written: StartupGate.tsx; startup-gate.module.css; this report
provenance_check: valid successful worker report msg_8e7d29ff21f4 matches the task, dispatch, terminal, and file set
evidence_inspected: active Phase 5 contract, reports 20 and 50, current StartupGate, Display System conventions, and protected invitation/session contracts
accepted_findings: schema confirmation, local invitation drafts, session-first issuance, one-time-value handling, responsive selectors, and retry semantics were implemented
rejected_or_non_applicable_findings: no backend authority expansion, live-provider claim, or automatic replay of unknown invitation results was accepted
unresolved_or_stop_findings: complete browser visual review and team-admin recovery for unknown outcomes remained separate
validation_refs: Web typecheck; lint; build; targeted Prettier; static sensitive-value and selector scans
residual_risk: known lint warnings, chunk advisory, and external live-provider evidence remained
```
