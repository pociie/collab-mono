# MacBook Runtime Service CD Recovery Plan

Status: historical CD recovery evidence. Current command ownership is defined by
`docs/plan/project-structure/root-package-script-surface-loop-plan.md`: root npm
scripts expose only durable CI/CD entrypoints, while profile-specific report
paths, cleanup variants, deploy report validation, and removed `config/ci/**`
paths are historical examples unless repeated by current `config/cicd/**` or
`config/deploy/**` documentation.

## Purpose

이 문서는 `main` 병합 이후 Woodpecker CD가 MacBook 로컬 환경에서
런타임 서비스 컴포넌트를 정상적으로 재시작하지 못하는 문제를 해결하기
위한 작업 계획이다.

현재 확인된 핵심 문제는 Woodpecker main push CD pipeline이 생성되더라도
`.woodpecker/main-local-smoke.yml`의 `when` 필터 단계에서 실행 가능한 step이
모두 제거되어 CD가 시작되지 않는 것이다. 그 결과 Woodpecker/Dapr 인프라는
활성 상태여도, Collab 런타임 서비스는 CI/CD 소유 프로세스로 기동되지 않는다.

목표는 다음과 같다.

- main push에서 `main-local-smoke` CD workflow가 실제 step을 생성하도록 수정한다.
- CI 범주별 검증이 통과한 뒤에만 CD가 실행되도록 유지한다.
- MacBook 로컬에서 런타임 서비스 컴포넌트를 stop-then-restart 정책으로 재기동한다.
- 서비스 기동 결과를 `.tmp/ci-local-smoke/services.json`과 smoke report로 남긴다.
- GitHub PR과 Woodpecker UI에서 CI 범주별 상태와 CD 상태를 추적 가능하게 한다.
- 변경은 `loop-architecture`의 bounded slice, branch operation, validation evidence
  원칙에 맞춰 진행한다.

## Source References

- [Pre-Route Workflow Resolution](../../artifacts/loop-architecture/core/pre-route-workflow-resolution.md)
- [Branch Operation Governance](../../../artifacts/loop-architecture/core/branch-operation-governance.md)
- [Source Control Governance](../../../artifacts/loop-architecture/core/source-control-governance.md)
- [Loop Start Hook](../../../artifacts/loop-architecture/hooks/loop-start.md)
- [Woodpecker main local smoke workflow](../../../.woodpecker/main-local-smoke.yml)
- [Woodpecker category workflows](../../../.woodpecker/ci-quality.yml)
- [MacBook local deploy target](../../../config/deploy/targets/macbook-local.json)
- [Main local smoke runner](../../../config/cicd/scripts/local-smoke/run-main-local-smoke.mjs)
- [Local service starter](../../../config/cicd/scripts/local-smoke/start-local-services.mjs)
- [Local service stopper](../../../config/cicd/scripts/local-smoke/stop-local-services.mjs)
- [Woodpecker required checks](../../../config/cicd/woodpecker/required-checks.json)

## Current Evidence

최근 로컬 점검에서 확인된 상태:

- Woodpecker server container: active and healthy.
- Woodpecker agent container: active and healthy.
- Host local Woodpecker agent: active.
- Dapr support containers: active.
- `team` service on port `3003`: health check returns `200`.
- `web` service on port `5173`: no listener.
- `chat` service on port `3301`: no listener.
- `workspace` service on port `3002`: listener exists, but health check returns `500`.
- `.tmp/ci-local-smoke/services.json`: missing.
- `.tmp/ci-local-smoke/reports/main-local-smoke.json`: missing.

This means CI infrastructure is alive, but CD did not create a CI-owned runtime
service deployment on the MacBook.

Woodpecker pipeline evidence:

```text
main push pipeline status: error
pipeline steps: none
server log: ignoring hook: 'when' filters filtered out all steps
```

Likely root cause:

- workflow-level `when` syntax in `.woodpecker/main-local-smoke.yml` is being
  interpreted in a way that filters out the workflow on main push;
- GitHub PR merge webhooks can arrive as `pull_request_closed`, which is a
  Woodpecker pipeline event distinct from `push`;
- if only `push/main` is accepted, the PR merge webhook can produce a pipeline
  with no runnable workflows;
