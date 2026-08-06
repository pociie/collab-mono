# Phase 0 Shared Evidence: Storage Bootstrap And Invitation Access

## Run Identity

- Run ID: `20260727-phase0-baseline`
- Plan:
  `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md`
- Selected phase: `Phase 0. Baseline And Contract Decision Record`
- Selected pattern: `fan_out_fan_in` with nested `expert_pool`
- Execution mode: `orca_orchestration`
- Coordinator: active `develop-front-app` agent
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/develop-front-app`
- Branch: `judangs/develop-front-app`
- Initial Git state:
  `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md` is
  untracked; no product-source changes were present when the run started.

## Purpose

Establish current authentication, storage, React, and Display System evidence
before selecting Phase 1 and Phase 2 write slices. This run is investigation
and characterization planning only. It must not implement authentication,
storage, invitation, or UI behavior.

## Scope

### Lane 1: Auth And Security

- Current session, login, logout, and development user-picker behavior.
- Actor identity accepted from cookies, query strings, or request bodies.
- Public, setup, authenticated, and internal callers.
- Current authorization guards, missing guards, and compatibility risk.
- Existing tests that characterize the behavior.
- Recommended bounded Phase 1 write scope and stop findings.

Required output:

`10-auth-security-finding-packet.md`

### Lane 2: Storage And Persistence

- Team and workspace storage configuration lifetime and restart behavior.
- Secret handling, environment fallback, and redaction behavior.
- Obsidian and Notion read, write, provisioning, reconciliation, and conflict
  support.
- Current team-directory repository/writer ports and composition gaps.
- Existing tests and the smallest Phase 1/2/3 storage slices.
- Control-store and secret-store requirements supported by current evidence.

Required output:

`20-storage-persistence-finding-packet.md`

### Lane 3: Web, Display System, And Design

- Current React startup/session/user-picker route.
- Query dependencies that can fetch team/workspace data before authorized
  readiness.
- Current storage settings workflow and UI reuse boundary.
- Display System imports, semantic tokens, themes, component variables, shared
  Web kit, and representative UI conventions.
- Accessibility, responsive, and visual-review evidence already present.
- Personal design-agent skill availability and manifest drift.
- Recommended bounded Phase 5 design/UI preparation scope.

Required output:

`30-web-display-design-finding-packet.md`

## Non-Scope

- No product-source, test, fixture, package manifest, configuration, generated
  design bundle, or plan-roadmap edits.
- No external Notion or Obsidian mutation.
- No secret, invitation code, user identity, or credential capture.
- No public-contract or module-boundary decision by a worker.
- No worker-created subagent or nested dispatch.

## Shared Source References

- `AGENTS.md`
- `docs/operations/agent-workflow.md`
- `docs/architecture/module-operating-model.md`
- `config/project-structure/module-boundary-map.mjs`
- `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md`
- `apps/web/react/src/App.tsx`
- `apps/web/react/src/main.tsx`
- `apps/web/react/src/application/queries/use-session-query.ts`
- `apps/web/react/src/application/workflows/save-storage-settings.ts`
- `apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx`
- `apps/components/generic-sub-domain/admin`
- `apps/components/generic-sub-domain/board`
- `apps/components/core-domain/team-collaboration`
- `apps/components/core-domain/workspace`
- `apps/components/supporting-domain/display-system`
- `apps/web/shared/design-system`
- `artifacts/agent-loop/design`
- `.collab.artifact/agents/personal/design`
- `e2e`

Each worker should read this packet first, then only the source and tests needed
for its lane.

## Forbidden Assumptions

- An empty `/auth/users` response does not prove storage is valid and empty.
- Team `owner` does not imply global `storage:manage`.
- React route visibility does not prove server authorization.
- Notion and Obsidian do not own sessions or plaintext credential storage.
- The current `userId` cookie or picker is not accepted as the production
  identity model.
- Existing screenshots or generated design cards are evidence, not exact
  runtime-data contracts.
- A passing narrow test does not prove cross-module completion.

## Worker Output Contract

Every finding packet must include:

```text
execution_provenance
evidence_inspected
current_behavior
accepted_findings
rejected_or_non_applicable_findings
unresolved_or_stop_findings
recommended_next_slice
validation_refs
residual_risk
```

The `execution_provenance` section must contain:

```text
execution_mode
executor
task_or_agent_ref
started_at
completed_at
files_written
provenance_check
```

Workers may write only their assigned finding packet. A `worker_done` message
without the packet is supporting evidence only and does not complete the role.

## Fan-In Contract

The Root Coordinator will produce:

- `80-fan-in-report.md`;
- `90-implementation-log.md`;
- `99-validation-report.md`.

Fan-in must:

- classify every lane as `completed`, `coordinator_executed`,
  `declared_not_executed`, `blocked`, or `deferred`;
- classify findings as accepted, rejected, deferred, or unresolved;
- lock or defer the control-store and secret-store decision;
- identify exact Phase 1 and Phase 2 write scopes and their overlap risks;
- identify compatibility callers that block authorization enforcement;
- identify the Design Source inputs required before Phase 5;
- preserve every plan stop condition.

## Validation References

Read-only discovery:

```sh
rg -n "/auth|/admin/storage|/team-admin|/workspace-admin|userId" \
  apps/web/react apps/components e2e
rg -n "notionToken|obsidianApiKey|bootstrapToken|invitationCode" \
  apps docs e2e
```

Coordinator fan-in checks:

```sh
npm --prefix apps/components/core-domain/team-collaboration run test
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/board run typecheck
npm --prefix apps/web/react run typecheck
```

Focused validation failures are evidence. Workers must not fix failures during
this run.

## Stop Conditions

Stop the lane and report an unresolved finding when:

- ownership or public-contract meaning remains ambiguous;
- evidence requires a secret or external storage mutation;
- current behavior contradicts the plan's accepted target;
- the assigned packet would require product-source changes;
- another worker is editing the assigned output;
- the lane discovers a required root workspace, TypeScript, CI, deployment, or
  governance change.
