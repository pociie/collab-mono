# Phase 9 Lane C — Web Delivery Audit

## Decision

**REJECT**

The current React source has useful capability, cache, semantic-token, selector,
and invitation-secret foundations, but Lane C cannot be accepted as a
missing-browser-proof-only residual. The source still omits the planned owner
member-administration UI, leaves several setup/storage secrets and dynamic
identifiers outside capture boundaries, presents server-derived error text in
setup/storage surfaces, and does not meet the accepted focus, field-association,
forbidden-state, pointer-target, or reduced-motion contracts. In addition, the
historical browser evidence covers only a small subset of the required current
matrix and contains no current target/current visual-parity pairs.

This was a read-only audit of the current dirty worktree. No external provider
was called, and no source, style, configuration, fixture, manifest, or plan file
was changed.

## Scope And Sources

Read in full:

- `20260805-phase9-hardening/00-shared-evidence.md`;
- Phase 4C React implementation, browser review, fan-in, and validation reports;
- the Phase 6 Web invitation contract, invitation-entry report,
  owner-invitation report, fan-in, and validation report; and
- the Phase 7 Web authorization UX, fan-in, and validation reports.

Inspected current React onboarding, session authority/query handling, invitation
administration, preset capability routing, storage administration/forms, scoped
styles, Display System imports, and stable/sensitive selector usage. The active
plan remains the acceptance source: owner member and invitation administration
is required at lines 1433–1439 and 1789–1799, while the complete React evidence
matrix is named at lines 2158–2176 and 2320–2325.

## Findings

### C-01 — Owner member administration is not implemented (blocking source defect)

The accepted UI contract says owners see both team-member and invitation
management, and Phase 6 work item 5 requires owner member/invitation management
(`storage-bootstrap-invitation-access-loop-plan.md:1433-1439`, `:1789-1799`).
Current Web source has no `team-members` administration resource/query/workflow,
no `member-administration` or `member-role-editor` component, and no role-change
or removal presentation. `TeamAdministrationPanel` renders only
`InvitationAdministration` and explicitly tells users that member role changes
and removal are still future work
(`apps/web/react/src/features/team-administration/TeamAdministrationPanel.tsx:59-68`).

This is not a browser-evidence gap. It is a missing planned surface and also
means the accepted `team:members:manage` projection is unused by settings
routing: the category is gated only by `canManageInvitations`
(`apps/web/react/src/pages/preset/preset-slot-content.tsx:19-25`).

### C-02 — Sensitive capture boundaries are incomplete (blocking source defect)

Static inventory finds only two capture boundaries in all current Web source:
the public invitation input and one-time invitation-code dialog
(`InvitationCodeEntry.tsx:178`, `OneTimeInvitationCodeDisplay.tsx:69-70`). Those
two uses are correct, and the one-time invitation status region does not repeat
the code (`OneTimeInvitationCodeDisplay.tsx:82-105`).

The following current UI values have no `data-visual-sensitive="true"` wrapper:

- bootstrap token (`StartupGate.tsx:216-230`);
- Notion parent ID, Obsidian endpoint/Vault ID, and bootstrap storage credential
  (`StartupGate.tsx:359-400`);
- one-time administrator recovery code (`StartupGate.tsx:507-524`);
- recovery correlation/operation ID (`StartupGate.tsx:594-608`);
- preset Notion token (`NotionSetupForm.tsx:94-125`); and
- preset Obsidian API URL/key (`ObsidianSetupForm.tsx:119-136`, `:141-183`).

The storage status view also renders the configured Obsidian URL directly
without a dynamic/sensitive capture boundary
(`StoragePanel.tsx:304-312`). Consequently, an automated capture cannot prove
the Phase 9 rule that credentials, URLs, provider IDs, request/correlation IDs,
and sensitive values are absent. A non-empty recovery or credential capture
would be released unless the capture runner knew undocumented selectors.

### C-03 — Setup and storage errors can render unbounded server text (blocking source defect)

`httpJson` parses arbitrary response text and gives it precedence over each
caller's bounded `errorMessage` (`application/http/http-client.ts:28-36`,
`:54-62`). The setup flow then renders `cause.message` for bootstrap unlock,
storage test, team provisioning, completion, and resume
(`StartupGate.tsx:199-203`, `:300-304`, `:470-472`, `:493-495`, `:555-558`).
The storage panel similarly renders `fetchError.message` for non-403/404
responses (`StoragePanel.tsx:231-240`), and the provider forms render diagnostic
messages returned by the storage tests (`NotionSetupForm.tsx:130-147`,
`ObsidianSetupForm.tsx:188-206`).

Even if every present server happens to sanitize these bodies, the React
boundary does not enforce it. This contradicts the generic-error contract and
prevents Lane C from proving that provider bodies, IDs, URLs, or request details
cannot reach visible or captured UI.

### C-04 — Setup/storage keyboard, focus, and live-region contracts are incomplete (blocking source defect)