- the CD step never reaches `check-local-prerequisites`, service stop/start, or
  smoke validation;
- therefore runtime service failures cannot yet be debugged from the CD report,
  because the report is never produced.

Additional execution evidence after the CD step reached service startup:

- `web` can start and return `200` on `http://127.0.0.1:5173/`;
- `web-only` smoke failed when `apps/agent/collab-agent-mcp/dist/server.js`
  was missing from a fresh checkout;
- the smoke command must prepare the MCP artifact before running
  `apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs`;
- readiness audit must treat ports held by CI-owned service metadata as
  restartable, not unmanaged blockers.

## Branch Operation Contract

- Base branch: `origin/main`
- Work branch: `fix/main-local-smoke-cd-trigger`
- Source-control mode: `new_worktree_from_remote_base`
- Worktree policy: use a dedicated worktree because active checkouts may contain
  unrelated local changes.
- Branch scope: one bounded CD recovery slice.
- PR target: `main`
- Update policy: merge `origin/main` into the published branch; do not rebase
  without explicit approval.
- Commit policy:
  - workflow trigger and required-check correction;
  - runtime service profile/reporting correction;
  - validation and documentation updates.
- Required checks:
  - `npm run ci:validate-woodpecker`
  - `npm run ci:audit-local-smoke`
  - `npm run ci:audit-turborepo`
  - `npm run fitness`
  - category workflows for quality, loop architecture, fitness, typecheck, test,
    coverage, and build.
- PR evidence:
  - plan reference;
  - pipeline trigger before/after evidence;
  - Woodpecker category status visibility;
  - local smoke report path;
  - residual risk.
- Merge policy: PR merge only; no direct push to `main`.
- Post-merge: verify `main-local-smoke` ran on main push and produced service
  activation evidence.

## Runtime Service Scope

The MacBook deployment target currently classifies runtime service components as
services in `config/deploy/targets/macbook-local.json`.

| Profile        | Services            | Use                                                              |
| -------------- | ------------------- | ---------------------------------------------------------------- |
| `web-only`     | `web`               | lowest-risk frontend smoke and current main-local-smoke baseline |
| `backend-lite` | `workspace`, `team` | API runtime service smoke once health checks are stable          |
| `dapr-chat`    | `chat`              | chat gateway and Dapr-dependent runtime smoke                    |

Initial recovery should keep `web-only` as the CD profile unless the current
implementation already has stable backend health checks. Expanding CD to
`backend-lite` or `dapr-chat` should be a follow-up slice after report evidence
exists.

## Target CD Flow

```text
push/main
  -> Woodpecker workflow selection
  -> CI category checks already passed or are verified by required-check script
  -> host local backend agent selects backend=local job
  -> check local prerequisites
  -> install dependencies
  -> build
  -> stop previous CI-owned local services
  -> start runtime services for selected profile
  -> wait on service health URLs
  -> run profile smoke commands
  -> write main-local-smoke report
  -> validate report
  -> expose Woodpecker/GitHub CD status
```

Expected CD evidence after success:

```text
.tmp/ci-local-smoke/services.json
.tmp/ci-local-smoke/reports/main-local-smoke.json
.tmp/ci-local-smoke/logs/<service>.log
```

## Remediation Plan

### 1. Fix Woodpecker Main Push Trigger

Inspect current Woodpecker workflow syntax and align `main-local-smoke` with the
syntax accepted by the repository's Woodpecker version.

Observed follow-up after PR #25:

- Woodpecker created `pull_request_closed/main` and `push/main` pipeline records,
  but both were marked `error` with empty step logs.
- This indicates the two-object workflow-level `when` list passed lint but was
  still filtered out by the live Woodpecker 3.16 webhook evaluator.
- Because repository governance blocks direct main pushes, `push/main` in this
  pipeline still represents a reviewed PR merge commit, not a direct developer
  push.

Observed follow-up after PR #26:

- Woodpecker still created `pull_request_closed/main` with empty steps.
- The same merge also created `push/main`, and that pipeline successfully
  selected the category workflows from the merge commit.
- Therefore the runnable CD contract should use the merge commit's `push/main`
  event and the same list + event-array syntax already proven by category
  workflows.

Observed follow-up after PR #27:

- Woodpecker created `push/main` pipeline #46, but it was still marked `error`
  with empty steps.
- The merge commit contained `when: - event: [push]` plus `branch: main`, so the
  remaining unstable filter is the workflow-level branch condition.
- Category workflows continue to run because they use event filtering without a
  branch filter.
- Therefore branch gating should move from workflow selection to a script-level
  guard inside `main-local-smoke`.

Observed follow-up after PR #28 first push:

- `event: [push]` without a branch filter still produced an empty-step error for
  the branch push.
- The successful category workflows use `event: [push, pull_request, manual]`.
- Therefore `main-local-smoke` should use the same event-array shape and keep
  deploy restriction entirely inside the step guard.

Observed follow-up after PR #28 trusted retry:

- Even after marking the repository trusted for the local backend, the separate
  workflow with a top-level `when` filter still created empty-step errors.
- Woodpecker's documented conditional execution model is step-level `when`.
- Therefore `main-local-smoke` should avoid workflow-level `when` and place the
  event condition on the step itself.

Observed follow-up after PR #28 step-level retry:

- `backend=local` still produced an empty-step error after moving the condition
  to the step.
- The category workflows continue to prove that Docker-backed workflows can use
  Woodpecker's managed clone plugin, but the host local backend is a separate
  execution surface and should not depend on the same clone step behavior.
- Therefore `main-local-smoke` should set `skip_clone: true` and perform a
  guarded, explicit checkout inside the CD step after confirming the event is
  `push/main`.

Observed follow-up after adding explicit checkout:

- Woodpecker API reported `secret "github_token" not found`.
- The workflow now depends on `github_token` in addition to `turbo_token` and
  `turbo_team`.
- The secret sync script should publish all three repository secrets from the
  ignored `config/ci/woodpecker/woodpecker.env` file before retrying the PR
  pipeline.

Observed follow-up after PR #28 merge to main:

- `main-local-smoke` was selected on `push/main` and passed the script-level
  event guard.
- The checkout then failed because the `GITHUB_TOKEN` environment variable was
  empty in the host local backend step.
- To avoid reserved/forge variable-name collisions and avoid placing a token in
  the remote URL, inject the same `github_token` secret as
  `COLLAB_GITHUB_TOKEN` and pass it to git with a temporary `GIT_ASKPASS`
  script.
- `verify-github-woodpecker-status.mjs` should read `COLLAB_GITHUB_TOKEN`
  directly so the workflow does not need to assign the secret into a command
  line.
- Woodpecker preprocesses `${...}` expressions in command strings before the
  step starts, so secret/runtime shell variables in commands must use
  `$${...}` escaping.

Observed follow-up after PR #29 merge to main:

- `main-local-smoke` succeeded and kept a Vite process running, but the process
  was started from Woodpecker's temporary local backend workspace.
- After the pipeline finished, the temporary workspace was cleaned down to Vite
  cache files, so the process kept listening on `127.0.0.1:5173` but returned
  `404` for app routes.
- CD must run services from a stable MacBook deployment checkout, not from the
  local backend temp workspace. Provide this path through `local_deploy_root`
  / `COLLAB_LOCAL_DEPLOY_ROOT` and keep it separate from dirty development
  worktrees.

Candidate change:

