# GitHub Free Branch-policy Enforcement Plan

## Plan Identity

- Status: selected for this bounded slice
- Phase count: one executable phase
- Owner module: `config/cicd/woodpecker`
- Delivery base: `pociie/collab-mono` `integration@e1d714b698dd7ff7e0587d3a62a38170806be469`
- Work branch: `agent/github-free-branch-policy`
- Pull-request target: `integration`
- Target class: `Integration`
- Date selected: `2026-08-14`

## Objective

GitHub Free private repository에서 제공자 branch protection/ruleset을 사용할
수 없다는 제약을 유지하면서, 현재 lightweight integration flow를
policy-as-code와 Woodpecker status로 검증한다. 일반 작업은 `integration`,
promotion과 hotfix만 `main`을 대상으로 하며, `main` 배포는 허용된 merge
provenance가 확인되기 전에는 진행되지 않아야 한다.

## Current Evidence And Decision

- 원격 `main`과 `integration`은 작업 시작 시 같은
  `e1d714b698dd7ff7e0587d3a62a38170806be469`를 가리켰다.
- 저장소는 private GitHub Free이며 branch protection 및 ruleset API 조회는
  plan 제한 403을 반환했다.
- 기존 category workflow는 PR head checkout을 사용해 target branch와 합쳐진
  실제 merge candidate를 검증하지 않았다.
- required-check manifest에는 실제 PR category workflow 두 개가 누락되어
  있었다.

따라서 유료 플랜 전환이나 GitHub Actions 도입 대신 기존 self-hosted
Woodpecker를 사용한다. 이 방식은 직접 push를 서버에서 선제 차단하지는
못한다. 대신 잘못된 protected-branch push를 실패 status로 남기고,
`main-local-smoke`가 required PR status를 기다리는 기존 gate를 이용해
배포를 차단한다.

## Scope

- `agent|docs|infra|fix/* -> integration`, `integration|hotfix/* -> main`
  PR source/target 검사
- `integration`과 `main` push의 exact merged-PR provenance 검사
- 모든 category PR workflow의 target-merged candidate checkout
- branch-policy 및 governance-policy를 포함한 required-check manifest 정합성
- 운영 문서, PR evidence template, reusable source-control example 정합성
- 결정적 단위 검사와 기존 Woodpecker/governance 검증

## Non-scope

- GitHub plan 변경, 저장소 공개 전환, branch protection/ruleset 생성
- PR 자동 merge 또는 provider merge 실행
- 별도 `develop`, `release`, `staging`, `production` branch 도입
- GitHub Actions 또는 새로운 CI 공급자 도입
- 조직 2FA, 팀 구성, 기존 원격 branch 일괄 정리
- `main-local-smoke` 배포 구현 변경

## Compatibility Contract

- public package 이름과 module boundary는 변경하지 않는다.
- GitHub 기본 branch는 `main`으로 유지한다.
- Woodpecker의 기존 category step 이름은 유지한다.
- remote-cache workflow는 provider-dependent advisory check로 유지한다.
- merge commit과 squash merge는 exact `merge_commit_sha`를 제공하므로
  지원한다. rebase merge는 이 provenance 계약과 맞지 않아 선택하지 않는다.
- GitHub 유료 기능이 나중에 활성화되면 같은 required-check manifest를
  provider rules에 연결하며, policy-as-code 검사는 defense in depth로 남긴다.

## Executable Phase 1 — Enforce And Document The Free-plan Flow

### Inputs

- repository `AGENTS.md`
- `docs/reference/operations/github-organization-and-integration-flow.md`
- `artifacts/loop-architecture/core/branch-operation-governance.md`
- `artifacts/loop-architecture/package/prompt-engineering-contract/`
- current Woodpecker workflows and required-check manifest
- live GitHub repository/branch/PR observations

### Changes

1. Add a pure branch-flow policy module with deterministic tests.
2. Add a Woodpecker workflow for PR and protected-branch push policy checks.
3. Configure every PR category workflow to validate the target-merged candidate.
4. Reconcile the required status manifest and its validators.
5. Record the Free-plan enforcement boundary and operator evidence in durable docs.
6. Parameterize reusable source-control base examples so repository policy owns
   the selected base.

### Acceptance Evidence

- focused Node tests pass;
- Woodpecker workflow and required-check validators pass in strict mode;
- documentation formatting/link checks pass when available;
- `npm run typecheck` and `npm run fitness` pass;
- loop-architecture checker and prompt-engineering contract checker pass;
- `git diff --check` passes;
- the exact accepted branch is pushed and a Draft PR targets `integration`;
- GitHub reread proves the PR base/head and reports provider checks without
  interpreting self-review as approval.

### Phase Boundary

This phase is one atomic delivery slice and one reviewable commit. Mutable
execution state, provider handles, credentials, and prompt bodies remain under
ignored `.collab/memory/**`; they are not written into this plan.

## Stop, Rollback, And Recovery

- Stop if the accepted remote `integration` commit changes before delivery;
  merge the new remote base into the unpublished candidate only after rereading
  the delivery contract, then repeat validation.
- Stop if the GitHub token or Woodpecker secret cannot read commit-to-PR
  provenance. Do not weaken the check to success-on-unknown.
- Stop after one unchanged validation fingerprint and replan rather than creating
  equivalent follow-up tasks.
- Before merge, rollback is closing the Draft PR and deleting the short-lived
  branch after worktree settlement.
- After merge, rollback is a new PR reverting this phase. Do not rewrite
  `integration` or `main` history.
- If branch protection later becomes available, activate it in a separately
  authorized provider operation and reread the provider state before and after.

## Residual Risk

GitHub Free private repositories cannot prevent an administrator or credential
with write access from directly pushing. CI observes that event after it occurs;
it cannot erase it or prevent non-CI external deployment systems from reacting.
Repository access must therefore remain narrow, Woodpecker/webhook delivery must
be monitored, and all production effects must depend on the declared successful
status set. This limitation remains visible in every PR until provider-side
protection is available.
