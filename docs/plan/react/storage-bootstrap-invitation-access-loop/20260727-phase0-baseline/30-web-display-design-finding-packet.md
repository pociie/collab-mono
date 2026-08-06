# Phase 0 Web, Display System, And Design Finding Packet

## execution_provenance

| Field               | Value                                                                                                                                                                                                                                                    |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `execution_mode`    | `orca_orchestration`                                                                                                                                                                                                                                     |
| `executor`          | Dispatched Codex worker in the active `develop-front-app` worktree                                                                                                                                                                                       |
| `task_or_agent_ref` | Task `task_af2643e8f1b6`; dispatch `ctx_97538268485d`; worker terminal `term_bb2ff53e-48ef-41c3-b765-e67b914d9b0d`; coordinator terminal `term_4296d8a2-8339-4251-ac1b-dd90fee3b0fd`                                                                     |
| `started_at`        | `2026-07-27T11:02:54+09:00` (dispatch time)                                                                                                                                                                                                              |
| `completed_at`      | `2026-07-27T11:15:04+09:00`                                                                                                                                                                                                                              |
| `files_written`     | `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase0-baseline/30-web-display-design-finding-packet.md`                                                                                                                              |
| `provenance_check`  | `orca status --json` reported a ready runtime; `orca orchestration dispatch-show --task task_af2643e8f1b6 --json` reported this worker as the active assignee for dispatch `ctx_97538268485d`. The packet was absent immediately before materialization. |

This was a review-only lane. No product source, test, fixture, package
manifest, generated design bundle, roadmap, or external storage was modified.

## evidence_inspected

### Operating and ownership evidence

