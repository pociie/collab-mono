# Woodpecker Local Loop CI/CD Stabilization Plan

Status: active planning document for stabilizing the Woodpecker CI/CD loop from
local reproduction through patch validation.

## Purpose

이 문서는 `main` 병합 이후 Woodpecker CD 과정에서 반복되는 실패를 로컬에서
재현하고, 원인을 분류한 뒤, 작은 패치 단위로 안정화하기 위한 실행 계획이다.

목표는 다음과 같다.

- 현재 Woodpecker에서 실제 실행되는 pipeline과 workflow 정의를 확인한다.
- 동일한 명령을 로컬에서 재현해 실패 원인을 증거로 남긴다.
- `artifacts/loop-architecture/` 원칙에 맞춰 agent architecture, 병렬 조사,
  fan-in, 패치, 검증을 분리한다.
- Cloudflare quick tunnel, Vercel gateway, Woodpecker secret, repository
  workflow 정의를 한 흐름에서 검증한다.
- `main` push 이후 안정적인 CI 통과와 CD smoke/deploy verification까지 이어지는
  운영 루프를 만든다.

## Source References

- [Loop Architecture](../../../artifacts/loop-architecture/README.md)
- [Loop Governance](../../../artifacts/loop-architecture/core/loop-governance.md)
- [Loop Execution Guardrails](../../../artifacts/loop-architecture/core/loop-execution-guardrails.md)
- [Loop Composition Guide](../../../artifacts/loop-architecture/core/loop-composition-guide.md)
- [Pre-Route Workflow Resolution](../../../artifacts/loop-architecture/core/pre-route-workflow-resolution.md)
- [Agent Composition Governance](../../../artifacts/loop-architecture/core/agent-composition-governance.md)
- [Execution Provenance Governance](../../../artifacts/loop-architecture/core/execution-provenance-governance.md)
- [Source Control Governance](../../../artifacts/loop-architecture/core/source-control-governance.md)
- [Branch Operation Governance](../../../artifacts/loop-architecture/core/branch-operation-governance.md)
- [Project Structure](../../architecture/project-structure.md)
- [Agent Workflow](../../operations/agent-workflow.md)
- [Woodpecker workflows](../../../.woodpecker)
- [CI/CD scripts](../../../config/cicd)
- [Woodpecker gateway README](../../../config/cicd/woodpecker/README.md)

## Current Evidence

최근 수동 실행된 Woodpecker pipeline evidence:

- Pipeline: `#80`
- Event: `manual`
- Branch: `main`
- Commit: `a80af684b1d128f4897d6873fbb1844f3c3f2ef9`
- Started: `2026-07-27 06:30:15 KST`
- Finished: `2026-07-27 06:33:23 KST`
- Result: failure

실행된 workflow:

| Workflow                      | Result  | Primary signal                                               |
| ----------------------------- | ------- | ------------------------------------------------------------ |
| `ci-build`                    | failure | `npm ci` 중 `@collab/tool-design-editor` prepare script 실패 |
| `ci-coverage`                 | failure | `npm ci` 중 동일 prepare script 실패                         |
| `ci-fitness`                  | failure | `npm ci` 중 동일 prepare script 실패                         |
| `ci-governance-policy`        | failure | `npm ci` 중 동일 prepare script 실패                         |
| `ci-loop-architecture`        | failure | workflow가 stale `resources/artifacts/...` 경로 사용         |
| `ci-quality`                  | failure | `npm ci` 중 동일 prepare script 실패                         |
| `ci-test`                     | failure | `npm ci` 중 동일 prepare script 실패                         |
| `ci-turborepo-remote-cache`   | failure | `npm ci` 중 동일 prepare script 실패                         |
| `ci-typecheck`                | failure | `npm ci` 중 동일 prepare script 실패                         |
| `main-local-smoke`            | success | manual event라 smoke step이 의도적으로 skip                  |
| `runtime-component-readiness` | failure | clone 단계에서 `git lfs` executable 없음                     |

현재 관측된 원인 후보:

1. `apps/tools/design-editor/package.json`의 `prepare` lifecycle이
   generated design-editor run evidence에 의존하는 task로 연결되어 `npm ci`
   install gate를 막는다. 과거 관측에서는 group-only invocation ambiguity로
   실패했고, runner 보정 이후에는 missing generated artifact가 다음 blocker로
   드러났다.