```yaml
skip_clone: true

steps:
  - name: main-local-smoke
    image: bash
    when:
      - event: [push, pull_request, manual]
    environment:
      COLLAB_GITHUB_TOKEN:
        from_secret: github_token
      COLLAB_LOCAL_DEPLOY_ROOT:
        from_secret: local_deploy_root
    commands:
      - |
        if [ -z "$${COLLAB_GITHUB_TOKEN:-}" ]; then
          echo "Missing github_token secret for local smoke checkout."
          exit 1
        fi
        if [ -z "$${COLLAB_LOCAL_DEPLOY_ROOT:-}" ]; then
          echo "Missing local_deploy_root secret for stable local deployment."
          exit 1
        fi
        if [ "${CI_PIPELINE_EVENT:-}" != "push" ] || [ "${CI_COMMIT_BRANCH:-}" != "main" ]; then
          echo "Skipping main-local-smoke for event ${CI_PIPELINE_EVENT:-unknown} on branch ${CI_COMMIT_BRANCH:-unknown}."
          exit 0
        fi
      - |
        askpass="$(mktemp)"
        cat > "$${askpass}" <<'EOF'
        #!/bin/sh
        case "$1" in
          *Username*) echo "x-access-token" ;;
          *Password*) printf "%s\n" "$${COLLAB_GITHUB_TOKEN}" ;;
          *) printf "%s\n" "$${COLLAB_GITHUB_TOKEN}" ;;
        esac
        EOF
        chmod 700 "$${askpass}"
        git init .
        git remote add origin "https://github.com/${CI_REPO}.git"
        GIT_ASKPASS="$${askpass}" GIT_TERMINAL_PROMPT=0 git fetch --depth 1 origin "${CI_COMMIT_SHA}"
        git checkout --detach FETCH_HEAD
      - |
        deploy_root="$${COLLAB_LOCAL_DEPLOY_ROOT}"
        case "$${deploy_root}" in
          /*) ;;
          *)
            echo "local_deploy_root must be an absolute path: $${deploy_root}"
            exit 1
            ;;
        esac
        mkdir -p "$(dirname "$${deploy_root}")"
        if [ -f "$${deploy_root}/config/ci/scripts/stop-local-services.mjs" ]; then
          (cd "$${deploy_root}" && node config/ci/scripts/stop-local-services.mjs --target macbook-local --if-owned)
        fi
        if [ ! -d "$${deploy_root}/.git" ]; then
          rm -rf "$${deploy_root}"
          GIT_ASKPASS="$${askpass}" GIT_TERMINAL_PROMPT=0 git clone --no-checkout "https://github.com/${CI_REPO}.git" "$${deploy_root}"
        fi
        git -C "$${deploy_root}" remote set-url origin "https://github.com/${CI_REPO}.git"
        GIT_ASKPASS="$${askpass}" GIT_TERMINAL_PROMPT=0 git -C "$${deploy_root}" fetch --depth 1 origin "${CI_COMMIT_SHA}"
        git -C "$${deploy_root}" checkout --detach FETCH_HEAD
        rm -f "$${askpass}"
```

Do not rely on workflow-level filters for this CD workflow until the live server
behavior is proven. Do not rely on the managed clone plugin for the local
backend until a local backend pipeline proves that it can create runnable steps.
Do not rely on `pull_request_closed` for same-PR CD until that event creates
runnable steps in this repository.

For `push/main`, the CI-before-CD status verifier can check the merge commit SHA
because the category `push` statuses are attached to the same commit. If the
pipeline is ever moved back to `pull_request_closed`, the verifier must resolve
the merged PR head SHA.

Validation:

```sh
npm run ci:woodpecker:sync-turbo-secrets
npm run ci:validate-woodpecker
woodpecker-cli pipeline ls 1 --output-no-headers
```

Success evidence:

- feature branch push and PR pipelines contain a guarded `main-local-smoke` step
  that exits without deploying;
- main push pipeline contains a `main-local-smoke` step that passes the guard;
- Woodpecker no longer logs `when filters filtered out all steps` for
  `push/main`;
- Woodpecker no longer reports `secret "github_token" not found`;
- Woodpecker no longer injects an empty checkout token on `push/main`;
- the local backend job checks out the merge commit itself before running Node
  scripts;
- the local backend job then checks out the same commit into the stable
  `COLLAB_LOCAL_DEPLOY_ROOT` and runs local services from that path;
- the local service report is refreshed after the merge-triggered CD run.

### 2. Verify Local Backend Agent Routing

Ensure CD uses the host local backend agent, not the Docker backend agent.

Required runtime facts:

```text
WOODPECKER_BACKEND=local
WOODPECKER_FILTER_LABELS=backend=local
WOODPECKER_SERVER=localhost:9000
Woodpecker repo trusted.security=true
Woodpecker repo trusted.network=true
Woodpecker repo trusted.volumes=true
```

The local backend executes commands directly on the host, so the Woodpecker
repository must be explicitly trusted before `backend=local` workflows can be
selected safely. The current repository setting was updated with
`woodpecker-cli repo update 1 --trusted-security --trusted-network --trusted-volumes --unsafe`.

The workflow should retain:

