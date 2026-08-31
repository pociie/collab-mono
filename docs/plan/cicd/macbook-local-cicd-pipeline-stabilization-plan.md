# MacBook Local CI/CD Pipeline Stabilization Plan

Status: historical CI/CD stabilization evidence. Current command ownership is
defined by `docs/plan/project-structure/root-package-script-surface-loop-plan.md`:
root npm scripts expose only durable CI/CD entrypoints, while profile-specific
report paths, cleanup variants, deploy report validation, and removed
`config/ci/**` paths are historical examples unless repeated by current
`config/cicd/**` or `config/deploy/**` documentation.

## Purpose

이 문서는 main 병합 후 MacBook 로컬 환경에서 CI가 통과한 뒤 CD가 실행되고,
서비스가 재시작되어 활성 상태까지 확인될 수 있도록 안정화하기 위한 계획이다.

목표는 다음과 같다.

- 현재 CI 실패 원인을 해결한다.
- CI가 모두 통과한 뒤에만 CD가 실행되도록 한다.
- `main-local-smoke`가 MacBook host local backend agent에서 실제 서비스를
  종료 후 재시작하고 smoke 검증까지 수행하도록 한다.
- GitHub PR에서 전체 pipeline 하나만 보이는 것이 아니라, 품질/구조/테스트/
  커버리지/빌드/CD 범주별 상태를 확인할 수 있도록 한다.
- 거버넌스는 기능 확장을 방해하지 않는 최소 기준으로 운영한다.
- 작업은 `loop-architecture`의 bounded slice, branch operation contract, validation
  evidence 원칙에 맞춰 진행한다.

## Source References

- [Branch Operation Governance](../../../artifacts/loop-architecture/core/branch-operation-governance.md)
- [Source Control Governance](../../../artifacts/loop-architecture/core/source-control-governance.md)
- [Loop Start Hook](../../../artifacts/loop-architecture/hooks/loop-start.md)
- [Slice Execution Hook](../../../artifacts/loop-architecture/hooks/slice-execution.md)
- [Validation Hook](../../../artifacts/loop-architecture/hooks/validation.md)
- [Branch Operation Governance Plan](../source-control/branch-operation-governance-plan.md)
- [Woodpecker Main Local Smoke CI/CD Plan](./main-local-smoke-cicd-plan.md)
- [Woodpecker category workflows](../../../.woodpecker/ci-quality.yml)
- [Woodpecker main local smoke workflow](../../../.woodpecker/main-local-smoke.yml)
- [Woodpecker required checks](../../../config/cicd/woodpecker/required-checks.json)
- [Woodpecker Docker compose](../../../config/ci/woodpecker/docker-compose.yml)
- [MacBook deployment target](../../../config/deploy/targets/macbook-local.json)

## Current Evidence

최근 main push pipeline에서 확인된 상태:

- Woodpecker main push pipeline은 생성된다.
- `.woodpecker/main-local-smoke.yml`은 `event: push`, `branch: main`,
  `labels: backend: local` 조건을 가진다.
- Docker backend agent는 실행 중이지만 `backend=local` label을 처리하지 않는다.
- host local backend agent가 실행 중이 아니어서 `main-local-smoke` step이 pending
  상태로 남는다.
- local agent 로그에는 과거 `access token is invalid: token has invalid claims:
token is expired` 오류가 남아 있다.
- readiness audit은 Node/npm/runtime blocker를 보고한다.

현재 blocker:

```text
runtime:node
  Node 22 required, current Node 26

runtime:npm
  npm 10 required, current npm 11

woodpecker:local-agent-runtime
  host local backend agent is not running
```

현재 CI failure:

```text
apps/components/chat-gateway: unexpected root file: vite.rsc.config.ts
apps/components/chat-gateway/adapters/inbound/rsc/entry.rsc.tsx:
  inbound adapters must depend on application ports, not composition wiring:
  ../../../composition/rsc/chat-rsc.composition.js
```

## Branch Operation Contract

- Base branch: `origin/main`
- Work branch: `infra/macbook-local-cicd-stabilization`
- Source-control mode: `new_worktree_from_remote_base`
- Worktree policy: use a dedicated worktree because the current checkout may
  contain unrelated local changes.