2. `.woodpecker/ci-loop-architecture.yml`이 현재 source root인
   `artifacts/loop-architecture/...` 대신 `resources/artifacts/...`를 참조한다.
3. `.woodpecker/runtime-component-readiness.yml`에는 다른 workflow와 달리
   `clone.git.settings.lfs: false`가 없어 local backend clone에서
   `git: 'lfs' is not a git command`로 실패한다.
4. `.woodpecker/main-local-smoke.yml`은 `main` push CD 확인용이며, manual event에서는
   skip되므로 수동 실행만으로는 post-merge CD path가 실제로 검증되지 않는다.
5. Cloudflare quick tunnel과 Vercel gateway는 pipeline failure의 직접 원인은
   아니지만, `/Users/judangs/project/personal/develop/woodpecker.env`의
   `WOODPECKER_HOST`가 stale quick tunnel을 가리키면 CLI 검증과 secret sync
   진입점이 다시 흔들릴 수 있다.

최근 gateway evidence:

- Stable gateway: `https://project-7qa0p.vercel.app`
- Current quick tunnel used by gateway ensure flow:
  `https://heading-hence-missing-science.trycloudflare.com`
- Vercel Edge Config key: `woodpeckerOrigin`
- Gateway health after ensure: reachable

## Scope

In scope:

- Woodpecker workflow inventory and event/label/clone behavior 확인.
- 로컬에서 Woodpecker command path를 재현하는 harness 또는 Make target 정리.
- `npm ci` lifecycle failure, loop architecture path drift, local backend clone
  LFS failure, manual vs push CD semantics의 패치 계획.
- secret 값 자체가 아니라 secret name, presence, command consumption 경로 대조.
- gateway quick tunnel ensure flow가 CI/CD 진입 전에 실행되는 운영 절차 정리.

Out of scope:

- Vercel encrypted secret value 복호화.
- 장기 branch model 변경.
- 전체 source tree reorganization.
- Woodpecker를 다른 CI provider로 교체.
- report-only loop workflow를 즉시 hard gate로 승격.

## Loop Classification

- Request classification: `plan_update` with CI/CD stabilization roadmap.
- Governance layer: repository CI/CD operating plan plus loop execution
  provenance.
- Selected slice: Woodpecker local reproduction and stabilization plan.
- Active source evidence:
  - `.woodpecker/*.yml`
  - `config/cicd/**`
  - `apps/tools/design-editor/package.json`
  - `/Users/judangs/project/personal/develop/woodpecker.env`
  - Woodpecker pipeline `#80` logs and SQLite-derived metadata
- Generated evidence location:
  - `.tmp/cicd-loop/<run-id>/`

Generated run outputs must stay under `.tmp/cicd-loop/**` or another run-managed
artifact directory. They should be referenced from the plan or completion report,
but not committed as source documentation unless a later slice intentionally
promotes a summarized finding.

## Agent Workflow Architecture

Use a pipeline with nested fan-out/fan-in review.

```text
Wave 0: shared evidence snapshot
  -> Wave 1: independent reviewers in parallel
       pipeline inventory reviewer
       local reproduction reviewer
       secret and runtime reviewer
       workflow definition reviewer
  -> Wave 2: fan-in failure classification
  -> Wave 3: bounded patch slices
  -> Wave 4: local and Woodpecker validation
  -> Wave 5: post-merge CD evidence
```

Pattern selection:

| Pattern               | Use                      | Reason                                                                                         |
| --------------------- | ------------------------ | ---------------------------------------------------------------------------------------------- |
| `pipeline`            | overall execution order  | CI/CD stabilization has ordered evidence, patch, validation, and deploy phases                 |
| `fan_out_fan_in`      | Wave 1 investigation     | workflow logs, local reproduction, secrets, and runtime checks are independent read-only lanes |
| `expert_pool`         | provider-specific review | Woodpecker, Vercel, npm lifecycle, and loop governance each need different evidence vocabulary |
| `generator_validator` | patch slices             | every fix needs a before/after local reproduction and validator evidence                       |

Execution mode starts as `local_coordinator_only`.

The plan may switch to `orca_orchestration` or `codex_subagent` only when each
role writes its required artifact and fan-in records the execution matrix.
Otherwise, declared roles remain `declared_not_executed`.

## Architecture Pattern Review Lenses

Architecture patterns are used as review lenses before they become execution
mechanisms. A pipeline failure must first be classified by gate, then reviewed by
independent lanes, synthesized by fan-in, patched through generator-validator
slices, and only then promoted into improved Woodpecker pipeline definitions.