```yaml
labels:
  backend: local
```

Validation:

```sh
npm run ci:woodpecker:local-agent:status
npm run ci:audit-local-smoke
```

Success evidence:

- host local agent process is running;
- readiness audit has no blockers;
- `main-local-smoke` job is picked up by the local agent.

### 3. Preserve CI-Before-CD Ordering

CD should not restart local runtime services before CI evidence is available.
Keep or improve the existing required-check verification so the main push CD
step validates category statuses before service restart.

Required categories:

- quality
- loop architecture
- fitness
- typecheck
- test
- coverage
- build

Validation:

```sh
npm run ci:validate-woodpecker
node config/ci/scripts/verify-github-woodpecker-status.mjs --help
```

If main merge commits cannot reliably see PR commit statuses, the plan should
record the limitation and use the latest merge PR head SHA or Woodpecker
pipeline metadata as the status source. This must remain explicit; do not allow
CD to silently skip CI evidence.

### 4. Produce Durable Runtime Service Evidence

Confirm `run-main-local-smoke.mjs` writes reports before and after failures and
that `validate-main-local-smoke-report.mjs` checks the selected profile strictly.

Minimum report requirements:

- target id;
- profile;
- selected services;
- build step status;
- stop previous owned services step status;
- start service step status;
- health check status;
- smoke command status;
- cleanup or keep-alive policy result;
- final `ok` flag.

Important policy decision:

- For a true local CD deployment, services should remain active after successful
  deployment.
- Cleanup should still run on failure or when invoked in transient smoke mode.

If the current runner always stops services in `finally`, split modes:

```text
--mode smoke-transient
  start -> validate -> stop

--mode deploy-local
  stop previous owned services -> start -> validate -> keep running
```

The main push CD path should use `deploy-local`, while local development smoke
can keep `smoke-transient`.

### 4.1 Prepare MCP Smoke Artifact

`web-only` uses `npm run smoke:mcp-chat`. That smoke command starts
`apps/agent/collab-agent-mcp/dist/server.js`, but the artifact package is not
part of the root Turborepo build graph. The root smoke script should build the
MCP artifact before running the smoke client so a fresh CI checkout does not
fail after the web service has already started.

### 5. Validate Port Conflict And Restart Policy

The MacBook target already declares:

```json
"conflictPolicy": "stop-then-restart"
```

Implementation should distinguish:

- CI-owned services recorded in `.tmp/ci-local-smoke/services.json`;
- unmanaged processes occupying required ports.

Policy:

- stop CI-owned processes automatically;
- fail with a clear blocker when an unmanaged process owns a required port;
- never kill unmanaged local processes without explicit operator approval.

Validation:

```sh
node config/ci/scripts/check-local-prerequisites.mjs --profile local-smoke --target macbook-local
node config/ci/scripts/run-main-local-smoke.mjs --target macbook-local --profile web-only --report-path .tmp/ci-local-smoke/reports/main-local-smoke.json
```

### 6. Keep Category Statuses Visible

Preserve separate Woodpecker workflow files for category checks. The CD recovery
must not collapse category checks back into a single aggregate status.

Expected PR-visible contexts:

- `ci-quality`
- `ci-loop-architecture`
- `ci-fitness`
- `ci-typecheck`
- `ci-test`
- `ci-coverage`
- `ci-build`
- `main-local-smoke` or `cd-macbook-local-smoke` on main push

Update `config/ci/woodpecker/required-checks.json` only if actual visible names
change.

## Agent Workflow Architecture

This section applies
[Pre-Route Workflow Resolution](../../artifacts/loop-architecture/core/pre-route-workflow-resolution.md)
before implementation.

### Extracted Phases

| Phase                  | Evidence signal                    | Primary pattern       | Nested pattern        | Output                                            |
| ---------------------- | ---------------------------------- | --------------------- | --------------------- | ------------------------------------------------- |
| Trigger diagnosis      | ordered evidence handoff           | `pipeline`            | `generator_validator` | root-cause note for workflow filtering            |
| CI/CD config review    | independent review across criteria | `fan_out_fan_in`      | `expert_pool`         | accepted config changes and rejected false causes |
| Runtime service review | capability-specific branching      | `expert_pool`         | `pipeline`            | profile and service lifecycle decision            |
| Implementation         | produce, validate, revise          | `generator_validator` | `pipeline`            | bounded patch set                                 |
| Validation synthesis   | independent review across criteria | `fan_out_fan_in`      | `expert_pool`         | final evidence table and residual risk            |

