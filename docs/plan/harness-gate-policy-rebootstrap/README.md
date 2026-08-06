# Harness Gate Policy Rebootstrap

## Purpose

이 디렉터리는 harness engineering의 기존 게이트를 단순히 제거하는 작업이
아니라, 게이트 운영 모델을 재구성하고 제품 기능을 실사용 수준까지 확장한 뒤
새 정책을 단계적으로 재도입하는 cross-module 프로그램을 관리한다.

핵심 작업 범위는 다음과 같다.

1. P1-P4의 현재 증거 상태를 그대로 보존한다.
2. 증거 준비 상태와 실제 차단 여부를 별도의 축으로 분리한다.
3. 명시적이고 범위가 제한된 `development_open` 프로파일에서 개발 승격
   게이트와 선택된 런타임 차단을 연다.
4. 개방 중에도 기존 정책 판단을 `wouldBlock` evidence로 계속 수집한다.
5. `conversation`, `agent-runtime`, `chat-gateway`의 소유권을 유지하며
   사용자가 development campaign에서 선택한 P1-P4 기능만 실제 실행, 실패
   복구, 비용 제한, CLI/socket parity 수준까지 확장한다.
6. 실제 사용 evidence를 replay하여 새 정책을 설계한다.
7. 정책을 `shadow -> warn -> require_approval -> canary block -> enforced`
   순서로 재도입한다.
8. 안정성, migration, rollback, owner acceptance가 증명된 규칙만 hard
   gate로 승격한다.

## What This Plan Is For

현재 harness 운영 정책은 기능 후보가 충분한 증거를 갖추기 전에는 product
code를 열지 않도록 설계되어 있다. 이 원칙은 안전하지만, 기능을 폭넓게
구현하고 실제 사용을 통해 정책 기준을 다시 찾으려는 단계에서는 다음 문제를
만든다.

- `evidence_gated` 같은 상태가 증거 부족과 실행 차단을 동시에 의미한다.
- 개발을 열기 위해 상태를 `ready_for_intake`로 바꾸면 기존 사실을 잃는다.
- 정책 코드를 제거하면 이후 어떤 규칙을 재도입해야 하는지 판단할 evidence가
  사라진다.
- support-only harness script와 실제 runtime policy owner의 경계가 흐려질 수
  있다.
- 여러 모듈을 순차적으로만 검토하면 개발 속도가 느려지고 한 관점의 판단에
  의존하기 쉽다.

따라서 이 계획은 다음 두 축을 분리한다.

```text
evidence state
  evidence_gated | patch_evidence_required | lifecycle_hardening_required | ...

enforcement mode
  development_open | shadow | warn | enforced
```

예를 들어 P4가 계속 `lifecycle_hardening_required`라는 사실을 유지하면서도,
격리된 개발 환경에서는 effective development decision을 열 수 있다. 이때
원래 정책이 차단했을 결과는 `wouldBlock=true`와 rule/owner/reason evidence로
남긴다.

빠른 개발은 작업마다 사용자 승인을 반복하는 방식이 아니라, 한 번 승인된
development campaign envelope 안에서 coordinator와 worker가 bounded slice를
자율 실행하는 방식으로 지원한다. Module, capability, path, budget을 넓히거나
public/external contract를 변경할 때만 사용자 선택 gate를 다시 통과한다.

## Program Boundary

이 계획은 다음 영역을 함께 조정한다.

| Area                 | Responsibility                                                                                      |
| -------------------- | --------------------------------------------------------------------------------------------------- |
| Harness support lane | P1-P4 evidence state, intake/report validation, effective development decision simulation           |
| `conversation`       | Route meaning, action authority, approval expectation, route governance                             |
| `agent-runtime`      | Tool, sandbox, hook, artifact, grant, A2A lifecycle and driver policy                               |
| `chat-gateway`       | Process profile composition, ingress, approval/interruption mediation, internal evidence projection |
| E2E                  | Real-use scenario, parity, replay, failure and recovery evidence                                    |
| Governance           | Stable structure checks and lifecycle-hardened policy promotion                                     |

이 계획은 public socket contract, persisted lifecycle model, production
permission, external tool grant를 묵시적으로 열지 않는다. 해당 변화가 필요하면
별도의 public contract 또는 lifecycle hardening decision gate를 거친다.

프로그램의 실행 범위는 세 track으로 나눈다.

