# Phase 9 Lane C Web Delivery Revalidation

Date: 2026-08-05

Decision: **REJECT**

This independent revalidation confirms that the correction added the planned
member facade, bounded the audited Web error paths, and marked the previously
identified sensitive values. It does not confirm the correction report's
overall `ACCEPT_WITH_RESIDUAL` decision. Capability loss can leave the protected
member list in React Query memory, the member role editor loses focus and does
not own its required selector slots, the storage loading spinner still rotates
under reduced motion, the storage key reveal target remains 32 px wide, and the
storage surface still gets most of its type/spacing/radius/motion treatment from
the legacy literal `stm-*` scale.

No current Phase 9 browser, screenshot, accessibility-tree, capture-preflight,
or target/current parity artifact was available. Those missing artifacts remain
missing proof; they are not the basis for the source-defect findings below. No
external provider or service was called, and no source, test, configuration,
manifest, active plan, or existing report was edited.

## Scope

Read in full:

- immutable audit `30-web-delivery.md`;
- correction report `60-web-delivery-correction.md`;
- the Phase 6 selector, responsive, Display System, target, and reduced-motion
  contract selected by those reports; and
- the current React authority projection, session transition/cache logic,
  member and invitation resources/workflows/queries/components, onboarding,
  storage panel/forms, scoped styles, shared `stm-*`/spinner styles, and all
  three focused Web tests.

The worktree was already broadly dirty. Validation and this report preserved
all pre-existing changes.

## Criterion Decisions

| Criterion                              | Decision                 | Revalidation result                                                                                                                                                                                                                                                                  |
| -------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Capability-gated member administration | **REJECT**               | Read and mutation contracts are present, but a capability-loss transition can unmount the member query before its `enabled=false` cleanup runs, and principal-context clearing omits the actual `team-members-administration` key.                                                   |
| Bounded recovery UI and errors         | **ACCEPT_WITH_RESIDUAL** | Audited callers supply bounded copy, upstream bodies are ignored when that copy is supplied, and setup/storage/member recovery paths render generic errors. DOM/browser observation of every conflict, retry, session-loss, and terminal/recoverable path is still absent.           |
| Sensitive-field capture boundaries     | **ACCEPT_WITH_RESIDUAL** | Static inventory now covers bootstrap/storage credentials, provider/resource values, recovery values, configured URL, invitation input/code/identities, and member identity. There is no current capture preflight proving that released evidence excludes or empties those regions. |
| Accessibility, focus, and live regions | **REJECT**               | Headings, error summaries, and pending status regions are substantially improved, but opening the member role editor removes the focused trigger without focusing the editor, and cancel/save likewise have no explicit return-focus owner.                                          |
| Reduced motion                         | **REJECT**               | The corrected startup and invitation indicators become static, but storage loading still renders global `cs-spinner`, whose infinite rotation has no reduced-motion override.                                                                                                        |
| 44 px targets                          | **REJECT**               | Most corrected controls have 44 px minimum height, but the Obsidian key-reveal control remains explicitly 32 px wide. A height-only local override cannot make it a 44 by 44 target.                                                                                                 |
| Canonical selectors and `data-state`   | **REJECT**               | Stable identities were added, but `member-role-editor` excludes its save/cancel/status/error slots, confirmation uses non-contract state `open`, and retryable setup recovery is always labeled `terminal-error`.                                                                    |
| Display System consistency             | **REJECT**               | The new scoped CSS uses semantic tokens and has no feature-local hex/RGB/literal radius/shadow, but the storage surface still relies on the legacy `--fs-*` and literal pixel/radius scale in shared `settings-modal.css`.                                                           |
| Storage panel styling                  | **REJECT**               | Inline styles were removed and the status values gained a small semantic module, but the adapter/forms remain predominantly `stm-*`, inherit the reduced-motion defect, and retain the 32 px-wide key control.                                                                       |

## Findings

### R-01 — protected member cache is not cleared on capability loss

Positive evidence:

- The read boundary uses `unknown`, validates the role, transitions, action
  flags, and optional display fields, and returns bounded validation copy
  (`team-members-administration-resource.ts:24-80`).
- PATCH sends only `{ role }`; DELETE sends no body
  (`manage-team-members.ts:12-31`).
- The member query has no scope, and therefore cannot fetch, until both Team
  scope and capability are present
  (`use-team-administration-query.ts:16-43`).
- The focused resource/workflow tests pass.

Blocking defect:

`TeamAdministrationPanel` renders `MemberAdministration` only while
`authority.canManageMembers` is true
(`TeamAdministrationPanel.tsx:93-107`). On capability loss the component is
therefore unmounted; its query hook never renders with `canManageMembers=false`,
so the cleanup effect at `use-team-administration-query.ts:33-37` cannot run.
The session transition fallback also cannot remove this cache: the actual query
root is `team-members-administration`, while
`PRINCIPAL_CONTEXT_QUERY_ROOTS` contains only `team-members`
(`use-session-query.ts:17-33`).