### Parallel Work Structure

Parallelizable review packets:

1. Woodpecker workflow reviewer
   - owns `when`, `labels`, pipeline creation, required status names.
2. Runtime service lifecycle reviewer
   - owns `run-main-local-smoke`, start/stop behavior, report durability.
3. Local environment reviewer
   - owns Node/npm/Docker/agent/port readiness and unmanaged process policy.
4. Governance reviewer
   - owns branch contract, check visibility, loop evidence, PR readiness.

Fan-in criteria:

- each packet states accepted findings, rejected findings, and unresolved risk;
- no patch is accepted unless it has a validation command;
- CD service keep-alive behavior must be explicitly decided before main push;
- any broadened governance rule remains report-only unless lifecycle hardening
  promotes it.

### Improvement Dimensions

| Dimension            | Current risk                                             | Improvement                                                          |
| -------------------- | -------------------------------------------------------- | -------------------------------------------------------------------- |
| Root-cause discovery | pipeline failed before steps, making service logs absent | separate trigger diagnosis from service runtime debugging            |
| Token use            | repeated reading of all CI files                         | bounded reviewer packets read only relevant evidence                 |
| Speed                | serial diagnosis of trigger, runtime, and governance     | fan-out review lets independent checks happen in parallel            |
| Quality              | CD success could mean transient smoke only               | report must prove whether services remain active                     |
| Governance safety    | accidental direct main fix or broad CI refactor          | branch operation contract and one-slice scope                        |
| Reusability          | MacBook CD rules hidden in scripts                       | durable report and target profile policy become future tool evidence |

## Validation Ladder

Run these before opening the PR:

```sh
npm run ci:validate-woodpecker
npm run ci:audit-local-smoke
npm run ci:audit-turborepo
npm run fitness
node config/ci/scripts/run-typecheck.mjs
node config/ci/scripts/run-test.mjs
node config/ci/scripts/run-build.mjs
```

Run these for local CD evidence:

```sh
node config/ci/scripts/run-main-local-smoke.mjs --target macbook-local --profile web-only --report-path .tmp/ci-local-smoke/reports/main-local-smoke.json
node config/ci/scripts/validate-main-local-smoke-report.mjs --target macbook-local --profile web-only --report-path .tmp/ci-local-smoke/reports/main-local-smoke.json --strict
```

Run these after merge:

```sh
woodpecker-cli pipeline ls 1 --output-no-headers
curl -i http://127.0.0.1:5173/
test -f .tmp/ci-local-smoke/services.json
test -f .tmp/ci-local-smoke/reports/main-local-smoke.json
```

## Acceptance Criteria

- Main push creates a CD pipeline with at least one executable CD step.
- CD step runs on the host local backend agent.
- CI required categories are verified before service restart.
- `web-only` profile starts the runtime web service on port `5173`.
- The selected profile's health checks pass.
- CD report is written and strict validation passes.
- Successful local CD leaves intended runtime services active.
- Failure mode leaves clear logs and does not kill unmanaged processes.
- GitHub/Woodpecker status visibility remains category-based.
- PR includes validation evidence and residual risk.

## Residual Risks

- If Woodpecker webhook payloads differ between PR, branch push, and main merge,
  the trigger fix may need one additional iteration after main push evidence.
- If the current smoke runner's cleanup behavior is intentionally transient,
  switching main CD to keep services active changes operational semantics and
  must be documented in the PR.
- Backend profiles may still fail due workspace or chat runtime health issues;
  this plan keeps initial recovery focused on `web-only` unless new evidence
  proves broader profiles are stable.
- Public tunnel or GitHub OAuth misconfiguration can block Woodpecker UI access,
  but should not block local CD execution once webhooks reach the server.

## Out Of Scope

- Creating a long-lived release branch model.
- Replacing Woodpecker with another CI provider.
- Expanding CD to production hosting.
- Automatically killing unmanaged local processes.
- Making report-only loop findings hard gates.