| Track                    | Default state           | Meaning                                                                                              |
| ------------------------ | ----------------------- | ---------------------------------------------------------------------------------------------------- |
| A. Gate Rebootstrap Core | authorized              | Evidence/enforcement 분리, owner posture, scoped open profile, Chat Gateway developer-ready baseline |
| B. P1-P4 Feature Backlog | `not_selected`          | 사용자가 campaign capability 또는 named slice를 선택한 경우에만 제품 구현                            |
| C. Policy Reintroduction | deferred until evidence | 선택된 기능의 real-use evidence가 생긴 뒤 activation packet으로 실행                                 |

Reviewer finding, fan-in 결과, 열린 gate만으로 Track B 기능을 선택할 수 없다.

## Agent Workflow

이 프로그램은 `loop-architecture`의 evidence-first, report-only-first,
materialized-output 원칙을 사용한다.

- Wave 0: shared evidence packet과 gate inventory
- Wave 1A: 최대 3개의 독립 owner reviewer가 finding packet 작성
- Wave 1B: 최대 3개의 boundary/compatibility/governance reviewer가 후속 packet 작성
- Wave 2: coordinator fan-in과 decision gate
- Wave 3: bounded implementation과 독립 validator
- Wave 4: package/E2E/fitness validation
- Wave 5: policy replay와 staged rollout

Subagent 또는 worker의 terminal summary만으로 완료를 주장하지 않는다. 각
role은 execution provenance를 포함한 finding packet을 만들고, coordinator는
fan-in execution matrix에서 결과를 `completed`, `coordinator_executed`,
`declared_not_executed`, `blocked`, `deferred` 중 하나로 분류한다.

기본 coordination mode는 `orca_orchestration`이며, 독립적인 bounded
read-only 검토만 필요할 때 `codex_subagent`를 사용할 수 있다. 한 파일 또는 한
결정만 바꾸는 작은 slice는 `local_coordinator_only`로 기록한다.

## Documents

- [Harness Gate Policy Rebootstrap Implementation Plan](./harness-gate-policy-rebootstrap-implementation-plan.md)
  - 전체 목표와 범위
  - gate profile과 module ownership
  - agent architecture와 task DAG
  - P1-P4 구현 roadmap
  - real-use readiness
  - policy replay와 단계적 재차단
  - validation, rollback, source-control, completion criteria

추가 문서는 실제 실행이 시작된 뒤 역할별로만 만든다.

- current-state: 현재 active phase, gate mode, selected slice
- evidence inventory: run별 transient evidence
- feature slice: 하나의 bounded TypeScript 또는 support change
- policy proposal: replay 이후 선택된 새 policy
- rollout record: shadow/warn/approval/block 결과

현재 실행 상태나 한 번의 worker 결과는 이 README에 넣지 않는다.

## Promotion Model

이 프로그램은 runtime profile과 governance rule strength를 구분한다.

```text
runtime: development_open -> shadow -> warn -> approval -> block
governance: Proposed -> Report-only -> Warning -> Strict -> Hard gate -> Retired
```

새 check가 만들어졌다는 이유만으로 strict 또는 hard gate가 되지 않는다.
Current violations, false positives, migration, rollback/waiver, owner acceptance가
증명되어야 한다.

또한 clean checkout에서 transient evidence가 재현되는지와 링크가 active
operational scope인지 historical/reference scope인지 먼저 분류한다. 이 선행
분류가 끝나기 전에는 evidence 부재나 historical link drift를 새 hard gate로
사용하지 않는다.

## Entry Point

작업을 시작할 때는 다음 순서를 사용한다.

1. [Implementation Plan](./harness-gate-policy-rebootstrap-implementation-plan.md)의
   Phase 0과 Global Stop Conditions를 읽는다.
2. `docs/plan/harness`의 current-state와 P1-P4 evidence state를 확인한다.
3. shared evidence packet을 만든다.
4. review-only owner lanes를 dispatch한다.
5. fan-in에서 G0 inventory gate를 통과한다.
6. G0B에서 Chat Gateway build/health/CLI/socket developer-ready baseline을
   확인한다.
7. 통과한 경우에만 Phase 1 support gate decoupling을 시작한다.

## Validation

```sh
npx prettier --check \
  docs/plan/harness-gate-policy-rebootstrap/README.md \
  docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md \
  docs/plan/harness/README.md
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py \
  docs/plan/harness --strict
node governance/harness/harness-engineering-fitness.mjs
```