`SetupUnlock` is the only setup state that supplies and focuses a heading ref
(`StartupGate.tsx:171-181`, `:209-215`). `StartupShell` makes its heading
programmatically focusable only when such a ref is supplied
(`StartupGate.tsx:775-799`), while storage, team, review, completion, and
recovery transitions call it without one. Focus can therefore be left on a
removed action after a step transition.

Setup errors are visible `role="alert"` paragraphs, but they have no
`tabIndex={-1}`, error-summary ref/focus, or consistent field linkage
(`StartupGate.tsx:402-405`, `:577-580`, `:609-612`, `:681-689`). Pending setup
actions generally update button copy only; they are not exposed through a
polite status region. The preset storage forms use visual `div` labels rather
than persistent `<label>`/input associations and their async result containers
have neither alert/status semantics nor focus handling
(`NotionSetupForm.tsx:94-147`, `ObsidianSetupForm.tsx:119-206`).

Invitation administration is stronger: action errors receive focus and
non-secret success/pending results use live regions
(`InvitationAdministration.tsx:326-345`). Its initial list-load failure,
however, is an unfocused alert (`:348-359`). Forbidden states have neither a
focusable/focused heading nor the required `return-action`
(`TeamAdministrationPanel.tsx:22-56`,
`InvitationAdministration.tsx:261-273`). Capability loss in preset routing
silently substitutes the General category rather than presenting the specified
safe forbidden state (`preset-slot-content.tsx:34-36`, `:56-63`).

The Phase 6 narrow-screen contract requires 44 px pointer targets. Team admin
buttons default to 40 px, while the narrow override raises only row and dialog
actions; the issue-form cancel action and section action remain 40 px
(`team-administration.module.css:50-62`, `:358-385`).

### C-05 — Reduced motion still rotates the startup spinner (blocking source defect)

The accepted contract explicitly says reduced motion must remove spinner
rotation and that the slower Phase 4 spinner is not acceptable
(`20260728-phase6-invitations/20-web-invitation-contract.md:666-678`). Current
startup CSS still changes the infinite spinner to a 1.2 second animation instead
of disabling it (`startup-gate.module.css:285-296`). The invitation-entry
indicator correctly disables animation, and team administration bounds motion,
but the shared onboarding/startup state still fails the contract.

### C-06 — Stable selector coverage is partial (source defect)

The invitation entry, invitation rows/forms/dialogs, and closed `data-state`
values generally follow the Phase 6 selector grammar. Selector values do not
embed invitation plaintext or row identity. However:

- setup uses only the coarse `onboarding-shell` component plus a few review /
  recovery slots; storage choice, credential form, team form, setup errors,
  completion, and terminal storage error have no stable component/state/slot
  identity (`StartupGate.tsx:151-168`, `:789-800`);
- required `member-administration` and `member-role-editor` selectors are absent
  with the missing member UI;
- forbidden states omit `return-action`; and
- `invitation-recovery-state` supplies only `severity` and `description`, while
  required recover/refresh/correlation/status slots are absent or rendered
  outside the component (`InvitationAdministration.tsx:396-411`).

The accepted selector table is at
`20260728-phase6-invitations/20-web-invitation-contract.md:680-711`. The current
coverage is insufficient for deterministic state capture even before the
sensitive-boundary defects above are considered.

### C-07 — Display System use is mixed (source defect plus positive evidence)

Positive evidence: the onboarding, invitation-entry, and team-administration
scoped CSS use the loaded Display System semantic color, typography, spacing,
radius, shadow, focus, and motion variables; the static scan found no
feature-local hex/RGB palette, literal radius, or literal shadow in those three
scoped files. The application imports the Display System's public
`design-system.css`, `themes.css`, and `component-vars.css` in `main.tsx`, and
the interaction components prefer native inputs, buttons, selects, and dialogs,
as the accessibility contract recommends.

The storage administration surface still bypasses the semantic type/spacing
scale through inline pixel styles (`StoragePanel.tsx:300-350`) and relies on
legacy global `stm-*` patterns rather than exposing the stable component/state
grammar used by the new surfaces. This is source drift; no current theme/font/
type-scale browser sweep exists to demonstrate that it is harmless.

### C-08 — Server-derived capability and secret-lifetime foundations are present (accepted evidence)

The session authority projection reads `storage:manage` and team-management
capabilities from the server session, keeps storage administration independent
from Team ownership, resolves membership by active Team, and denies missing
Team scope (`session-authority.ts:17-90`). Preset navigation hides storage and
Team administration using that projection, and invitation queries are disabled
until Team scope and capability resolve; old-Team and capability-lost caches are
cancelled/removed (`use-team-administration-query.ts:11-38`). This visibility is
correctly only a client projection; server enforcement remains outside Lane C.