### Pipeline Lens

Use the pipeline lens to find where ordered execution stopped.

CI/CD failures should be classified against this gate sequence:

```text
gateway/tunnel readiness
-> checkout/clone
-> install
-> workflow validation
-> quality/typecheck/test/build
-> remote cache verification
-> local runtime readiness
-> deploy/smoke
-> post-merge evidence
```

Questions:

- Which gate was the first failing gate?
- Did the step reach the command that its workflow name suggests?
- Did a later workflow name hide an earlier gate failure?
- Is the event path `manual`, `push`, or `pull_request`?
- Is a manual result being used as proof of `main` push CD?

Required evidence:

- Woodpecker pipeline number, event, branch, commit, and workflow results.
- Step logs showing the first failing command.
- `.woodpecker/*.yml` command order, event filters, labels, clone settings, and
  dependencies.

Improvement rule:

- Add or reorder pipeline gates only when the failure mode proves that a later
  gate is being executed or reported before its prerequisite is validated.
- Do not classify a workflow by its filename alone. Classify it by the first
  failing command inside the step.

### Fan-Out/Fan-In Lens

Use the fan-out/fan-in lens to avoid single-cause assumptions.

Independent read-only lanes:

| Lane                | Review focus                                     | Root-cause question                                                                 |
| ------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Workflow definition | `.woodpecker/*.yml`                              | Did the workflow definition run the intended event, clone, label, and command path? |
| Install lifecycle   | `package.json`, lockfile, workspace scripts      | Did install fail before the named CI task started?                                  |
| Remote cache        | `turbo.json`, `TURBO_*`, verifier script         | Did Turbo remote cache actually run, and was the hit local or remote?               |
| Runtime/CD          | local backend agent, Node/npm path, deploy root  | Did local runtime prerequisites fail before smoke/deploy?                           |
| Gateway/secrets     | quick tunnel, Vercel gateway, Woodpecker secrets | Did external ingress or secret presence fail before CI execution?                   |
| Loop governance     | plan, evidence, bounded slice                    | Is the proposed patch scoped to the observed failure class?                         |

Fan-in classification values:

- `root_cause`: the first failing gate or the direct behavior defect.
- `contributing_cause`: a related defect that can block later gates after the
  root cause is fixed.
- `not_root_cause`: evidence shows the component did not execute or did not
  fail.
- `blocked_evidence`: required proof is unavailable.
- `deferred_follow_up`: valid improvement, but not part of the current bounded
  patch.

Improvement rule:

- A patch can start only after fan-in identifies the root-cause gate and names
  which findings are deferred.
- If multiple lanes find failures, fix the earliest gate first unless a later
  gate prevents evidence collection for the earlier one.

### Expert Pool Lens

Use the expert pool lens to read the same CI failure through different
specialized vocabularies.

Recommended reviewers:

| Reviewer                        | Looks at                                          | Outputs                               |
| ------------------------------- | ------------------------------------------------- | ------------------------------------- |
| Woodpecker reviewer             | events, clone, labels, steps, dependencies        | workflow gate map and config drift    |
| npm workspace reviewer          | `npm ci`, lifecycle hooks, workspace additions    | install failure classification        |
| Turborepo/Vercel cache reviewer | `TURBO_TOKEN`, `TURBO_TEAM`, Turbo summaries      | remote cache readiness and hit source |
| Local runtime reviewer          | host agent, Node/npm path, `git-lfs`, deploy root | local backend readiness blockers      |
| Loop governance reviewer        | bounded slice, provenance, validation ladder      | patch scope and stop conditions       |

Required evidence:

- Each reviewer names source files inspected and commands run.
- Each reviewer distinguishes `normal`, `failed`, and `not_executed`.
- Each reviewer records when a finding is inferred rather than directly
  observed.

Improvement rule:

- Do not let a provider-specific workflow name dominate the diagnosis. For
  example, a `ci-turborepo-remote-cache` failure is an install failure if the
  step stopped during `npm ci` before the verifier script ran.

### Generator-Validator Lens

Use the generator-validator lens for every patch slice.

Generator responsibilities:

- choose the smallest code, workflow, or script change that addresses the
  selected failure class;
- avoid broad cleanup;
- state what the patch intentionally does not validate.

Validator responsibilities:

- run the before/after reproduction command for the selected failure class;
- run the smallest static workflow check that covers touched files;
- defer later gates until earlier gates pass.

Patch packet fields:

- failure class;
- first failing command;
- patch intent;
- files changed;
- before command and result;
- after command and result;
- validation commands;
- deferred validation;
- rollback path.

Improvement rule:

- A patch is accepted only when the validator proves that the selected failure
  class moved from failing to passing, or records a new first failing gate.

### Supervisor Lens

Use the supervisor lens to decide when the pipeline can be rerun.

Supervisor questions:

- Has the earliest failing gate been patched and validated locally?
- Are parallel findings synthesized into one next action?
- Is the next Woodpecker run a diagnostic manual run or a `main` push CD run?
- Is gateway ingress healthy before triggering provider-facing checks?
- Are generated evidence files free of secret values before they are retained?

Rerun rules:

- Run a Woodpecker manual pipeline after local install, workflow, and gateway
  checks pass.
- Treat manual `main-local-smoke` skip as expected diagnostic behavior unless a
  manual smoke workflow is intentionally introduced.
- Claim CD completion only after a `main` push pipeline reaches deploy/smoke and
  records evidence.

## Remote Cache Interpretation Rules

Remote cache evidence must be interpreted separately from install and runtime
environment evidence.

Turborepo remote cache does not share `node_modules`, OS packages, Git LFS, host
agent state, Cloudflare tunnels, or Vercel gateway state. It shares Turbo task
cache metadata, logs, and declared task outputs when the task is cacheable and
the remote cache credentials are valid.

Classifications:

| Evidence                                            | Meaning                                                                   |
| --------------------------------------------------- | ------------------------------------------------------------------------- |
| `npm ci` fails before verifier command              | install gate failure, not remote cache failure                            |
| `TURBO_TOKEN` or `TURBO_TEAM` missing               | remote cache credential blocker                                           |
| Turbo logs `Remote caching disabled`                | remote cache disabled blocker when remote cache is required               |
| Turbo task cache `source: LOCAL`                    | local cache hit, not proof of cloud sharing                               |
| Turbo task cache `source: REMOTE` or `remote: true` | remote cache hit evidence                                                 |
| task has no declared or produced outputs            | weak remote cache verification target                                     |
| verifier exits with warnings only                   | diagnostic pass with follow-up, unless `--require-remote-hit` is selected |

Pipeline improvement rules:

- Keep `npm ci` as an explicit prerequisite before remote cache verification.
- Consider splitting install validation from remote cache verification when logs
  repeatedly conflate the two failure classes.
- Use `--require-remote-cache` to prove credentials and remote-cache enablement.
- Use `--require-remote-hit` only when the selected task has stable outputs and
  a prior run can reasonably populate the remote cache.
- Prefer a verification target with real `outputs` in `turbo.json`; a
  syntax-only package such as `@collab/woodpecker-gateway` can prove command
  execution but is weak evidence for output sharing.

## Pipeline Improvement Decision Rules

Use these rules to decide whether a finding should change pipeline definitions,
scripts, documentation, or only run evidence.

| Finding                                | Improvement target                                                           |
| -------------------------------------- | ---------------------------------------------------------------------------- |
| repeated first-gate ambiguity          | split or rename workflow/step so the visible status matches the failing gate |
| stale source path in workflow          | patch `.woodpecker/*.yml` and add workflow validation coverage               |
| install lifecycle failure              | patch package script or lifecycle runner before changing downstream CI tasks |
| missing local backend tool             | patch local backend workflow clone/runtime prerequisites                     |
| secret presence mismatch               | patch secret manifest, sync workflow, or runbook; do not expose values       |
| remote cache enabled but no remote hit | improve verifier target or acceptance criteria                               |
| manual workflow skipped by design      | document diagnostic semantics or add a separate manual smoke workflow        |
| gateway stale origin                   | patch gateway ensure/runbook outside Woodpecker-only execution path          |

Promotion rule:

- A finding becomes an improved pipeline definition only after local
  reproduction, patch validation, and fan-in acceptance.
- Findings without enough evidence remain report-only and should not harden CI
  gates yet.

## Role Contracts