This does stop further member fetches and hides the UI, but it does not satisfy
the correction's claim that capability loss cancels and removes the old
protected query. The stale member projection can remain in browser memory until
normal cache collection or another explicit clear.

### R-02 — bounded error copy is source-accepted; runtime matrix is missing

`httpJson` skips `readErrorBody` when a caller supplies `errorMessage` and uses
that bounded copy for the thrown `AppError`
(`application/http/http-client.ts:35-61`). The focused test supplies an
upstream credential-like message and proves the visible error remains the
generic caller copy (`http-client.test.ts:4-22`).

The reviewed onboarding, storage status/test, member read, role change, and
removal calls all supply bounded `errorMessage`. Storage fetch/test rendering
does not use `fetchError.message`, provider diagnostic text, or `result.error`;
it renders closed generic copy. Setup still renders `cause.message`, but in the
audited paths that cause is the bounded `AppError` created by `httpJson`.

This criterion remains `ACCEPT_WITH_RESIDUAL` because there is no current DOM
or browser evidence for 401/403/404/409, retryable provider failure, save/sync
failure, or terminal/manual recovery announcements and focus.

### R-03 — sensitive boundaries are source-accepted; capture proof is absent

The static inventory now marks:

- bootstrap token, Notion resource ID, Obsidian endpoint/Vault ID, and storage
  credential (`StartupGate.tsx:216-230`, `:371-431`);
- one-time recovery code and correlation/operation recovery panel
  (`StartupGate.tsx:557-575`, `:671-678`);
- invitation code, issue identities, list identities, reconciliation reference,
  and one-time code dialog;
- member identity wrapper (`MemberAdministration.tsx:258-262`); and
- preset Notion/Obsidian credential inputs and the configured Obsidian URL
  (`NotionSetupForm.tsx:121-136`, `ObsidianSetupForm.tsx:144-206`,
  `StoragePanel.tsx:353-361`).

No reviewed credential/recovery value is stored in the storage Zustand store or
placed in a selector value. Acceptance is residual because the repository has
no current capture manifest or preflight showing that every sensitive element
is empty or excluded before release. Names, IDs, titles, timestamps, and counts
also still need a declared dynamic-slot policy in real captures.

### R-04 — member editor focus transfer is incomplete

Setup headings and setup error summaries now receive programmatic focus;
provider/list errors use focusable alerts; pending actions use polite status
regions; forbidden routing provides a return action. Those are valid
corrections.

The new member editor introduces a separate source defect. `beginEdit` only
sets state (`MemberAdministration.tsx:103-107`). The triggering `역할 변경`
button is then replaced by the editor and its cancel/save actions
(`:263-370`), but there is no role-field ref, `autoFocus`, layout/effect focus,
or trigger ref for return focus. Keyboard focus can therefore fall back to the
document when the editor opens, and cancel/save do not restore a deterministic
row action target. No component test covers this transition.

### R-05 — storage loading still rotates under reduced motion

The correction to the startup spinner is real:
`startup-gate.module.css:304-315` sets `animation: none`, and invitation entry
does the same for its pending indicator.

`StoragePanel` still renders `<span className="cs-spinner">` in its loading
state (`StoragePanel.tsx:289-300`). The imported global definition applies
`animation: cs-spin 0.7s linear infinite`
(`apps/web/shared/styles/app.css:350-357`) and neither that shared file nor the
storage module supplies a `prefers-reduced-motion` override. This is a direct
source defect independent of missing browser evidence.

### R-06 — one storage control is not a 44 by 44 target

The storage module gives form buttons, inputs, and selects `min-height: 44px`
(`storage-panel.module.css:1-5`). The Obsidian key-reveal button uses
`stm-setup-btn--icon` (`ObsidianSetupForm.tsx:198-206`), whose shared rule is
explicitly `width: 32px; height: 32px`
(`settings-modal.css:1347-1358`). The local height override yields at most a
32-by-44 target because there is no `min-width: 44px` or equivalent. This fails
the Phase 6 pointer-target contract at source level.

### R-07 — selector grammar remains non-canonical

Three independent defects remain:

1. The `member-role-editor` component closes after only `role-field` and
   `title-field`; `cancel-action`, `save-action`, and pending `status` are row
   siblings, while `error-summary` belongs to the parent section
   (`MemberAdministration.tsx:263-303`, `:319-385`). The required editor
   component contract is therefore not capturable as one stable subtree.
2. `InvitationActionConfirmation` emits `data-state="open"`
   (`InvitationActionConfirmation.tsx:58-60`), but `open` is not in the accepted
   closed state enum.
