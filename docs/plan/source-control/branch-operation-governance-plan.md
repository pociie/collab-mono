# Branch Operation Governance Plan

## Purpose

이 문서는 다음 작업부터 repository 변경이 일관된 branch 운영 전략과 PR
규칙에 따라 진행될 수 있도록 계획한다.

목표는 다음과 같다.

- `loop-architecture`의 bounded slice 원칙을 Git branch 운영에 연결한다.
- GitHub Flow를 기본 workflow로 사용하고, 배포 검증에는 GitLab Flow의
  environment promotion 개념을 필요한 만큼만 적용한다.
- Woodpecker CI status를 GitHub PR merge readiness의 기준으로 사용한다.
- 작업 시작 전 branch contract, 작업 완료 후 PR evidence, merge 후 smoke
  verification을 반복 가능한 절차로 만든다.
- `docs/plan/harness/`를 직접 수정하지 않고 source-control 운영 계획을
  `resources/plan/source-control/`에서 관리한다.

## Source References

- [Loop Architecture](../../artifacts/loop-architecture/README.md)
- [Source Control Governance](../../../artifacts/loop-architecture/core/source-control-governance.md)
- [Loop Start Hook](../../../artifacts/loop-architecture/hooks/loop-start.md)
- [Validation Hook](../../../artifacts/loop-architecture/hooks/validation.md)
- [Source Control Protocol](../../../artifacts/loop-architecture/skill/loop-operation/references/source-control-protocol.md)
- [Plan Document Template](../../../artifacts/loop-architecture/skill/loop-plan-generation/references/plan-document-template.md)
- [Woodpecker Main Local Smoke CI/CD Plan](../cicd/main-local-smoke-cicd-plan.md)
- Git workflows reference: <https://medium.com/@detectivecrow2540/git-workflows-f6c8cbada41b>

## Current Gap

현재 `loop-architecture`에는 source-control 기본 원칙이 있다.

- 최신 remote base에서 시작한다.
- 병렬 또는 장기 작업에는 dedicated worktree를 선호한다.
- unrelated dirty checkout 변경을 섞지 않는다.
- 의미 단위로 커밋하고 push 후 PR을 만든다.

하지만 다음 항목은 모든 계획 문서와 PR 운영에 반복 적용될 정도로 명시되어
있지 않다.

- branch naming convention;
- branch type별 역할;
- published branch update policy;
- PR target과 merge readiness 기준;
- Woodpecker status와 loop validation evidence의 PR 기록 방식;
- merge 후 local smoke/deploy verification 연결;
- force push, rebase, reset, clean 같은 위험한 Git 작업의 승인 정책.

## Selected Git Workflow

### Base Model: GitHub Flow

이 저장소의 기본 workflow는 GitHub Flow로 둔다.

```text
origin/main
  -> short-lived work branch
  -> pull request
  -> Woodpecker PR checks
  -> review
  -> merge to main
```

선정 이유:

- `main`을 항상 검증 가능한 기준선으로 유지하기 쉽다.
- branch protection, required status check, review approval과 잘 맞는다.
- long-lived `develop`이나 `release` branch 없이 loop slice 단위 작업을
  작게 유지할 수 있다.
- Woodpecker가 GitHub PR status를 제공하는 현재 CI 구조와 맞다.

### Deployment Supplement: GitLab Flow Concept

배포 흐름은 GitLab Flow의 environment promotion 개념만 보완적으로 사용한다.

현재 단계에서는 별도 `staging` 또는 `production` branch를 만들지 않는다.
대신 `main` merge 후 Woodpecker `main-local-smoke`가 MacBook local target에서
실행 결과를 확인한다.

```text
PR merged into main
  -> Woodpecker main pipeline
  -> MacBook local smoke/deploy target
  -> deployment evidence
```

나중에 외부 staging/production server가 생기면 다음 중 하나를 추가한다.

- release tag 기반 promotion;
- `staging` branch;
- protected environment approval;
- deployment target registry 확장.

## Branch Naming Strategy