| Role                         | Output artifact                                              | Completion signal                                                                 |
| ---------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Pipeline Inventory Reviewer  | `.tmp/cicd-loop/<run-id>/pipeline-inventory.json`            | Pipeline id, commit, event, workflows, labels, commands, and results are captured |
| Workflow Definition Reviewer | `.tmp/cicd-loop/<run-id>/workflow-definition-audit.md`       | `.woodpecker/*.yml` paths, clone settings, event filters, and labels are mapped   |
| Local Reproduction Reviewer  | `.tmp/cicd-loop/<run-id>/local-reproduction.md`              | failing Woodpecker commands are reproduced locally with command and result        |
| Secret And Runtime Reviewer  | `.tmp/cicd-loop/<run-id>/secret-runtime-matrix.md`           | env/secret names and consumers are mapped without exposing secret values          |
| Patch Owner                  | branch commits and `.tmp/cicd-loop/<run-id>/patch-report.md` | one bounded fix is implemented with validation evidence                           |
| Validation Synthesizer       | `.tmp/cicd-loop/<run-id>/fan-in-report.md`                   | findings are classified as fixed, blocked, deferred, or not root cause            |

Each artifact must include:

- `execution_mode`
- `executor`
- `started_at`
- `completed_at`
- commands or source files inspected
- files written
- provenance check

## Branch Operation Contract

- Base branch: `origin/main`
- Work branch pattern: `infra/woodpecker-local-loop-cicd-stabilization`
- Source-control mode: `new_worktree_from_remote_base` for implementation
  slices; documentation-only continuation may use the current clean checkout.
- Worktree policy: use a dedicated worktree if another slice is active or the
  checkout contains unrelated changes.
- Branch scope: one bounded CI/CD stabilization slice per branch.
- PR target: `main`
- Update policy: merge `origin/main` into a published branch; do not rebase
  without explicit approval.
- Commit policy: split by reviewable meaning:
  - plan and evidence harness;
  - npm lifecycle fix;
  - Woodpecker path/clone fix;
  - gateway or secret validation integration;
  - documentation/runbook update.
- Required checks: affected local reproduction, Woodpecker workflow validation,
  required check manifest validation, relevant package checks, and post-merge
  smoke evidence.
- Merge policy: PR merge to `main`; direct push only when the operator
  explicitly requests emergency mainline repair.
- Post-merge: verify Woodpecker `main` push pipeline and record CD evidence.

## Execution Plan

### Slice 0. Evidence Snapshot

Capture the current state before editing.

Commands:

```sh
git status --short --branch
git rev-parse HEAD
node config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs
node config/cicd/scripts/woodpecker/validate-woodpecker-required-checks.mjs
make ci-woodpecker-gateway-check
```

Artifacts:

- `.tmp/cicd-loop/<run-id>/source-state.md`
- `.tmp/cicd-loop/<run-id>/pipeline-80-inventory.json`

Exit criteria:

- pipeline id, commit sha, workflow names, and current gateway status are
  recorded.

### Slice 1. Local Reproduction Harness

Build a repeatable way to run the same failure classes locally before patching.

Minimum reproduction commands:

```sh
npm --workspace @collab/tool-design-editor run prepare
python3 resources/artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
node config/cicd/scripts/local-smoke/audit-main-local-smoke-readiness.mjs --target macbook-local --profile tools-ui --strict
```

Preferred harness shape:

- add a dedicated script or Make target only if repeated manual commands become
  error-prone;
- keep harness commands delegated to existing `config/cicd/scripts/**`;
- write local run evidence to `.tmp/cicd-loop/<run-id>/`.

Exit criteria:

- at least one failing local command exists for each failure class before a
  patch is accepted.

### Slice 2. Fix npm Lifecycle Failure

Problem:

```text
Missing task for design-editor task group: prepare
```

Likely local reproduction:

```sh
npm --workspace @collab/tool-design-editor run prepare
```

Patch options:

1. Make the package lifecycle `prepare` script install-safe and free of
   generated artifact prerequisites.
2. Keep source-apply input generation available as an explicit, opt-in task.
3. Teach `scripts/run-design-editor-task.mjs` to resolve a default task only for
   single-task groups.
4. Remove the package lifecycle hook only if the task is not needed during
   install and the owning tool docs agree.

Preferred first patch:

- split install lifecycle preparation from source-apply input generation:
  - `prepare` runs an install-safe task with no generated evidence dependency;
  - `prepare:source-apply-inputs` runs the artifact-producing source-apply
    preparation task explicitly;
- keep multi-task groups strict so ambiguous group-only calls still fail.

Validation:

```sh
npm --workspace @collab/tool-design-editor run prepare
npm ci
node config/cicd/scripts/core/run-quality.mjs
```

Exit criteria:

- `npm ci` no longer fails before CI command steps execute.

### Slice 3. Fix Loop Architecture Workflow Path Drift

Problem:

`.woodpecker/ci-loop-architecture.yml` refers to stale paths:

```text
resources/artifacts/loop-architecture/scripts/check_loop_architecture.py
resources/artifacts/loop-architecture
resources/plan/harness
```

Current source locations:

```text
artifacts/loop-architecture
docs/plan/harness
```

Patch:

- update `.woodpecker/ci-loop-architecture.yml` to use current source roots;
- keep the workflow `clone.git.settings.lfs: false` unchanged;
- run the same scripts locally with the updated paths.

Validation:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/loop-architecture
python3 artifacts/loop-architecture/scripts/check_loop_registry.py
node config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs
```

Exit criteria:

- `ci-loop-architecture` no longer fails due missing path drift.
- historical `docs/plan/harness` link drift is not promoted into a hard
  Woodpecker gate unless a later bounded documentation cleanup accepts that
  lifecycle hardening.

### Slice 4. Fix Local Backend Clone LFS Failure

Problem:

`runtime-component-readiness` is manual/local backend workflow, but unlike other
Woodpecker workflows it does not disable Git LFS during clone. Current local
backend environment does not have `git-lfs`, so clone fails before readiness
steps run.

Patch:

- add explicit clone settings:

```yaml
clone:
  git:
    image: woodpeckerci/plugin-git
    settings:
      lfs: false
```

Validation:

```sh
node config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs
```

Then run Woodpecker manual `runtime-component-readiness` and confirm failure has
moved past clone. If readiness checks fail after clone, classify those as new
runtime readiness findings instead of mixing them with the LFS patch.

Exit criteria:

- no `git: 'lfs' is not a git command` failure remains in the workflow.

### Slice 5. Clarify Manual Pipeline vs Main Push CD

Problem:

Pipeline `#80` was `manual`. `main-local-smoke` reported success because it
skipped manual events:

```text
Skipping main-local-smoke for event manual on branch main.
```

This is not proof that `main` push CD works.

Patch options:

1. Keep `main-local-smoke` push-only and document that manual runs are CI
   diagnostics, not CD verification.
2. Add a separate manual smoke workflow that explicitly exercises the same local
   service restart and smoke commands.
3. Add parameterized manual behavior if Woodpecker input support is sufficient
   and validation can prove the selected path.

Preferred first patch:

- keep push CD semantics unchanged;
- add a manual-only readiness/smoke verification path only after Slice 2-4 pass.

Validation:

```sh
node config/cicd/scripts/woodpecker/verify-github-woodpecker-status.mjs --strict --required-group pullRequestMerge --require-success --skip-branch-protection
```

Post-merge validation:

- merge through PR;
- confirm a new `main` push pipeline ran;
- confirm `main-local-smoke` did not skip and wrote its deploy/smoke report.

### Slice 6. Stabilize Gateway And Secret Consumption

Problem:

Woodpecker webhooks and CLI calls can fail before CI starts if the public tunnel
or gateway origin is stale. This is separate from the command failures inside
pipeline `#80`, but it is part of stable CD operation.

Current tooling:

```sh
make ci-woodpecker-gateway-check
make ci-woodpecker-gateway-ensure
node config/cicd/scripts/woodpecker-secrets/validate-woodpecker-repository-secrets.mjs --env-file /Users/judangs/project/personal/develop/woodpecker.env
```

Patch and runbook work:

- update local operator env so `WOODPECKER_HOST` points at the stable gateway,
  not an expiring quick tunnel;
- treat quick tunnel URL as runtime state managed by
  `ensure-woodpecker-gateway-origin.mjs`;
- keep Vercel Edge Config `woodpeckerOrigin` as the current quick tunnel source
  used by the gateway;
- do not put the quick tunnel URL directly into committed Woodpecker workflows.

Validation:

```sh
WOODPECKER_HOST=https://project-7qa0p.vercel.app \
WOODPECKER_GATEWAY_PUBLIC_HOST=https://project-7qa0p.vercel.app \
node config/cicd/scripts/woodpecker-secrets/validate-woodpecker-repository-secrets.mjs --env-file /Users/judangs/project/personal/develop/woodpecker.env

make ci-woodpecker-gateway-check
```

Exit criteria:

- secret presence validation passes without relying on a stale quick tunnel host;
- gateway health confirms the currently configured origin is reachable.

## Validation Ladder

Run the smallest validation that proves the touched slice, then widen.

| Level             | Commands                                                                                                                                         | Required before                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| Workflow static   | `node config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs`                                                                          | any `.woodpecker/**` patch          |
| Required checks   | `node config/cicd/scripts/woodpecker/validate-woodpecker-required-checks.mjs`                                                                    | status/check manifest patch         |
| npm lifecycle     | `npm --workspace @collab/tool-design-editor run prepare`, `npm ci`                                                                               | rerunning category CI               |
| Loop architecture | `python3 artifacts/loop-architecture/scripts/check_loop_architecture.py`, `check_loop_links.py artifacts/loop-architecture`, and registry checks | rerunning `ci-loop-architecture`    |
| Gateway           | `make ci-woodpecker-gateway-check`                                                                                                               | triggering provider-facing pipeline |
| Secret presence   | `validate-woodpecker-repository-secrets.mjs` with stable gateway env                                                                             | changing secret or env ownership    |
| Live CI           | Woodpecker manual pipeline on the patched branch/main                                                                                            | merge readiness                     |
| Live CD           | Woodpecker `main` push pipeline with `main-local-smoke` not skipped                                                                              | stable CD completion                |

## Acceptance Criteria

- Woodpecker pipeline inventory shows the expected workflow set for the selected
  event.
- Every root-cause class has a local reproduction command and before/after
  evidence.
- `npm ci` reaches command execution without `design-editor` prepare failure.
- `ci-loop-architecture` uses current `artifacts/loop-architecture` paths and
  does not hard-gate historical `docs/plan/harness` link drift.
- `runtime-component-readiness` no longer fails during clone because of missing
  `git-lfs`.
- manual pipeline result is interpreted as CI diagnostic evidence, not as
  `main` push CD proof.
- gateway and Woodpecker secret validation use the stable Vercel gateway host.
- post-merge `main-local-smoke` produces deploy/smoke evidence or a clearly
  recorded blocker.
- architecture pattern findings have been promoted into concrete pipeline,
  script, or runbook changes only when fan-in accepted them.
- improved pipeline definitions are complete for accepted findings:
  - `.woodpecker/*.yml` reflects corrected gate order, clone/runtime
    prerequisites, event semantics, and remote cache checks;
  - `config/cicd/scripts/**` contains any required verifier or gateway support;
  - package lifecycle scripts no longer block install before CI task execution;
  - remote cache verification distinguishes enabled state, local hit, remote
    hit, and weak-output targets.
- final completion includes a Woodpecker diagnostic rerun and, when CD is in
  scope, a `main` push run where deploy/smoke is not skipped.

## Stop Conditions

Stop and fan-in before patching when:

- Woodpecker pipeline evidence cannot be tied to a commit sha and event.
- a failure requires changing root workspaces, root TypeScript references, or
  broad module boundaries outside the selected CI/CD slice.
- Vercel or Woodpecker secret values would need to be exposed rather than
  presence-checked.
- a published branch would require rebase, force push, reset, clean, or
  destructive checkout without explicit operator approval.
- manual pipeline behavior is being used as proof of push CD without an
  additional `main` push run.
- local reproduction cannot be created for a proposed patch and the risk is not
  recorded.

## Fan-In Report Template

Each stabilization run should end with a concise fan-in artifact:

```md
# CI/CD Loop Fan-In Report

## execution_matrix

| Role | Expected artifact | Execution mode | Task or agent ref | Status |
| ---- | ----------------- | -------------- | ----------------- | ------ |

## accepted_findings

## rejected_or_not_root_cause

## patches_applied

## validation_evidence

## remaining_risk

## next_slice
```

## Proposed First Implementation Order

1. Fix `@collab/tool-design-editor` prepare lifecycle ambiguity.
2. Fix `.woodpecker/ci-loop-architecture.yml` stale paths.
3. Add clone LFS disablement to `.woodpecker/runtime-component-readiness.yml`.
4. Run local validation ladder.
5. Re-run Woodpecker manual pipeline and capture new failures.
6. Trigger or observe a real `main` push pipeline to verify CD smoke semantics.
7. Update runbook evidence around stable gateway and secret host usage.

This order removes the failures that currently stop the most workflows first,
then moves to local backend and post-merge CD evidence.
