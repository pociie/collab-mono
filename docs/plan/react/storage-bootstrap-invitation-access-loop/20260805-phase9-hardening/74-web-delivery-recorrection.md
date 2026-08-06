# Phase 9 Lane C Web delivery recorrection

Date: 2026-08-05

Decision: **ACCEPT_WITH_RESIDUAL**

The six blocking source areas identified by immutable revalidation report
`73-web-delivery-revalidation.md` are corrected in the Web-owned React surface.
This report does not replace or modify that `REJECT`; it records the subsequent
source changes and their validation. Current browser, accessibility-tree,
computed-style, capture-preflight, and visual-parity evidence remains unclaimed.

## Scope

Changed only `apps/web/react/**` plus this report. No active plan, existing
report, Admin, Board, Chat, E2E, shared/global CSS, Display System token,
temporary browser artifact, or external provider/service was changed or called.

## Source corrections

### 1. Member cache cleanup on capability and session loss

- `team-members-administration` is now an explicit principal-context query
  root, so authenticated principal/capability transitions cancel and remove the
  actual protected member cache rather than the unrelated `team-members` root.
- `TeamAdministrationPanel` also observes `canManageMembers` before conditional
  rendering and clears the exact active-team administration query when the
  capability becomes false. This parent effect still runs when the child is
  omitted, closing the unmount-before-cleanup gap from R-01.
- `clearForbiddenTeamMembers` now awaits cancellation before removal, preventing
  an in-flight protected read from racing cache removal.
- Focused QueryClient tests prove both session-wide removal of
  `team-members-administration` and team-scoped capability-loss removal while
  preserving unrelated/public and other-team cache entries.

### 2. Stable member role-editor focus and selector ownership

- Opening a role editor now deterministically focuses its native role select.
  The invoking edit control and member row are tracked as ordered return-focus
  targets; cancel and successful save close the editor and restore focus to the
  trigger, falling back to the focusable row if the server projection removes
  that action.
- Generic editor failures keep the editor mounted and focus its bounded alert.
  A 409 still discards the stale draft, refetches, and focuses the section
  conflict summary; 401/403/404 continue through session/forbidden handling.
- `member-role-editor` now owns one stable subtree containing `role-field`,
  read-only `title-field`, `cancel-action`, `save-action`, conditional focused
  `error-summary`, and an always-present polite `status` region. Its states are
  the canonical `success`, `pending`, and `retryable-error` values.

### 3. Storage reduced motion and 44-by-44 target

- Storage loading no longer uses the unscoped global `cs-spinner`. The scoped
  spinner uses semantic motion/color/radius tokens and becomes fully static
  with `animation: none` under `prefers-reduced-motion: reduce`.
- The scoped form explicitly disables animation under reduced motion, and
  storage button/input/chevron transitions are disabled; the chevron transform
  is removed in that mode.
- The Obsidian API-key reveal button now has explicit 44 px minimum height,
  width, and flex basis. All storage buttons and fields retain a 44 px minimum
  target height.

### 4. Canonical selector states

- Native invitation/member confirmation dialogs now use canonical `idle` while
  open and `pending` while executing; the non-contract `open` state is gone.
- Failed bootstrap operations emit `pending` during recovery, `retryable-error`
  when the server projects a recover action, and `terminal-error` only for a
  non-retryable terminal state.
- Adapter connection status moved to `data-connection-state` so its domain enum
  is not confused with the canonical component lifecycle `data-state` grammar.

### 5. Scoped semantic storage presentation

`StoragePanel`, `AdapterCard`, `NotionSetupForm`, `ObsidianSetupForm`, and their
`MaskedTokenField` child no longer emit `stm-*` or `cs-spinner` presentation
classes. The scoped CSS module now owns adapter layout, state badges, status and
error panels, loading indicator, setup steps, labels, hints, inputs, actions,
results, checklist, masked values, and current-status rows.

The module uses the existing Display System semantic foreground/background,
border, success/warning/danger, spacing, typography, radius, font, focus, and
motion tokens. It contains no legacy `--fs-*` dependency, feature-local color,
literal font-size/radius/shadow scale, or dependency on the shared
`settings-modal.css` storage rules. Global tokens and shared CSS were not
edited.

### 6. Formatting hygiene

`use-session-query.ts` and every file touched by this recorrection were formatted
with the repository Prettier configuration. The previously reported targeted
format failure for `use-session-query.ts` is closed.

## Validation

Passed on the final source:

- `npx tsc -p apps/web/react/tsconfig.app.json --noEmit`
- `npm --prefix apps/web/react run typecheck`
- `npm --prefix apps/web/react run lint` — zero errors; four pre-existing
  warnings remain in `App.tsx`, `ToolsPanel.tsx` (two), and
  `PresetToolRuntimeProvider.tsx`
- `npm --prefix apps/web/react run build` — RSC, client, and SSR built
  successfully; the existing main-client chunk advisory remains (606.61 kB)
- focused Vitest command over session cleanup, bounded HTTP errors, member
  response parsing, and member workflows — 4 files, 7 tests passed
- targeted `npx prettier --check` over `use-session-query.ts` and every file
  touched by this recorrection
- `git diff --check -- apps/web/react` and the final report

Safe static checks also found:

- no `stm-*`, `cs-spinner`, or `--fs-*` use in the migrated storage components
  or their scoped module;
- explicit reduced-motion `animation: none` for both form and spinner;
- explicit 44-by-44 sizing for the Obsidian reveal control;
- no `data-state="open"`; and
- distinct retryable and terminal failed-setup selector branches.

## Exact residuals

No blocking source residual from R-01 or R-04 through R-08 is known after these
changes. The remaining evidence residual is runtime-only: no browser matrix was
run for actual entry/return focus, live-region announcements, reduced-motion
computed styles, computed pointer target size, theme/font/type-scale and
viewport combinations, or sensitive capture preflight/visual parity. The four
unrelated lint warnings and the existing client-chunk size advisory remain
non-blocking repository baseline output; no external provider parity is claimed.