3. A failed setup operation always emits `data-state="terminal-error"` even
   when `operation.failure.retryable` is true and a recover action is rendered
   (`StartupGate.tsx:658-703`). The selector misstates the recovery class.

Selectors remain free of plaintext codes and dynamic identities, but that
positive property does not cure the grammar and ownership defects.

### R-08 — storage styling is still based on the legacy literal scale

The corrected scoped files use semantic color, typography, spacing, radius,
shadow, focus, and motion variables. The focused literal scan found no local
hex/RGB color or literal radius/shadow in onboarding, team administration, or
the storage module. The application also loads the public Display System style
entries in `main.tsx`.

However, `StoragePanel`, `AdapterCard`, `NotionSetupForm`, and
`ObsidianSetupForm` still use `stm-adapter-*`, `stm-row`, `stm-section`, and
`stm-setup-*` for most of their rendering. The owning shared rules retain a
literal layout/type/radius scale, for example:

- adapter padding/gaps and 10 px/8 px radii
  (`settings-modal.css:275-316`);
- setup animation, 12 px/10 px/8 px spacing, `--fs-11`/`--fs-12`, and 7 px
  radii (`:430-568`); and
- the 32 px/6 px icon button (`:1347-1358`).

Removing inline styles from `StoragePanel` was useful, but it did not resolve
the original audit's legacy-`stm-*` Display System drift. The storage form also
inherits that global fade-in animation without a local reduced-motion override.

## Missing Browser Evidence (not source defects)

The command below found no non-Markdown Phase 9 artifact:

```sh
find docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-phase9-hardening -type f ! -name '*.md' -print
```

Result: exit 0, no files. No coordinator message supplied separate browser
evidence during this revalidation.

The following remain unproved at runtime even after fixing the source defects:

1. owner/member/observer/storage-admin-only/dual-authority, Team switch,
   session loss, capability loss, 401/403/404/409, conflict, removal, expiry,
   rotate/revoke/recover, stuck, and manual-review states;
2. keyboard order, editor and error focus, native-dialog trap/Escape/return
   focus, and actual live-region announcements;
3. reduced-motion computed styles and static pending states;
4. computed 44-by-44 targets, 200% zoom, long Korean/English content, constrained
   settings widths, overflow, and every required viewport boundary;
5. the required light/dark theme, font, and compact/default/comfortable scale
   matrix;
6. sensitive capture preflight and target/current parity pairs.

These omissions are residual evidence gaps. R-01 and R-04 through R-08 are
separately provable from source and do not depend on a browser run.

## Validation Commands And Results

### Focused and package gates