Invitation plaintext uses a direct uncached fetch rather than React Query,
clears before session reconciliation, has generic public rejection copy, and is
absent from selector values. The one-time owner display is a modal sensitive
boundary with explicit copy/dismiss and non-secret live feedback. These are
sound foundations, but they do not offset C-01 through C-07.

## Missing Current Browser Evidence (not reclassified as source defects)

No Phase 9/current-state capture, screenshot, accessibility snapshot, capture
manifest, or target/current baseline exists in the repository for this lane.
The available reports prove only:

- Phase 4C: Welcome, unlock, and storage choice; one accessibility snapshot and
  no horizontal overflow at `390 × 844`
  (`20260727-phase4c-provider-orchestration/50-browser-review.md:15-47`);
- Phase 6: invitation/dev-picker branching, one accepted mocked redemption,
  plaintext absence from document text after transition, and no horizontal
  overflow at 375 px
  (`20260728-phase6-invitations/99-validation-report.md:35-53`); and
- Phase 7: compile/lint/build and pure authority smoke assertions, but no
  browser evidence (`20260805-phase7-authorization/40-web-authorization-ux.md:72-88`).

The following required current browser evidence is therefore missing even if
the source defects are corrected:

1. Welcome, every durable setup/resume step, setup review/completion, retryable
   and terminal storage errors, invitation entry failures/reconciliation, owner
   member and invitation administration, forbidden/not-found, storage recovery,
   and one-time displays.
2. Owner, member, observer, storage-admin-only, dual-authority, session-loss,
   capability-loss, active-Team-switch, conflict, expiry/reissue, revoke,
   rotate, and stuck/manual-review cases without premature protected fetches.
3. Narrow `390 × 844`, intermediate `834 × 1112`, desktop `1440 × 900`, plus
   `520`, `760`, `761`, `900`, `901`, `1099`, `1280`, and `1281` CSS-pixel
   boundaries; constrained settings-container widths; 200% zoom; long Korean /
   English dynamic content; overflow and 44 px targets.
4. Light Midnight/Ivory/Sage/Rose and dark Midnight/Aurora/Ember/Cobalt, with
   Pretendard/SUIT/Noto Sans KR/System UI across compact/default/comfortable
   type scales.
5. Complete keyboard order, visible focus, transition/error-summary focus,
   native-dialog trap/Escape/return focus, live-region announcements, and
   reduced-motion static pending states.
6. Capture preflight proving every sensitive slot is empty/absent, with dynamic
   IDs/names/timestamps/counts/correlation references declared separately.
7. Visual-parity target/current pairs that compare component identity, slot
   order, typography, surfaces, density, state, and overflow without treating
   dynamic data as drift. No pixel-parity claim is made here.

These are missing-proof findings, not evidence that a specific combination is
visually broken. C-01 through C-07 are independently observable source defects.

## Validation

| Check                                                  | Result                                                                                                                         |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `npm --prefix apps/web/react run typecheck`            | **Failed** before Web source checking with the known TS6310 composite-reference / `--noEmit` diagnostics.                      |
| `npx tsc -p apps/web/react/tsconfig.app.json --noEmit` | Passed.                                                                                                                        |
| `npm --prefix apps/web/react run lint`                 | Passed with 0 errors and 4 existing warnings (`App.tsx`, `ToolsPanel.tsx`, `PresetToolRuntimeProvider.tsx`).                   |
| `npm --prefix apps/web/react run build`                | Passed; retained the existing client chunk over 500 kB advisory.                                                               |
| targeted Prettier over Lane C source                   | **Failed** on current `InvitationAdministration.tsx` and `redeem-invitation.ts`; no formatting mutation was made.              |
| `git diff --check -- apps/web/react`                   | Passed.                                                                                                                        |
| sensitive-selector inventory                           | Only the invitation input and one-time invitation-code dialog are marked; the setup/storage values listed in C-02 are not.     |
| member-admin selector/source inventory                 | No member-administration resource, query, workflow, component, or required stable selector exists.                             |
| scoped token/literal scan                              | New onboarding/invitation/team scoped CSS uses semantic variables; storage rendering retains inline type/spacing pixel values. |
| browser/external-provider execution                    | Not run. Current browser proof is explicitly reported missing; Phase 8's dormant external profile remained disabled.           |

## Exit Conditions For Re-Audit

1. Implement the already-planned server-capability-gated owner member read,
   role transition, removal, policy/conflict, cache invalidation, and selectors,
   or formally change the active plan through the coordinator-owned process.
2. Bound all setup/storage error copy at the Web boundary and add documented
   empty/absent capture preflight for every credential, recovery value, URL,
   provider/resource ID, and request/correlation reference.
3. Complete setup/storage labels, field-linked errors, focus transitions,
   live-region behavior, forbidden return/focus behavior, and narrow pointer
   targets.
4. Make reduced-motion startup pending state static and complete stable selector
   coverage for all accepted setup/recovery states.
5. Re-run the Web gates and produce current browser evidence for the exact
   matrix above, with target/current pairs and dynamic-content declarations.