- `AGENTS.md`, especially the reorganization safety and validation rules supplied
  with this task.
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase0-baseline/00-shared-evidence.md:1-156`,
  read before repository lane discovery.
- `docs/operations/agent-workflow.md:7-20`, `53-90`, and `96-104`.
- `docs/architecture/project-structure.md:37-41`, `43-65`, `99-119`, and
  `144-170`.
- `docs/architecture/module-operating-model.md:32-59`, `65-97`, and
  `164-183`.
- `config/project-structure/module-boundary-map.mjs:141-159`,
  `254-268`, and `295-324`: team collaboration, workspace, Admin, Board,
  Display System, Web Shared, and React are distinct current boundaries.
- The active roadmap's Display System/design inputs and manifest warning at
  `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md:74-124`,
  design-loop sequence at `:186-214`, Phase 0 lane at `:452-464`, Web ownership
  at `:629-640`, React contract at `:1192-1331`, Phase 0 requirements at
  `:1335-1394`, and Phase 5 scope at `:1580-1649`.

### React startup, session, routing, and query evidence

- `apps/web/react/src/main.tsx:1-30`
- `apps/web/react/src/App.tsx:29-154`, `160-304`, and `306-406`
- `apps/web/react/src/application/queries/use-session-query.ts:16-77`
- `apps/web/react/src/application/queries/use-personal-settings-query.ts:23-43`
- `apps/web/react/src/application/queries/use-navigation-query.ts:4-13`
- `apps/web/react/src/application/queries/use-team-dashboard-summary-query.ts:5-21`
- `apps/web/react/src/application/queries/use-project-workspace-query.ts:18-62`
- `apps/web/react/src/application/queries/use-revision-poller.ts:16-57`
- `apps/web/react/src/application/queries/use-storage-status-query.ts:4-15`
- `apps/web/react/src/application/queries/use-resource-query.ts:12-26`
- `apps/web/react/src/application/resources/personal-settings-resource.ts:24-42`
- `apps/web/react/src/application/resources/team-navigation-resource.ts:22-44`
- `apps/web/react/src/application/resources/project-workspace-resource.ts:23-47`
- `apps/web/react/src/application/resources/storage-status-resource.ts:13-63`
- `apps/web/react/src/lib/rsc/RemoteSlot.tsx:11-53`
- `apps/web/react/src/features/layout/frame/Sidebar.tsx:24-52` and `:62-132`
- `apps/web/react/src/pages/dashboard/index.tsx:23-55`
- `apps/web/react/src/pages/dashboard/dashboard-slots.tsx:53-98`
- `apps/web/react/src/pages/dashboard/components/workspace/document-panels.rsc.tsx:19-93`
- `apps/web/react/src/pages/dashboard/components/workspace/deadline-panel.rsc.tsx:4-19`
- `apps/web/shared/navigation/routes.ts:27-100`

### Storage workflow and reuse evidence

- `apps/web/react/src/pages/preset/components/PresetSettingsModal.tsx:14-70`
- `apps/web/react/src/pages/preset/preset-settings.client.tsx:14-73`
- `apps/web/react/src/pages/preset/preset-slot-content.tsx:14-57`
- `apps/web/react/src/pages/preset/preset-view-model.ts:13-55`
- `apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx:28-169`
  and `:172-364`
- `apps/web/react/src/pages/preset/panels/storage/AdapterCard.tsx:5-53`
- `apps/web/react/src/pages/preset/panels/storage/MaskedTokenField.tsx:3-29`
- `apps/web/react/src/pages/preset/panels/storage/NotionSetupForm.tsx:6-179`
- `apps/web/react/src/pages/preset/panels/storage/ObsidianSetupForm.tsx:6-241`
- `apps/web/react/src/pages/preset/store/storage-store.ts:6-27`
- `apps/web/react/src/application/workflows/save-storage-settings.ts:25-177`
- `apps/web/react/src/application/mutations/mutation-executor.ts:26-79`

### Display System, shared kit, accessibility, responsive, and visual evidence

- `apps/components/supporting-domain/display-system/README.md:3-65`
- `apps/components/supporting-domain/display-system/package.json:7-35`
- `apps/components/supporting-domain/display-system/styles/design-system.css:17-138`,
  `:140-205`, and `:211-261`
- `apps/components/supporting-domain/display-system/styles/themes.css:1-120`
- `apps/components/supporting-domain/display-system/styles/component-vars.css:1-54`
- `apps/components/supporting-domain/display-system/domain/display-theme/display-theme.ts:1-148`
- `apps/components/supporting-domain/display-system/domain/display-preferences/display-preferences.ts:8-26`
- `apps/components/supporting-domain/display-system/domain/display-preferences/display-preferences-policy.ts:12-40`
- `apps/components/supporting-domain/display-system/composition/browser-display-runtime.ts:29-137`
- `apps/components/supporting-domain/display-system/adapters/outbound/document-root/document-root-display-port.ts:4-13`
- `apps/web/react/src/features/display/design/useDisplayPrefs.ts:1-13`
- `apps/web/shared/styles/kit.css:20-125` and `:206-331`
- `apps/web/shared/styles/settings-modal.css:25-176`, `:330-568`,
  `:1997-2062`, and `:2160-2189`
- `apps/web/react/src/lib/rsc/SlotStatus.tsx:3-34`
- `apps/web/react/src/lib/rsc/rsc-slot.module.css:21-39`
- `apps/web/react/src/features/layout/frame/MutationErrorToast.tsx:9-62`
- `apps/web/react/index.html:1-23`
- `apps/web/shared/design-system/README.md:1-65`
- `apps/web/shared/design-system/build.mjs:1-72`
- `apps/web/shared/design-system/_ds_manifest.json:1-92`
- `e2e/AGENTS.md:1-20` and `e2e/ui/README.md:1-5`

### Personal design-agent and local loop evidence

- `.collab.artifact/agents/personal/design/agent.json:1-30`
- `.collab.artifact/agents/personal/design/instructions.md:1-14`
- `.collab.artifact/agents/personal/design/skills/manifest.json:1-19`
- `.collab.artifact/agents/personal/design/scripts/init.mjs:1-2`
- `artifacts/agent-loop/design/README.md:1-29`
- `artifacts/agent-loop/design/frontend-design-source/frontend-design-source-governance-structure.md:69-88`
  and `:129-176`
- `artifacts/agent-loop/design/visual-parity-remediation/visual-parity-remediation-governance-structure.md:45-75`,
  `:99-125`, and `:149-182`

## current_behavior

### Startup and session gate

1. React creates one Query Client, wraps the app with
   `DisplaySystemProvider`, then `QueryClientProvider`
   (`apps/web/react/src/main.tsx:8-29`).
2. `App` first requests `GET /auth/session`. It renders a loading gate, an error
   gate, `LoginScreen`, or `AuthenticatedApp` solely from the
   `authenticated` boolean (`apps/web/react/src/App.tsx:391-406`;
   `apps/web/react/src/application/queries/use-session-query.ts:19-29`).
3. The unauthenticated branch mounts `useAuthUsersQuery`, which immediately
   requests `GET /auth/users`, automatically selects the first returned user,
   and posts its `userId` to `/auth/login`
   (`apps/web/react/src/App.tsx:83-150`;
   `apps/web/react/src/application/queries/use-session-query.ts:32-59`).
   There is no bootstrap-status, invitation, setup-session, capability, or
   environment-mode query in the current React startup.
4. The authenticated branch requests personal settings using the session's
   `userId`. A `404` routes to the first-project chooser; success mounts the
   application shell (`apps/web/react/src/App.tsx:360-389`).
5. The first-project chooser requests navigation immediately, then dashboard
   summary only after it has a team id (`apps/web/react/src/App.tsx:160-189`;
   `apps/web/react/src/application/queries/use-team-dashboard-summary-query.ts:9-20`).
6. The shell defaults to `dashboard`
   (`apps/web/shared/navigation/routes.ts:99-100`). Its `WorkspaceLoader`
   reuses the personal-settings cache, applies those settings to Zustand in an
   effect, and only enables project snapshot loading once team, project, and
   user ids are truthy
   (`apps/web/react/src/application/queries/use-project-workspace-query.ts:18-56`).

### Query readiness after the session gate

- The top-level gate prevents authenticated application components from
  mounting while `/auth/session` is unauthenticated. It does **not** establish
  a capability-bearing or authorized team/project context because
  `AuthSessionDto` contains only `authenticated` and user fields
  (`apps/web/react/src/application/queries/use-session-query.ts:4-17`).
- Immediately after personal settings succeed, `WorkspaceLoader` and `AppBody`
  mount together (`apps/web/react/src/App.tsx:381-387`). Store hydration occurs
  in a post-render effect
  (`apps/web/react/src/application/queries/use-project-workspace-query.ts:30-34`).
  During the initial shell render, Sidebar creates team-navigation and
  member-profile RSC endpoints even when store ids are still empty
  (`apps/web/react/src/features/layout/frame/Sidebar.tsx:24-43`, `:62-84`,
  and `:115-116`). `RemoteSlot` has no `enabled` predicate; mounting it starts
  a fetch and retries failures (`apps/web/react/src/lib/rsc/RemoteSlot.tsx:42-53`).
- The default dashboard independently mounts `useStorageStatusQuery` in its
  header and document board
  (`apps/web/react/src/pages/dashboard/dashboard-slots.tsx:55-60`;
  `apps/web/react/src/pages/dashboard/components/workspace/document-board.client.tsx:27-35`).
  That query always loads and performs `GET /team-admin/storage` and
  `GET /workspace-admin/storage` concurrently
  (`apps/web/react/src/application/queries/use-storage-status-query.ts:4-15`;
  `apps/web/react/src/application/resources/storage-status-resource.ts:13-30`).
  It has no capability or authorized-context predicate.
- The dashboard's document viewer and deadline slots likewise build workspace
  RSC requests from the current store ids without an enable guard
  (`apps/web/react/src/pages/dashboard/index.tsx:23-43`;
  `apps/web/react/src/pages/dashboard/components/workspace/document-panels.rsc.tsx:70-75`;
  `apps/web/react/src/pages/dashboard/components/workspace/deadline-panel.rsc.tsx:4-9`).
- In contrast, the project snapshot correctly waits for all three scope ids
  (`apps/web/react/src/application/queries/use-project-workspace-query.ts:46-56`).
  The revision poller is weaker: it starts from team id alone, even though its
  invalidation effect later requires team, project, and user
  (`apps/web/react/src/application/queries/use-revision-poller.ts:23-40`).

### Storage settings workflow and UI

- The settings modal is available from the authenticated shell. It is not
  rendered while closed (`apps/web/react/src/pages/preset/components/PresetSettingsModal.tsx:35-70`),
  and `StoragePanel` mounts only when the unconditional settings category is
  selected (`apps/web/react/src/pages/preset/preset-slot-content.tsx:35-55`;
  `apps/web/react/src/pages/preset/preset-view-model.ts:13-41`).
- When mounted, `StoragePanel` loads the merged team/workspace status, reads
  active team/project/user ids from the workspace store, and optionally loads
  the team's work-area catalog
  (`apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx:174-193`).
- Connection tests post the supplied Notion or Obsidian credential to both
  Admin and Workspace endpoints in parallel, combine both responses, and
  require both to pass
  (`apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx:109-169`).
- Save workflows configure both services, optionally activate both, then run
  sync, status/navigation/catalog/workspace refresh, RSC revalidation, session
  invalidation, personal-settings invalidation, and global RSC storage
  invalidation (`apps/web/react/src/application/workflows/save-storage-settings.ts:76-114`
  and `:127-177`).
- The Notion and Obsidian forms are callback-driven presentation components and
  already model input, testing, saved/reset, success/error, disabled, and save
  states (`NotionSetupForm.tsx:12-81`, `:83-179`;
  `ObsidianSetupForm.tsx:11-90`, `:92-241`). The surrounding `StoragePanel`,
  status query, and save workflows are not bootstrap-neutral: they assume an
  authenticated workspace scope and trigger project/workspace refreshes.
- Verified credential values are kept in a non-persisted Zustand store for the
  current browser runtime (`apps/web/react/src/pages/preset/store/storage-store.ts:6-27`).
  The files inspected do not write these credential values to `localStorage`,
  but this in-memory secret lifetime still needs an explicit Phase 5 contract.

### Display System and shared web composition

- React consumes Display System through documented public subpaths:
  `react`, `read-model`, and `styles/*`
  (`apps/web/react/src/main.tsx:4-16`;
  `apps/components/supporting-domain/display-system/README.md:49-60`).
- The Display System owns reusable preference/theme/style support and explicitly
  does not own product workflow or product-specific page composition
  (`apps/components/supporting-domain/display-system/README.md:11-31`,
  `:62-65`).
- The base token file defines semantic surface, foreground, border, intent,
  type-role, spacing, radius, elevation, motion, and layout variables, plus a
  global `:focus-visible` treatment
  (`apps/components/supporting-domain/display-system/styles/design-system.css:18-138`
  and `:157-204`).
- Supported preference dimensions are two modes, mode-compatible color themes,
  four font families, and three font scales
  (`apps/components/supporting-domain/display-system/domain/display-theme/display-theme.ts:1-28`,
  `:37-109`, and `:111-148`). Preference sanitization prevents a theme-mode
  mismatch (`display-preferences-policy.ts:12-40`).
- The browser runtime persists only display preferences under `collab:prefs`,
  applies `data-theme`, `data-color-theme`, `data-font-family`, and
  `data-font-scale` to the document root, and broadcasts preference changes
  (`browser-display-runtime.ts:39-85`;
  `document-root-display-port.ts:4-13`).
- The shared web kit implements the established shell grammar and responsive
  shell behavior using those semantic variables
  (`apps/web/shared/styles/kit.css:20-125`, `:206-331`).
- The present gate is visually compatible at the color-variable level, but it
  encodes a feature-local mini scale with inline `24`, `16`, `14`, `8`,
  literal font sizes, and `#fff`
  (`apps/web/react/src/App.tsx:29-61`). It is therefore evidence to replace,
  not a reusable onboarding foundation.
- Read-only equality checks found the three Display System CSS sources
  (`design-system.css`, `themes.css`, `component-vars.css`) byte-identical to
  their `apps/web/shared/styles` copies and the generated design-system mirrors;
  `kit.css` was also identical to its generated mirror. No current CSS mirror
  drift was found.

### Accessibility, responsive, and visual-review evidence

- Positive accessibility evidence includes native labels around login and
  project selects (`apps/web/react/src/App.tsx:112-134`, `:234-277`), a modal
  dialog name and Escape close behavior
  (`PresetSettingsModal.tsx:17-23`, `:46-57`), global visible focus
  (`design-system.css:198-202`), RSC status/alert announcements
  (`SlotStatus.tsx:3-34`), and an assertive mutation error toast
  (`MutationErrorToast.tsx:15-48`).
- Current storage setup inputs are visually labelled by adjacent `div` text,
  but have no `label`/`htmlFor`, `aria-describedby`, or error association.
  Test results have no `status`/`alert` live-region role
  (`NotionSetupForm.tsx:96-143`; `ObsidianSetupForm.tsx:121-205`).
  Adapter buttons also omit `aria-expanded`/`aria-controls`
  (`AdapterCard.tsx:28-52`).
- The modal code handles Escape and body scroll, but has no evidenced initial
  focus, focus trap, focus restoration, or labelled error-summary movement
  (`PresetSettingsModal.tsx:14-35`).
- The authenticated sidebar navigation uses clickable `div` elements rather
  than links or buttons (`Sidebar.tsx:87-104`), so it is not a good
  accessibility contract to copy into onboarding.
- Reduced-motion handling was found for the RSC spinner only
  (`apps/web/react/src/lib/rsc/rsc-slot.module.css:21-39`). The shared shell and
  settings modal define transitions/keyframe animations without a corresponding
  repository-wide reduced-motion override
  (`kit.css:37-37`, `:70-124`; `settings-modal.css:17-41`, `:429-436`).
- Responsive source evidence exists: viewport metadata
  (`apps/web/react/index.html:1-5`), four shell bands at `1280`, `1099`, and
  `767` boundaries (`kit.css:20-115`), a settings container-mode threshold of
  `920px` (`preset-settings.client.tsx:14-45`), and modal CSS changes at `900`,
  `760`, and `520` (`settings-modal.css:1997-2062`, `:2160-2189`).
- No React/onboarding screenshot, Playwright visual spec, accessibility spec,
  viewport matrix, theme/font matrix, or visual baseline was found under
  `apps/web/react`, `apps/web/shared`, or `e2e/ui`. The E2E UI directory only
  documents where flat Playwright files should live (`e2e/ui/README.md:1-5`).
- The generated Web design-system bundle is useful representative evidence, but
  its manifest contains only foundations, kit shell/chat, four cards, and a
  dashboard pattern (`apps/web/shared/design-system/_ds_manifest.json:1-92`).
  It contains no Welcome, setup, invitation, forbidden, or recovery contract.
  Its README also classifies the directory as generated preview cards rather
  than a live TSX binding (`apps/web/shared/design-system/README.md:6-30`).
- No `data-component` or `data-slot` occurrence was found in React TS/TSX
  sources. The required stable visual-review selector contract is therefore not
  present for this UI.

### Personal design-agent skill availability

- The generated personal design manifest declares `frontend-design` as a remote
  repository URL and `design-review` as
  `artifacts/skills/design/design-review/SKILL.md`
  (`.collab.artifact/agents/personal/design/skills/manifest.json:5-17`).
- The personal agent directory contains only the manifests, instructions, and a
  two-line init script; it does not materialize either skill locally. The init
  script only prints readiness
  (`.collab.artifact/agents/personal/design/scripts/init.mjs:1-2`).
- The declared local `design-review` path does not exist. The remote
  `frontend-design` declaration is discovery metadata, not evidence that the
  skill is installed or callable offline.
- Guaranteed local replacements do exist:
  `frontend-design-source-loop-operation/SKILL.md` and
  `visual-parity-loop-operation/SKILL.md`, with local templates and schemas
  (`frontend-design-source-governance-structure.md:129-143`;
  `visual-parity-remediation-governance-structure.md:112-125`).

## accepted_findings

### `WD-01` — The fresh-install deadlock is present

Accepted. The only unauthenticated route after a failed/empty session is the
user picker, and that picker immediately depends on `/auth/users`
(`App.tsx:83-150`; `use-session-query.ts:32-41`). Storage configuration is
reachable only inside the authenticated shell. There is no Welcome/bootstrap
route or coarse bootstrap-status query.

### `WD-02` — Authentication is the only client startup gate

Accepted. `AuthSessionDto` has no capabilities, selected membership, authorized
team/project scope, bootstrap state, or setup-session state
(`use-session-query.ts:4-17`). React therefore cannot express the roadmap's
public/setup/authenticated/forbidden state machine yet.

### `WD-03` — Authenticated shell queries can run before authorized readiness

Accepted, high priority. Once personal settings return, default-dashboard
storage-admin queries and several RSC slots can mount before Zustand scope
hydration and without a capability predicate. This is narrower than claiming
that unauthenticated users reach the dashboard, but it directly contradicts the
target rule that workspace loading waits for an authenticated, authorized
context.

### `WD-04` — Storage management is not capability-projected in React

Accepted. Every authenticated shell exposes the settings entry, every settings
board lists Storage, and `useStorageStatusQuery` has no capability gate
(`Sidebar.tsx:87-104`, `:115-130`; `preset-view-model.ts:13-41`;
`use-storage-status-query.ts:4-15`). Server authorization remains a separate
lane; this finding is only about the current client projection and fetch timing.

### `WD-05` — Storage presentation can be reused, but the panel/workflow cannot

Accepted. `AdapterCard`, `MaskedTokenField`, `NotionSetupForm`, and
`ObsidianSetupForm` are the bounded presentation candidates. Before onboarding
reuse they need semantic labels, live-region/error contracts, selector coverage,
and an explicit secret-lifetime contract. `StoragePanel`,
`useStorageStatusQuery`, and `save-storage-settings.ts` must remain outside the
reusable presentational boundary because they assume current workspace ids and
refresh authenticated project resources.

### `WD-06` — Storage save completion has workspace-scoped effects

Accepted. Both workflows refresh navigation, work areas, project workspace, RSC
endpoints, session, and personal settings (`save-storage-settings.ts:104-113`,
`:167-176`). Reusing them in bootstrap before a project exists would pass empty
scope values and trigger exactly the project-scoped refresh risk named by the
roadmap.

### `WD-07` — Display System ownership and import direction are currently sound

Accepted. React uses the public runtime/read-model/style subpaths, and the
Display System boundary explicitly excludes product workflow. Current canonical,
shared-copy, and generated-mirror CSS files matched byte for byte. No global
token write is justified by Phase 0 evidence.

### `WD-08` — The current gate should not be promoted as an onboarding primitive

Accepted. It uses semantic colors but duplicates spacing, radius, type, control,
and foreground literals inline (`App.tsx:29-61`). Phase 5 must map onboarding
roles to existing semantic variables and document any genuinely missing role
instead of copying these literals.

### `WD-09` — Accessibility evidence is partial, not completion evidence

Accepted. Global focus, native login labels, dialog semantics, and shared
status/alert patterns exist and are reusable conventions. Storage input
association, asynchronous feedback announcements, dialog focus management,
keyboard-safe navigation, reduced-motion coverage, and error-summary focus
movement are not evidenced for the target flow.

### `WD-10` — Responsive code exists, but no review matrix is locked

Accepted. Existing breakpoints provide candidates for narrow, intermediate, and
desktop review bands, but no agreed viewport/theme/font/type-scale matrix or
capture set exists. CSS behavior alone is not visual-review evidence.

### `WD-11` — Visual parity prerequisites are absent for onboarding

Accepted. There is no onboarding target/current render pair, no onboarding
component registry, and no `data-component`/`data-slot` coverage. Existing
design-system cards and observer screenshots can inform product grammar but
cannot be scored as onboarding parity targets.

### `WD-12` — Personal design manifest drift is confirmed

Accepted. `frontend-design` is remote-only metadata and
`design-review` points to a missing local path. Phase 5 may not assume either is
callable. The repository-local Frontend Design Source and Visual Parity loop
skills are the guaranteed preparation and review mechanisms.

## rejected_or_non_applicable_findings

- **Rejected:** “All team/workspace data loads before login.” The top-level
  session branch prevents `AuthenticatedApp` and `AppBody` from mounting until
  `/auth/session` reports `authenticated: true` (`App.tsx:391-406`). The accepted
  issue is the weaker post-session authorized-readiness gate.
- **Rejected:** “StoragePanel fetches while the settings modal is closed.” The
  modal returns `null` while closed and the panel is conditional on the Storage
  category (`PresetSettingsModal.tsx:35`; `preset-slot-content.tsx:48-54`).
  Default-dashboard storage-status calls remain independently accepted.
- **Rejected:** “The Display System CSS copies are currently divergent.”
  Read-only byte comparisons and SHA-1 checks found the canonical, shared, and
  generated copies equal for the three Display System files, and the shared
  kit equal to its generated mirror.
- **Rejected:** “Display System should own onboarding state.” Its documented
  boundary excludes product workflow and product-specific layout
  (`display-system/README.md:23-31`, `:62-65`). Startup, setup, query readiness,
  and recovery composition belong in `@collab/app-web`.
- **Not applicable as a baseline:** observer visual-design screenshots and
  component crops. They demonstrate a mature visual-loop process for another
  app, but the active plan forbids treating a different route or screenshot as
  the onboarding runtime/data contract.
- **Not accepted as completion:** the generated design-system HTML cards. They
  are representative foundations and component grammar, not reviewed
  onboarding component contracts or current runtime captures.
- **Not evaluated in this lane:** whether Admin/Board servers currently reject
  unauthorized storage or workspace requests. Route visibility and query
  timing do not prove server authorization.

## unresolved_or_stop_findings

1. **Startup contract unresolved:** React has no bootstrap-status DTO/query,
   setup-session projection, invitation state, or capability-bearing session.
   Do not write the final startup router until Phase 4 freezes the relevant HTTP,
   session, capability, and error shapes.
2. **Readiness ownership unresolved:** no single client primitive currently
   means “authenticated and authorized team/project context is ready.” Until
   that contract exists, dashboard storage status, Sidebar RSC, dashboard RSC,
   and revision polling cannot be gated consistently.
3. **Storage visibility unresolved:** the React capability used to show storage
   health versus storage credential management is not defined. Team `owner`
   must not be substituted for `storage:manage`.
4. **Bootstrap storage workflow unresolved:** current test/save workflows
   require both services and current workspace scope. The future setup workflow's
   safe pre-project result, resumable server step, and cache refresh contract
   depend on Phase 4.
5. **Secret UI lifetime unresolved:** current form/Zustand memory behavior is
   observable, but the approved rule for clearing tested credentials on step
   transition, cancel, error, success, navigation, and unmount is not yet
   materialized.
6. **Design Source unresolved:** no accepted onboarding design brief, component
   contract set, token-use map, state matrix, responsive/overflow rules, or
   selector map exists. This is a stop for Phase 5 visual implementation, not a
   reason to infer contracts from the current login card.
7. **Visual review unresolved:** no agreed viewport/theme/font/type-scale,
   keyboard, or reduced-motion capture matrix exists, and no onboarding
   current/target render pair exists.
8. **Accessibility stop:** current storage forms and modal cannot be promoted
   unchanged because field/error association, async announcements, focus
   movement, and focus containment are not evidenced.
9. **Personal skill drift unresolved:** the generated local `design-review`
   reference is broken. It is non-blocking only if Phase 5 explicitly uses the
   guaranteed local Frontend Design Source and Visual Parity loop packages.
10. **No root/governance change discovered:** this lane found no need to edit
    root workspaces, TypeScript references, CI, deployment, or governance. If a
    later UI slice requires one, stop and select that structure slice
    separately.

## recommended_next_slice

### Recommended bounded Phase 5 preparation: `Phase 5A — Design Source and readiness contract`

Do not begin visual implementation during Phase 0. After Phase 4 freezes
bootstrap/session/capability/error contracts, run one coordinator-owned,
documentation/design-contract slice with no global token edits:

1. Author the onboarding design brief required by
   `storage-bootstrap-invitation-access-loop-plan.md:1219-1236`.
2. Define all named component contracts from the roadmap, with special first
   review of `WelcomeShell`, `SetupStepper`, `StorageProviderChoice`,
   `CredentialConnectionForm`, `SchemaReviewPanel`, and
   `SetupRecoveryState`. The remaining invitation/team contracts must still be
   present before visual completion is claimed.
3. Add a startup/readiness interaction contract that maps each server-projected
   state to allowed queries. It must explicitly keep dashboard storage status,
   Sidebar RSC, dashboard RSC, workspace snapshot, and revision polling disabled
   until their required capability/scope is present.
4. Produce a token-use map against existing Display System surface, text,
   border, intent, type, spacing, radius, shadow, focus, and motion variables.
   Record missing roles as bounded Display System gaps; do not edit global
   tokens in this preparation slice.
5. Define the extraction boundary as product-local presentation:
   `AdapterCard`, `MaskedTokenField`, and provider credential form anatomy may
   be shared between authenticated settings and onboarding. Keep HTTP calls,
   secret lifetime, test/save orchestration, server-step progression, and cache
   refresh in separate application workflows.
6. Specify default, hover, focus, active, disabled, loading, success, empty,
   retryable error, terminal error, forbidden, and recovery states; include
   field association, live announcements, focus destination, modal/step focus
   containment, and reduced-motion behavior.
7. Lock a review matrix spanning the existing source bands rather than one
   screenshot: narrow (`<=520/760` behavior), intermediate
   (`761-900/1099` behavior), and desktop (`>=1281` shell behavior), then choose
   exact capture widths during fan-in. Cross those widths with supported mode,
   compatible color-theme, font-family, and font-scale representatives.
8. Register stable `data-component` and `data-slot` selectors while excluding
   credentials, invitation codes, names, paths, and other dynamic identity
   values from captures.
9. Use the guaranteed local
   `frontend-design-source-loop-operation` skill for contract authoring and
   `visual-parity-loop-operation` for later capture review. Record the personal
   manifest repair as separate generated-agent maintenance, not a prerequisite
   for product UI work.

### First later code slice after `Phase 5A` acceptance

Use one Web owner to extract startup/session/bootstrap routing from `App.tsx`
and introduce the accepted readiness gate. Keep presentation extraction and
storage workflow replacement out of that first routing slice unless the
contract fan-in proves non-overlap. Top-level routing, shared query keys,
QueryClient integration, global Display System tokens, shared kit styles, and
visual baselines remain serial ownership surfaces.

## validation_refs

Read-only discovery performed:

```sh
git status --short
orca status --json
orca orchestration dispatch-show --task task_af2643e8f1b6 --json

rg -n "/auth|/admin/storage|/team-admin|/workspace-admin|userId" \
  apps/web/react apps/components e2e
rg -n "useQuery\\(|queryKey:|queryFn:|enabled:|staleTime:|refetchInterval" \
  apps/web/react/src/application/queries apps/web/react/src/application/resources
rg -n "bootstrap|setup-session|invitation|capabilit|authorized|forbidden" \
  apps/web/react/src
rg -n "@collab/app-display-system" \
  apps/web/react apps/web/shared apps/components
rg -n "data-component|data-slot" apps/web/react/src --glob '*.{ts,tsx}'
rg -n "prefers-reduced-motion" \
  apps/components/supporting-domain/display-system \
  apps/web/shared/styles apps/web/react/src

find apps/web/react apps/web/shared \
  apps/components/supporting-domain/display-system e2e \
  -type f \( -iname '*.png' -o -iname '*.jpg' -o -iname '*.webp' -o -iname '*.snap' \) \
  -print

cmp -s <canonical-display-css> <shared-copy>
cmp -s <shared-copy> <generated-design-system-copy>
shasum <canonical/shared/generated CSS paths>
```

Result summary:

- Orca runtime and dispatch provenance were valid.
- The requested packet did not exist before this worker wrote it.
- React has no bootstrap/setup-session/onboarding-capability implementation.
- React TS/TSX has no `data-component`/`data-slot` coverage.
- Reduced-motion coverage was found only in the RSC spinner CSS.
- No React/E2E onboarding visual or accessibility baseline was found.
- Canonical/shared/generated Display System CSS mirrors matched.
- `artifacts/skills/design/design-review/SKILL.md` was absent; both local
  repository loop skills were present.
- No typecheck, build, test, browser capture, external fetch, or mutation command
  was run because this assigned lane allowed read-only discovery only.

## residual_risk

- This packet proves client mount/fetch readiness from source, not server-side
  authorization behavior, cookie security, CSRF/origin handling, or storage
  persistence. Those remain Auth/Security and Storage/Persistence lane inputs.
- React Query can deduplicate identical storage-status requests, but
  deduplication does not supply an authorization or capability gate.
- The empty-id RSC timing finding follows React's render/effect order and the
  absence of a `RemoteSlot` enable predicate. Runtime capture is still required
  after the accepted readiness contract is implemented.
- The Display System mirror equality result is a point-in-time baseline.
  Generated bundles can become stale after later source edits and must be
  rebuilt only by the assigned owner.
- Existing CSS breakpoints are implementation evidence, not an accepted product
  viewport matrix. Exact capture sizes and representative theme/font
  combinations remain a coordinator decision during Design Source fan-in.
- The shared settings stylesheet is a broad cross-feature surface. Extracting
  storage components without assigning CSS ownership could create a shared-file
  conflict even when TSX files are separate.
- The current inline gate and storage UI contain useful product-language
  evidence but do not cover setup-session expiry, forbidden, resume, terminal
  failure, or recovery. Copying them before contract review would hide those
  missing states.