| Branch pattern       | Use case                                                | PR target |
| -------------------- | ------------------------------------------------------- | --------- |
| `agent/<task-slug>`  | implementation, planning, refactor, agent-assisted work | `main`    |
| `docs/<task-slug>`   | documentation-only updates                              | `main`    |
| `infra/<task-slug>`  | CI, deploy, config, Woodpecker, Vercel, Docker work     | `main`    |
| `fix/<task-slug>`    | ordinary bug fixes                                      | `main`    |
| `hotfix/<task-slug>` | urgent production or mainline repair                    | `main`    |

Rules:

- branch names should describe the bounded slice, not the whole roadmap;
- one branch should own one bounded slice;
- broad roadmap work should become multiple small branches;
- `main` must not be used as a local implementation branch;
- branch names should use lowercase kebab-case after the prefix.

Examples:

```text
agent/branch-operation-governance
docs/source-control-plan-template
infra/woodpecker-status-check-audit
fix/design-editor-theme-sync
hotfix/main-local-smoke-port-conflict
```

## Branch Operation Contract

Every implementation or documentation plan should include a branch operation
contract before file edits begin.

Recommended template:

```markdown
## Branch Operation Contract

- Base branch: `origin/main`
- Work branch: `<prefix>/<task-slug>`
- Source-control mode: `new_worktree_from_remote_base` | `continue_current_branch`
- Worktree policy: use a dedicated worktree for parallel or long-running work
- Branch scope: one bounded slice only
- PR target: `main`
- Update policy: merge `origin/main` into a published branch; do not rebase without explicit approval
- Commit policy: split by reviewable meaning
- Required checks: Woodpecker PR checks, loop validation, affected package checks
- PR evidence: plan refs, changed artifacts, validation commands, compatibility status, residual risk
- Merge policy: PR merge only; no direct push to `main`
- Post-merge: verify main smoke/deploy status and clean temporary resources
```

## Source-Control Modes

Use the existing loop source-control modes, but bind them to branch strategy.

| Mode                                  | Branch behavior                                                         |
| ------------------------------------- | ----------------------------------------------------------------------- |
| `new_worktree_from_remote_base`       | Fetch `origin/main`, create a new branch and worktree from remote base. |
| `continue_current_branch`             | Continue only when current branch already owns the active slice.        |
| `documentation_only_current_checkout` | Allowed for small docs updates when dirty changes are related and safe. |
| `blocked_needs_handoff`               | Use when branch, worktree, or dirty state cannot be made safe.          |

Default:

- use `new_worktree_from_remote_base` for parallel, long-running, risky, or
  user-visible changes;
- use `continue_current_branch` only when the user explicitly asks to continue
  the current branch and existing changes belong to the same slice.

## Update And Merge Policy

### Published Branches

Once a branch has been pushed to remote or has an open PR:

- prefer `git merge origin/main` to update it;
- do not rebase without explicit operator approval;
- do not force push without explicit operator approval;
- resolve conflicts in the branch, commit the merge, then push.

Reason:

- PR review history remains stable;
- Woodpecker status history remains easier to reason about;
- another worker can continue from the branch without hidden rewrite context.

### Local Unpublished Branches

For a local branch that has not been pushed:

- rebase may be proposed when it simplifies history;
- still require operator approval before destructive rewrite;
- never rebase if unrelated dirty changes would be affected.

### Forbidden Without Explicit Approval

The following commands or equivalent destructive operations require explicit
operator approval:

```sh
git reset --hard
git clean -fd
git rebase
git push --force
git checkout -- <path>
git restore <path>
```

## PR Readiness Rules

A PR is ready only when these facts are visible:

- PR targets `main`;
- branch name follows the selected branch pattern;
- branch owns one bounded slice;
- unrelated dirty files are not included;
- commits are split by reviewable meaning;
- Woodpecker PR statuses are visible;
- required loop and package validation has passed or the limitation is recorded;
- fitness failures are fixed or explicitly documented as blockers;
- public contract compatibility is stated;
- residual risk is stated;
- review conversations are resolved before merge.

