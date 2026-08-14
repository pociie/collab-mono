# Source Control Plans

## Purpose

이 디렉터리는 repository source-control 운영 계획을 다룬다.

범위는 다음과 같다.

- branch naming, branch lifecycle, worktree usage;
- pull request readiness, merge policy, post-merge cleanup;
- GitHub repository rules and status-check expectations;
- Woodpecker CI status integration and deployment verification flow;
- loop-architecture 기반 bounded slice, validation, delivery evidence.

`docs/plan/harness/`는 harness 기능과 CI/CD 구현 계획을 소유한다.
이 디렉터리는 harness 구현 세부가 아니라 작업자가 다음 작업을 어떤 Git
workflow와 PR 규칙으로 수행해야 하는지를 계획한다.

## Documents

- [GitHub Collaboration And Integration Flow Roadmap](./github-collaboration-and-integration-flow/github-collaboration-and-integration-flow-roadmap.md)
  is the selected operating-model plan.
- [GitHub Free Branch-policy Enforcement Plan](./github-free-branch-policy-enforcement-plan.md)
  is the selected single-phase implementation plan for the Free-plan
  policy-as-code and CI enforcement slice.
- [Branch Operation Governance Plan](./branch-operation-governance-plan.md) is
  retained as the earlier GitHub Flow planning baseline.
