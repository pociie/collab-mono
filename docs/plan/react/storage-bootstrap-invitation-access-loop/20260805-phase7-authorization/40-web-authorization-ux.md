# Phase 7 Web authorization UX

Date: 2026-08-05

## Outcome

The React app now treats the Admin session projection as its authorization
source. Team role, Team capabilities, and the independent
`storage:manage` capability are projected into one Web authority view; no UI
decision infers storage administration from Team ownership.

## Implemented slice

- Added a pure session-authority projection and React hooks for active-Team
  read, write, owner administration, invitation administration, and storage
  administration decisions.
- Hidden the storage and Team administration settings categories unless the
  matching projected capability is present. Protected storage status, test,
  and configuration requests are not mounted without `storage:manage`.
- Removed incidental storage-administration reads from document and output
  views. Those views use the already-authorized workspace snapshot's redacted
  source/readiness data when a principal lacks `storage:manage`.
- Disabled observer mutations across document creation, mission drag/drop,
  mission deploy/confirm/activation, inline mission extraction, output
  publication, plugin/personal settings, model-auth synchronization, and chat
  execution/approval commands.
- Added a deduplicated 401 recovery path. A protected 401 rereads
  `/auth/session`; a changed or anonymous projection cancels and removes
  principal-scoped React Query data and resets normalized workspace state.
- Rendered RSC 401, 403, and non-enumerating 404 outcomes with bounded access
  copy and without retrying terminal access decisions.
- Revalidated the exact session and selected context after invitation
  reconciliation and storage changes. Team invitation caches continue to be
  removed immediately on 403/404.
- Removed browser-supplied actor `userId` from the compatibility endpoints that
  now derive the principal from verified session authority: personal settings,
  personal agent settings, Team member-profile RSC, Board project snapshots,
  and Board workspace RSC.

The explicit local `dev-picker` remains reachable only when
`BootstrapStatusDto.accessMode` is `dev-picker`; production/session mode never
mounts the enumerating `/auth/users` picker.

## Observer chat connection decision

Observer sessions do not connect the current chat/session transport. This is
not based only on the presence of mutation commands: the current Web client
emits `open_session` immediately after the Socket.IO connection succeeds, and
the server-side `OpenChatSession` use case creates and saves both channel and
conversation-memory state. The client also requests a run-status snapshot as
soon as it reports connected. Under the current contract, connection is
therefore a state-creating session operation rather than a read-only
subscription.

All mutation sends remain independently guarded by `authority.canWrite` as
defense in depth. Observer chat/session updates and session-memory search remain
unavailable until the chat service exposes a verified-principal, capability-
scoped read-only subscription that does not open or mutate a chat session and
does not trust browser-supplied actor identity.

## Compatibility and stop conditions

Local cache/resource scopes still contain the authenticated user ID so data for
different principals cannot share query keys. The user ID is no longer sent as
browser authority on the session-derived compatibility routes listed above.

`/report-api/report/deploy` and `/report.rsc` still carry their existing user
field/query because this Phase 7 dispatch did not provide or authorize a
cross-module session-derived compatibility contract for the report service.
Changing that contract remains a separate owner-module task.

## Validation

- `npx tsc -p apps/web/react/tsconfig.app.json --noEmit` — passed.
- `npm --prefix apps/web/react run lint` — passed with zero errors; four
  pre-existing warnings remain in `App.tsx`, `ToolsPanel.tsx`, and
  `PresetToolRuntimeProvider.tsx`.
- `npx vite build` from `apps/web/react` — passed; the existing large-chunk
  advisory remains.
- Pure authority smoke assertions covered observer read/write, independent
  `storage:manage`, and non-enumerating cross-Team projection — passed.
- `npm --prefix apps/web/react run typecheck` — blocked by existing TS6310
  referenced-project `--noEmit` errors outside the Web slice; the direct Web
  app project check above passed.