- Branch scope: one CI/CD stabilization slice with focused supporting fixes.
- PR target: `main`
- Update policy: merge `origin/main` into the published branch; do not rebase
  without explicit approval.
- Commit policy: split by reviewable meaning:
  - CI failure fix;
  - local backend agent/CD restart support;
  - category status/check visibility;
  - documentation and governance updates.
- Required checks: Woodpecker category checks, fitness, affected typecheck/test,
  local smoke readiness.
- PR evidence: plan refs, changed artifacts, validation commands, Woodpecker
  status visibility, residual risk.
- Merge policy: PR merge only; no direct push to `main`.
- Post-merge: verify `main-local-smoke` ran on MacBook local backend and service
  health is active.

## Governance Position

Use lightweight governance.

Hard gates:

- structural fitness for ownership boundaries;
- package naming/module naming checks;
- typecheck for affected packages;
- test and coverage thresholds already configured for CI;
- successful build before CD;
- local smoke report validation for CD.

Report-only or warning:

- advisory env presence warnings for provider-neutral non-secret CI defaults;
- GitHub branch protection/check-run visibility when repository plan or token
  permissions cannot expose them;
- optional deployment promotion features that are not needed for the MacBook
  target.

Do not add governance that:

- requires a new release branch model;
- blocks ordinary feature branches for non-runtime documentation warnings;
- forces broad refactors to satisfy a narrow CI failure;
- makes report-only loop checks hard gates without lifecycle hardening approval.

## Target Pipeline Shape

Current PR visibility is too coarse because GitHub mainly sees aggregate
Woodpecker workflow statuses. The target is category-level visibility.

Recommended shape:

```text
pull_request / branch push
  -> ci-quality
  -> ci-fitness
  -> ci-typecheck
  -> ci-test
  -> ci-coverage
  -> ci-build

main push
  -> ci-quality
  -> ci-fitness
  -> ci-typecheck
  -> ci-test
  -> ci-coverage
  -> ci-build
  -> cd-macbook-local-smoke
```

Implementation options:

1. Split `.woodpecker/ci.yml` into multiple named workflows/files so GitHub
   receives more granular Woodpecker status contexts.
2. Keep one workflow but publish additional commit statuses from a repository
   script after each category completes.
3. Use Woodpecker matrix/step grouping only for internal UI if GitHub status
   contexts cannot be split enough.

Preferred first implementation:

- split category workflows where Woodpecker status contexts become visible in
  GitHub;
- keep step commands delegated to existing `config/ci/scripts/*`;
- update `config/ci/woodpecker/required-checks.json` to match actual visible
  contexts;
- preserve `npm run ci:validate-woodpecker` as the manifest consistency gate.

## CI Failure Remediation Plan

### Failure 1. Chat Gateway Unexpected Root File

Symptom:

```text
apps/components/chat-gateway: unexpected root file: vite.rsc.config.ts
```

Likely cause:

- `fitness/governance` hexagonal structure rules do not allow Vite RSC config
  at that package root, or the file is placed in a package that should expose
  configuration through an allowed adapter/config location.

Resolution approach:

1. Inspect the ownership rule that reports unexpected root files.
2. Determine whether `vite.rsc.config.ts` is legitimate package-level config.
3. Prefer one of:
   - move the config under an allowed `config/` or adapter-owned path and update
     references; or
   - if project policy explicitly permits package Vite config files, update the
     fitness allowlist narrowly for this file pattern.
4. Avoid broad root-file allowlists that let arbitrary files bypass structure
   governance.

Validation:

```sh
npm run fitness
node fitness/governance/governance-fitness.mjs
```

### Failure 2. Inbound Adapter Depends On Composition Wiring

Symptom:

```text
apps/components/chat-gateway/adapters/inbound/rsc/entry.rsc.tsx:
  inbound adapters must depend on application ports, not composition wiring:
  ../../../composition/rsc/chat-rsc.composition.js
```

Likely cause:

- the inbound RSC entry imports composition directly;
- hexagonal boundary expects inbound adapters to depend on application ports or
  public application contracts, not composition wiring.

Resolution approach:

1. Inspect `entry.rsc.tsx`, `composition/rsc/chat-rsc.composition.*`, and
   application port exports.
2. Introduce the smallest application-facing factory or port that the inbound
   adapter can call without importing composition.
3. Keep composition wiring in composition layer.
4. Add or adjust a focused test only if the behavior surface changes.
5. Do not loosen the boundary rule unless the architecture decision changes.

Validation:

```sh
npm run fitness
npm --workspace @collab/app-chat-gateway run typecheck
npm --workspace @collab/app-chat-gateway test
```

If the exact package script names differ, use the package's existing commands
instead of adding new ones just for this fix.

## CD Runtime Remediation Plan

### Local Agent Runtime

`main-local-smoke` requires a host local backend agent with:

```text
WOODPECKER_BACKEND=local
WOODPECKER_FILTER_LABELS=backend=local
WOODPECKER_SERVER=localhost:9000
Node 22
npm 10
```

Work:

1. Ensure the local agent is started through the repository script:

   ```sh
   npm run ci:woodpecker:local-agent:up
   ```

2. Ensure the script uses Node 22 for host-executed pipeline commands.
3. Improve readiness checks if needed so they validate the agent process after
   startup and fail with a clear next action when token claims expire.
4. If agent authentication fails after server restart, stop and restart the
   local agent so it negotiates a fresh token.

Validation:

```sh
npm run ci:woodpecker:local-agent -- --dry-run
npm run ci:audit-local-smoke
npm run ci:cutover:verify
```

### Service Restart Policy

The CD pipeline should restart services predictably:

1. stop only services recorded in repository-managed metadata;
2. refuse to kill unmanaged processes unless explicitly requested;
3. start services using the selected deployment target and profile;
4. wait for health endpoints;
5. run smoke commands;
6. write a report to `.tmp/ci-local-smoke/reports/main-local-smoke.json`;
7. validate that report strictly.

Existing intended command:

```sh
node config/ci/scripts/run-main-local-smoke.mjs \
  --target macbook-local \
  --profile web-only \
  --report-path .tmp/ci-local-smoke/reports/main-local-smoke.json
```

Validation:

```sh
npm run ci:main-local-smoke:report
npm run ci:main-local-smoke:validate-report
```

## Parallel Check Strategy

The CI categories should be independently visible and as parallel as their
dependencies allow.

Recommended dependencies:

| Category               | Depends on                        | Reason                                                               |
| ---------------------- | --------------------------------- | -------------------------------------------------------------------- |
| install                | none                              | Shared dependency installation.                                      |
| loop-architecture      | none                              | Python/docs governance independent of npm install.                   |
| quality                | install                           | Uses Node toolchain.                                                 |
| fitness                | install                           | Uses repository scripts and Turbo.                                   |
| typecheck              | install                           | Can run after install; does not need quality to finish.              |
| test                   | install, typecheck when needed    | Unit tests can be parallel except where type generation is required. |
| coverage               | install, test                     | Should follow tests if coverage consumes test setup.                 |
| build                  | install, typecheck, test, fitness | Build should only run after core correctness gates.                  |
| cd-macbook-local-smoke | successful main CI categories     | CD only after CI is green.                                           |

Implementation notes:

- Avoid one monolithic status when GitHub needs category visibility.
- Keep each category command in `config/ci/scripts/` so local and CI behavior
  remain aligned.
- Keep category names stable because branch protection may depend on them.
- Update `required-checks.json` whenever visible context names change.

## Implementation Phases

### Phase 1. Evidence And Reproduction

Work:

1. Capture current Woodpecker pipeline state for latest main push.
2. Capture `main-local-smoke` pending reason.
3. Capture current `fitness` failure logs.
4. Capture local smoke readiness blockers.

Validation:

```sh
npm run ci:audit-local-smoke
npm run ci:cutover:verify
npm run ci:github:verify-woodpecker-status
```

### Phase 2. Fix CI Fitness Failure

Work:

1. Fix `chat-gateway` root config or governance allowlist narrowly.
2. Fix inbound RSC adapter dependency on composition wiring.
3. Run focused package checks.
4. Run full `npm run fitness`.

Validation:

```sh
npm run fitness
```

Add package typecheck/test commands after inspecting `apps/components/chat-gateway/package.json`.

### Phase 3. Stabilize Local Backend Agent

Work:

1. Ensure Node 22/npm 10 are used by operator commands and local backend agent.
2. Restart stale local backend agent after server restart.
3. Add clearer diagnostics for expired local agent tokens if the current scripts
   do not surface this well enough.
4. Verify `backend=local` agent is visible through readiness evidence.

Validation:

```sh
npm run ci:woodpecker:local-agent:down
npm run ci:woodpecker:local-agent:up
npm run ci:audit-local-smoke
```

### Phase 4. Ensure CD Restarts MacBook Services

Work:

1. Inspect `run-main-local-smoke.mjs`, `start-local-services.mjs`, and
   `stop-local-services.mjs`.
2. Confirm stop-before-start behavior.
3. Confirm unmanaged port collision policy is clear.
4. Confirm report validation proves services are active.
5. Patch scripts only where behavior or evidence is missing.

Validation:

```sh
npm run ci:main-local-smoke:report
npm run ci:main-local-smoke:validate-report
```

### Phase 5. Split CI Status Visibility

Work:

1. Determine how Woodpecker status contexts are emitted for multiple workflows.
2. Split or republish category statuses so GitHub PR shows category-level
   results.
3. Update `required-checks.json` and validators.
4. Keep branch protection expectations aligned with actual visible contexts.

Validation:

```sh
npm run ci:validate-woodpecker
npm run ci:github:verify-woodpecker-status
```

### Phase 6. Main Merge Verification

Work:

1. Merge through PR only.
2. Confirm all CI category statuses pass.
3. Confirm `main-local-smoke` runs after main push.
4. Confirm MacBook service is active after CD.
5. Record the service URL, report path, and Woodpecker pipeline number in the
   PR or follow-up report.

Validation:

```sh
npm run ci:cutover:verify
```

## Agent Workflow Architecture

Use a `pipeline` pattern with parallel specialist lanes.

Primary pattern:

```text
evidence capture
  -> CI failure remediation
  -> local CD runtime stabilization
  -> category status visibility
  -> validation fan-in
  -> PR/main verification
```

Parallel lanes:

| Lane               | Pattern               | Responsibility                                                                |
| ------------------ | --------------------- | ----------------------------------------------------------------------------- |
| Fitness lane       | `generator_validator` | Fix chat-gateway governance violations and prove `npm run fitness`.           |
| CD runtime lane    | `pipeline`            | Stabilize Node 22/npm 10 local backend agent and service restart flow.        |
| CI visibility lane | `expert_pool`         | Split/publish category statuses and align required checks.                    |
| Governance lane    | `fan_out_fan_in`      | Keep rules lightweight and ensure loop/source-control contracts are followed. |

Fan-in contract:

- CI failures fixed without broad governance weakening;
- local CD blocker removed;
- category statuses visible in GitHub or documented with a verified fallback;
- `required-checks.json` matches actual visible statuses;
- main post-merge smoke proves service activation.

## Stop Conditions

Stop before implementation when:

- a fix would require weakening ownership boundaries broadly;
- local backend agent cannot authenticate after server/secret restart;
- Woodpecker cannot expose category statuses and no safe fallback status
  publisher is available;
- MacBook service restart would require killing unmanaged processes;
- required secrets are missing or invalid;
- the current checkout has unrelated dirty changes and no isolated worktree is
  selected.

## Completion Criteria

This plan is complete when:

- `npm run fitness` passes;
- Woodpecker PR checks show category-level results or an explicitly verified
  status publisher provides equivalent GitHub visibility;
- `npm run ci:audit-local-smoke` has no blockers;
- host local backend agent handles `backend=local` jobs;
- `main-local-smoke` runs after main push;
- MacBook service is restarted and smoke report validation passes;
- PR evidence records validation, Woodpecker status, CD pipeline number, report
  path, and residual risk.