Suggested PR body sections:

```markdown
## Plan

- Plan:
- Branch operation contract:
- Selected slice:

## Changes

- ...

## Validation

- ...

## CI

- Woodpecker statuses:
- Fitness:

## Risk

- ...

## Post-Merge

- Main smoke/deploy verification:
- Cleanup:
```

## CI And Deployment Connection

Woodpecker owns CI/CD execution.
GitHub owns repository review, branch protection, and status display.

```text
work branch push
  -> Woodpecker branch/PR checks
  -> GitHub commit status
  -> PR review and merge decision
  -> main push
  -> Woodpecker main-local-smoke
  -> MacBook local deployment verification
```

Branch protection should require Woodpecker statuses, not GitHub Actions jobs.
The required status names should continue to be managed by the Woodpecker
required-checks manifest owned by the CI configuration.

GitHub Actions workflow execution should stay absent unless a later plan
explicitly reverses the CI strategy.

## GitHub Repository Rules

Target repository behavior:

- no direct push to `main`;
- PR required before merge;
- approving review required;
- required status checks from Woodpecker;
- force push disabled on protected branches;
- branch deletion disabled for protected branches;
- conversation resolution required before merge when available;
- branch cleanup after merge for short-lived work branches.

When private repository plan limits prevent automatic enforcement, the same
rules remain repository policy and should be verified through PR checklist,
Woodpecker status checks, and local audit scripts.

## Loop Architecture Changes To Implement

### 1. Add Branch Operation Governance

Add:

```text
resources/artifacts/loop-architecture/core/branch-operation-governance.md
```

The document should define:

- selected Git workflow;
- branch naming strategy;
- branch operation contract;
- worktree policy;
- update and merge policy;
- PR readiness rules;
- CI/deployment linkage;
- dangerous Git operation approval policy;
- post-merge cleanup.

### 2. Update Loop Architecture Indexes

Update:

```text
resources/artifacts/loop-architecture/README.md
resources/artifacts/loop-architecture/registry/loop-artifact-index.md
```

Expected change:

- include `Branch Operation Governance` in common reading order;
- explain that source-control governance covers general safety, while branch
  operation governance covers branch lifecycle and PR rules.

### 3. Update Hooks

Update:

```text
resources/artifacts/loop-architecture/hooks/loop-start.md
resources/artifacts/loop-architecture/hooks/slice-execution.md
resources/artifacts/loop-architecture/hooks/validation.md
```

Expected change:

- `loop-start`: require branch operation contract before edits;
- `slice-execution`: confirm the branch still owns one bounded slice;
- `validation`: record PR readiness, Woodpecker status, loop validation, and
  post-merge expectation.

### 4. Update Source-Control Protocol

Update:

```text
resources/artifacts/loop-architecture/skill/loop-operation/references/source-control-protocol.md
```

Expected change:

- add branch prefix rules;
- add published branch update policy;
- add explicit approval rule for rebase, force push, reset, and clean;
- add PR evidence requirements.

### 5. Update Plan Template

Update:

```text
resources/artifacts/loop-architecture/skill/loop-plan-generation/references/plan-document-template.md
```

Expected change:

- replace the optional `Source Control And Delivery` section with a stronger
  `Branch Operation Contract` template;
- keep source-control evidence questions in the plan quality checklist;
- require branch strategy when a plan will edit files or create a PR.

### 6. Add Optional PR Template

Add or update:

```text
.github/pull_request_template.md
```

This does not reintroduce GitHub Actions.
It only standardizes PR evidence.

The template should include:

- plan reference;
- branch operation contract reference;
- changed artifacts;
- validation commands;
- Woodpecker status;
- fitness status;
- compatibility and risk;
- post-merge smoke/deploy note.

### 7. Extend Git Operation Check

Update:

```text
resources/artifacts/loop-architecture/scripts/check_git_operation.py
```

Add report-only checks for:

- allowed branch prefix;
- direct work on `main`;
- base ancestry;
- target PR branch naming;
- published branch without upstream;
- dirty checkout warning;
- target branch already checked out in another worktree.

This should remain report-only until lifecycle hardening promotes it.

## Agent Workflow Architecture

Use a `pipeline` pattern with small parallel review lanes.

### Primary Pattern: Pipeline

```text
source-control policy discovery
  -> loop architecture document update
  -> template and hook update
  -> script audit update
  -> validation and PR evidence update
```

Reason:

- branch governance affects shared operating rules;
- ordering matters because templates and scripts should reference the new
  governance document after it exists.

### Parallel Lanes

| Lane           | Pattern               | Work                                                                                   |
| -------------- | --------------------- | -------------------------------------------------------------------------------------- |
| Policy lane    | `pipeline`            | Write branch operation governance and update source-control protocol.                  |
| Template lane  | `fan_out_fan_in`      | Update plan template, hook references, PR evidence template.                           |
| CI/GitHub lane | `expert_pool`         | Confirm Woodpecker status names, branch protection assumptions, post-merge smoke flow. |
| Script lane    | `generator_validator` | Extend report-only Git operation checker and validate output.                          |

### Fan-In Contract

Before delivery, synthesize:

- branch governance document links are valid;
- plan template contains branch operation contract;
- hooks reference the new checkpoint;
- script warnings match policy but do not hard fail by default;
- PR template does not mention GitHub Actions as CI execution.

## Implementation Phases

### Phase 1. Plan And Policy Boundary

Work:

1. Keep this plan in `resources/plan/source-control/`.
2. Do not edit `docs/plan/harness/` for branch policy ownership.
3. Confirm branch governance belongs under `resources/artifacts/loop-architecture/core/`.

Validation:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/source-control
```

### Phase 2. Loop Architecture Branch Governance

Work:

1. Add `branch-operation-governance.md`.
2. Update loop architecture README and registry links.
3. Clarify relationship with source-control governance.

Validation:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts/loop-architecture
```

### Phase 3. Hook And Template Integration

Work:

1. Update loop-start, slice-execution, and validation hooks.
2. Update source-control protocol.
3. Update plan document template with `Branch Operation Contract`.

Validation:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts/loop-architecture
```

### Phase 4. GitHub And PR Evidence

Work:

1. Add PR template if one does not already exist.
2. Ensure template uses Woodpecker status language, not GitHub Actions.
3. Include post-merge smoke/deploy evidence prompt.

Validation:

```sh
git status --short
```

### Phase 5. Report-Only Git Audit

Work:

1. Extend `check_git_operation.py` with branch policy warnings.
2. Keep strict behavior opt-in.
3. Add example command output to implementation notes if useful.

Validation:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_git_operation.py --base origin/main --format markdown
python3 resources/artifacts/loop-architecture/scripts/check_git_operation.py --base origin/main --format json
```

### Phase 6. Delivery

Work:

1. Review diff and exclude unrelated local files.
2. Commit by reviewable meaning.
3. Push branch.
4. Open or update PR against `main`.
5. Record Woodpecker status and validation evidence.

Validation:

```sh
git diff --stat
git status --short --branch
```

## Stop Conditions

Stop before implementation when:

- the current checkout has unrelated dirty changes and no isolated worktree is
  selected;
- a planned document would duplicate or conflict with existing loop governance;
- required Woodpecker check names cannot be identified;
- GitHub repository policy cannot be inspected and the plan would claim
  enforcement that is not available;
- script changes would turn report-only warnings into hard gates without
  lifecycle hardening approval.

## Completion Criteria

This plan is complete when:

- branch operation governance exists under loop architecture;
- plan template includes `Branch Operation Contract`;
- source-control protocol references branch naming and update rules;
- loop hooks require branch contract evidence at the right checkpoints;
- PR evidence template exists or the no-template decision is documented;
- Git operation checker reports branch policy signals without destructive
  changes;
- validation evidence is recorded in the delivery PR.