- `npm --prefix apps/web/react run format:check` — the repository-wide Web
  formatting baseline reports 184 files, including many untouched files. The
  two new authorization files were formatted directly; no broad formatting
  churn was applied.

## Files and ownership

The complete files-written inventory for this Phase 7 Web turn is below. Paths
that already contained Phase 6 work are included when this worker edited them
again during Phase 7.

Created:

- `apps/web/react/src/application/authorization/session-authority.ts`
- `apps/web/react/src/application/authorization/use-session-authority.ts`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-phase7-authorization/40-web-authorization-ux.md`

Edited:

- `apps/web/react/src/application/http/http-client.ts`
- `apps/web/react/src/application/queries/use-agent-settings.ts`
- `apps/web/react/src/application/queries/use-personal-settings-query.ts`
- `apps/web/react/src/application/queries/use-revision-poller.ts`
- `apps/web/react/src/application/queries/use-session-query.ts`
- `apps/web/react/src/application/queries/use-storage-status-query.ts`
- `apps/web/react/src/application/resources/agent-settings-resource.ts`
- `apps/web/react/src/application/resources/personal-settings-resource.ts`
- `apps/web/react/src/application/resources/project-workspace-resource.ts`
- `apps/web/react/src/application/workflows/create-document.ts`
- `apps/web/react/src/application/workflows/manage-team-invitations.ts`
- `apps/web/react/src/application/workflows/mission-commands.ts`
- `apps/web/react/src/application/workflows/save-storage-settings.ts`
- `apps/web/react/src/application/workflows/select-project.ts`
- `apps/web/react/src/application/workflows/update-personal-settings.ts`
- `apps/web/react/src/application/workflows/update-plugin-settings.ts`
- `apps/web/react/src/features/layout/frame/Sidebar.tsx`
- `apps/web/react/src/features/onboarding/StartupGate.tsx`
- `apps/web/react/src/features/team-administration/InvitationAdministration.tsx`
- `apps/web/react/src/features/team-administration/TeamAdministrationPanel.tsx`
- `apps/web/react/src/lib/chat-client/use-chat-session.ts`
- `apps/web/react/src/lib/react-query/query-client.ts`
- `apps/web/react/src/lib/rsc/RemoteSlot.tsx`
- `apps/web/react/src/lib/rsc/SlotStatus.tsx`
- `apps/web/react/src/pages/dashboard/components/workspace/document-board.client.tsx`
- `apps/web/react/src/pages/dashboard/components/workspace/document-editor-dialog.tsx`
- `apps/web/react/src/pages/dashboard/components/workspace/document-panels.rsc.tsx`
- `apps/web/react/src/pages/dashboard/components/workspace/mission-board.client.tsx`
- `apps/web/react/src/pages/dashboard/components/workspace/mission-dnd-context.ts`
- `apps/web/react/src/pages/dashboard/components/workspace/mission-dnd-surface.tsx`
- `apps/web/react/src/pages/dashboard/components/workspace/mission-editor-modal.tsx`
- `apps/web/react/src/pages/dashboard/dashboard-slots.tsx`
- `apps/web/react/src/pages/dashboard/index.tsx`
- `apps/web/react/src/pages/output/components/output-publication-panels.tsx`
- `apps/web/react/src/pages/output/index.tsx`
- `apps/web/react/src/pages/output/output-publication-view-model.ts`
- `apps/web/react/src/pages/preset/panels/engineering/personal/ModelConnectionPanel.tsx`
- `apps/web/react/src/pages/preset/panels/engineering/personal/PersonalPanel.tsx`
- `apps/web/react/src/pages/preset/panels/engineering/team/WorkAreaList.tsx`
- `apps/web/react/src/pages/preset/panels/plugins/PluginsPanel.tsx`
- `apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx`
- `apps/web/react/src/pages/preset/preset-slot-content.tsx`

All implementation changes are under `apps/web/react/src/**`; this report is
the only file written outside that exclusive source scope. Admin, Board, E2E,
root configuration, and the active plan were not edited by this worker.