| Exact command                                                                                                                                                                                                                                                              | Result                                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run --config apps/web/react/vite.config.ts apps/web/react/src/application/http/http-client.test.ts apps/web/react/src/application/resources/team-members-administration-resource.test.ts apps/web/react/src/application/workflows/manage-team-members.test.ts` | **Passed**: Vitest 4.1.8, 3 files, 5 tests. These are application-boundary tests; there are no component/runtime tests for capability loss, focus, selectors, targets, or motion. |
| `npx tsc -p apps/web/react/tsconfig.app.json --noEmit`                                                                                                                                                                                                                     | **Passed** with no output.                                                                                                                                                        |
| `npm --prefix apps/web/react run typecheck`                                                                                                                                                                                                                                | **Failed**, exit 2, before Web checking with the existing `TS6310` project-reference/`--noEmit` diagnostics across shared/component references.                                   |
| `npm --prefix apps/web/react run lint`                                                                                                                                                                                                                                     | **Passed** with 0 errors and 4 warnings: `App.tsx` (1), `ToolsPanel.tsx` (2), `PresetToolRuntimeProvider.tsx` (1).                                                                |
| `npm --prefix apps/web/react run build`                                                                                                                                                                                                                                    | **Passed**. Vite built RSC/client/SSR; retained the existing 604.06 kB main-client chunk advisory.                                                                                |
| `npm --prefix apps/web/react run format:check`                                                                                                                                                                                                                             | **Failed**: 179 existing source files reported style issues.                                                                                                                      |
| `git diff --check -- apps/web/react`                                                                                                                                                                                                                                       | **Passed**.                                                                                                                                                                       |

The relevant-file format command was:

```sh
npx prettier --check apps/web/react/src/application/http/http-client.ts apps/web/react/src/application/http/http-client.test.ts apps/web/react/src/application/authorization/session-authority.ts apps/web/react/src/application/authorization/use-session-authority.ts apps/web/react/src/application/queries/use-session-query.ts apps/web/react/src/application/queries/use-team-administration-query.ts apps/web/react/src/application/resources/team-members-administration-resource.ts apps/web/react/src/application/resources/team-members-administration-resource.test.ts apps/web/react/src/application/workflows/manage-team-members.ts apps/web/react/src/application/workflows/manage-team-members.test.ts apps/web/react/src/features/onboarding/StartupGate.tsx apps/web/react/src/features/onboarding/startup-gate.module.css apps/web/react/src/features/team-administration/TeamAdministrationPanel.tsx apps/web/react/src/features/team-administration/MemberAdministration.tsx apps/web/react/src/features/team-administration/InvitationAdministration.tsx apps/web/react/src/features/team-administration/team-administration.module.css apps/web/react/src/pages/preset/preset-slot-content.tsx apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx apps/web/react/src/pages/preset/panels/storage/NotionSetupForm.tsx apps/web/react/src/pages/preset/panels/storage/ObsidianSetupForm.tsx apps/web/react/src/pages/preset/panels/storage/storage-panel.module.css
```

Result: **failed** only on
`apps/web/react/src/application/queries/use-session-query.ts`. No formatting
mutation was made. This hygiene failure is not the functional rejection basis,
but it means the correction report's validation statement is not a green gate
for the full revalidated path.

### Static source checks

| Exact command                                                                                                                                                                                                                                                                                                                                                                                           | Result                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rg -n "data-visual-sensitive=\"true\"" apps/web/react/src/features/onboarding apps/web/react/src/features/team-administration apps/web/react/src/pages/preset/panels/storage`                                                                                                                                                                                                                          | Found the expected onboarding, invitation, member, recovery, preset credential, and configured-URL boundaries.                                                                                             |
| `rg -n "fetchError\.message\|diagnostics\.map\|result\.error\|cause\.message\|errorMessage:" apps/web/react/src/features/onboarding/StartupGate.tsx apps/web/react/src/pages/preset/panels/storage apps/web/react/src/application/http/http-client.ts apps/web/react/src/application/resources/team-members-administration-resource.ts apps/web/react/src/application/workflows/manage-team-members.ts` | Relevant HTTP callers use bounded `errorMessage`; no provider diagnostic/result or `fetchError.message` rendering matched. Setup `cause.message` sites remain but receive those bounded `AppError` values. |
| `rg -n "style=\{" apps/web/react/src/pages/preset/panels/storage apps/web/react/src/features/onboarding apps/web/react/src/features/team-administration`                                                                                                                                                                                                                                                | No matches.                                                                                                                                                                                                |
| `rg -n "#[0-9a-fA-F]{3,8}\|rgba?\(\|border-radius:[[:space:]]*[0-9]\|box-shadow:[[:space:]]*[0-9]" apps/web/react/src/features/onboarding/*.css apps/web/react/src/features/team-administration/*.css apps/web/react/src/pages/preset/panels/storage/*.css`                                                                                                                                             | No matches in the scoped feature CSS.                                                                                                                                                                      |
| `rg -n "cs-spinner\|animation: cs-spin\|prefers-reduced-motion\|animation: none" apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx apps/web/react/src/pages/preset/panels/storage/storage-panel.module.css apps/web/shared/styles/app.css apps/web/react/src/features/onboarding/startup-gate.module.css apps/web/react/src/features/onboarding/invitation-code-entry.module.css`         | Confirmed static startup/invitation overrides and the unoverridden global storage spinner rotation.                                                                                                        |
| `rg -n "\.form :global\|stm-setup-btn--icon\|width: 32px\|height: 32px\|min-height: 44px" apps/web/react/src/pages/preset/panels/storage/storage-panel.module.css apps/web/shared/styles/settings-modal.css apps/web/react/src/pages/preset/panels/storage/ObsidianSetupForm.tsx`                                                                                                                       | Confirmed height-only 44 px override and 32 px icon width.                                                                                                                                                 |
| `rg -n "member-role-editor\|data-state=\{pending \? 'pending' : 'open'\}\|data-slot=\"(role-field\|title-field\|save-action\|cancel-action\|error-summary\|status)\"" apps/web/react/src/features/team-administration/MemberAdministration.tsx apps/web/react/src/features/team-administration/InvitationActionConfirmation.tsx`                                                                        | Confirmed editor slot ownership gaps and non-contract `open` state.                                                                                                                                        |

## Re-Audit Exit Conditions

1. Clear `team-members-administration` on authority transitions and prove
   capability-loss/Team-switch cleanup with a query-client or component test.
2. Give the member role editor deterministic entry and return focus and keep
   its required selector slots inside the component contract.
3. Disable the storage spinner/form animation under reduced motion and make
   every storage control at least 44 by 44 CSS pixels.
4. Replace non-contract selector states and distinguish retryable from terminal
   setup recovery.
5. Move the storage adapter/forms off the legacy literal `stm-*` presentation
   scale or obtain an explicit accepted contract change; keep semantic tokens
   and scoped styling.
6. Re-run the focused/package gates and the coordinator-owned browser,
   accessibility, theme/font/scale, viewport, capture-preflight, and parity
   matrix.
