# 엔지니어링 작업 운영 통합 문제 보고서

## 문서 상태

- record kind: `engineering-work-operation-problem/v1`
- status: `candidate-requirements-baseline`
- observed at: `2026-08-21` (`snapshot`)
- purpose: Loop Architecture 규약이 실제 엔지니어링 환경, 재사용 artifact,
  agent architecture, 외부 도구, 실행·검증·통합·정산 및 관측과 연결되는 운영
  요구를 고정한다.
- semantic owner: `loop-architecture-and-engineering-operation-owners`
- state class: `human-reviewed-problem-baseline`
- canonical root: `docs/report/engineering-work-operation/**`
- lifecycle: `candidate -> accepted-baseline -> superseded-or-retained`
- authority effect: `none`
- privacy/retention: prompt body, transcript, credential, private reasoning,
  runtime handle을 저장하지 않는 tracked narrative
- index disposition: `docs/report/README.md`에 등재
- related plan:
  [Loop Architecture Artifact-Governance Refactor Roadmap](../../plan/agent-operation/loop-architecture-artifact-governance-refactor/00-roadmap.md)
- selected phase: `none`

이 문서는 runtime, provider, phase 또는 effect 상태를 변경하지 않는다. 현재
규약을 비교해 후속 리팩터링이 문서 배치에만 머물지 않도록 작업 운영의 문제와
수용 기준을 제공한다.

## 문제 요약

현재 저장소에는 six-mode routing, workflow pattern, agent responsibility,
execution provenance, phase acceptance, worktree, source control, tool integration,
delivery, settlement, observability를 각각 다루는 계약이 있다. 그러나 실제 작업이
어떤 engineering environment 구성 요소와 계약 revision을 거쳐 실행되었는지,
선택한 agent architecture와 재사용 artifact가 실제로 활성화되었는지, 외부 도구가
어떤 capability와 authority 경계를 통해 effect를 만들었는지 하나의 운영 준수
모델로 검증하기 어렵다.

문서 발견, prompt/context 전달, 구조 checker 통과, runtime 관측, effect 차단,
output acceptance는 서로 다른 준수 수준이다. 이를 구분하지 않으면 문서에 규칙이
존재한다는 이유만으로 실제 runtime이 따랐다고 오인하거나, 반대로 provider가
지원하지 않는 규약을 실행 실패가 아닌 성공으로 보고할 수 있다.

## 조사한 owner surface

- [Agent Workflow](../../operations/agent-workflow.md)
- [Engineering Operating Model](../../architecture/engineering-operating-model.md)
- [module boundary map](../../../config/project-structure/module-boundary-map.mjs)
- [Loop Governance Management](../../../artifacts/agent-loop/management/loop-governance-management/governance.md)
- [Governance-Managed Loop Inspection Workflow](../../../artifacts/workflows/loop-assurance/governance-managed-loop-inspection/README.md)
- [Pre-Route Workflow Resolution](../../../artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
- [AI Execution Mode Operation Governance](../../../artifacts/agent-loop/meta/mode-aware-prompt-assistance/ai-execution-mode-operation-governance.md)
- [Workflow/Loop/Agent Responsibility Governance](../../../artifacts/loop-architecture/spec/workflow-loop-agent-responsibility-governance.md)
- [Tool Capability Resolution Governance](../../../artifacts/agent-loop/execution-preparation/tool-capability-resolution/governance.md)
- [Worktree Lifecycle Governance](../../../artifacts/agent-loop/work/shared-worktree-coordination/worktree-lifecycle-governance.md)
- [Phase Acceptance Gate Governance](../../../artifacts/gates/phase-acceptance/phase-acceptance-gate-governance.md)
- [Slice Delivery And Observability Governance](../../../artifacts/agent-loop/work/session-slice-delivery/slice-delivery-observability-governance.md)
- [Operational Observability Governance](../../../artifacts/agent-loop/observation/execution-supervision/operational-observability/operational-observability-governance.md)
- [Engineering Optimization Governance](../../../artifacts/agent-loop/improvement/engineering-optimization/engineering-optimization-governance.md)
- [AI Execution Envelope](../../../artifacts/loop-architecture/package/ai-execution-envelope-contract.md)
- [Work Execution Binding](../../../artifacts/loop-architecture/package/work-execution-binding-contract/README.md)
- [Instruction Execution Admission](../../../artifacts/loop-architecture/package/instruction-execution-admission-contract/README.md)
- [Tool Adapter Contract](../../../artifacts/loop-architecture/package/tool-adapter-contract/README.md)

Tracked contracts and source structure can establish declared boundaries. This
baseline does not prove that a live runtime, adapter or provider currently
consumes or enforces every inspected revision.

## 문제 목록

| ID          | 관측된 문제                                                                                                                                                                       | 영향                                                                                                                                                       | disposition |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `P-EWO-001` | 문서, runtime module, adapter, registry, hook, fitness, memory/artifact store의 통합 책임 지도가 없다.                                                                            | 한 구성 요소가 의미·상태·권한을 모두 소유하는 것으로 오인할 수 있다.                                                                                       | `planned`   |
| `P-EWO-002` | intake부터 settlement·improvement까지의 운영 부분 순서가 여러 owner 문서에 분산돼 있다.                                                                                           | 선행 gate를 건너뛰거나 병렬 가능한 작업을 불필요하게 직렬화할 수 있다.                                                                                     | `planned`   |
| `P-EWO-003` | declared, delivered, checked, observed, enforced, accepted 준수 수준이 공통적으로 표현되지 않는다.                                                                                | 문서 또는 checker 존재를 runtime enforcement와 동일시할 수 있다.                                                                                           | `planned`   |
| `P-EWO-004` | mode, pattern, role, execution surface와 lifecycle activation을 함께 검증하는 matrix가 없다.                                                                                      | 선택된 architecture를 실제 실행된 architecture로 잘못 보고할 수 있다.                                                                                      | `planned`   |
| `P-EWO-005` | 기존 Loop·Agent·Skill·Knowledge 재사용과 dynamic gap fallback이 end-to-end로 관측되지 않는다.                                                                                     | task-local 구성을 reusable artifact로 잘못 승격하거나 같은 기능을 중복 생성할 수 있다.                                                                     | `planned`   |
| `P-EWO-006` | external-tool context, adapter qualification, operation binding, effect receipt가 계획에 명시적이지 않다.                                                                         | provider command·terminal·Run/Task 상태가 capability 또는 authority로 오인될 수 있다.                                                                      | `planned`   |
| `P-EWO-007` | worktree, Git, contribution, assignment, session, provider effect 상태의 join 책임이 불완전하다.                                                                                  | clean/commit/completed 같은 한 상태로 delivery·integration·settlement를 추정할 수 있다.                                                                    | `planned`   |
| `P-EWO-008` | rule/context가 LLM에 전달된 사실과 실제 materialization·적용·재평가가 분리되어 관측되지 않는다.                                                                                   | stale, 누락, 충돌 또는 무시된 지침을 탐지하기 어렵다.                                                                                                      | `planned`   |
| `P-EWO-009` | request부터 accepted outcome까지 필수 관측 join과 typed unavailable 기준이 충분히 계획되지 않았다.                                                                                | 활동량을 품질·효율·원인으로 잘못 해석할 수 있다.                                                                                                           | `planned`   |
| `P-EWO-010` | 정적 package migration과 실제 runtime/tool parity 사이의 독립 qualification 단계가 없다.                                                                                          | Phase 60이 과도하게 커지고 adapter 실패와 runtime policy 차이를 분리하기 어렵다.                                                                           | `planned`   |
| `P-EWO-011` | 기술 디렉터리·artifact 역할과 semantic domain이 분리되지 않고, 단일 primary-domain 문서 투영으로는 규칙·secondary domain·cross-domain 계약의 무손실 점진적 공개를 증명할 수 없다. | 디렉터리별 리팩터링이 하나의 도메인 결정을 분할하고, 등록·탐색 가능성을 의미·관계·runtime 완전성으로 오인해 누락이나 충돌을 숨길 수 있다.                  | `planned`   |
| `P-EWO-012` | 문서 context, schema property, graph invalidation, checker 실행, 평가 조합, worktree/terminal 정산의 비용을 같은 candidate revision에서 측정·비교하는 공통 최적화 계약이 없다.    | 파일 수나 실행 시간 하나만 줄이면서 의미·권한·privacy·복구 가능성을 훼손하거나, 비용을 다른 phase·consumer·운영자에게 이동시킨 뒤 개선으로 보고할 수 있다. | `planned`   |

## 기대 운영 수명주기

```text
request and current facts
  -> bounded active slice
  -> effective six-mode decision
  -> workflow and agent architecture
  -> selected semantic domains and cross-domain contract closure
  -> reusable artifact resolution or bounded dynamic gap
  -> responsibility, capability, effect and phase readiness
  -> worktree and external-tool preflight
  -> instruction execution admission
  -> execution and output materialization
  -> validation
  -> acceptance
  -> delivery and integration
  -> session, resource and worktree settlement
  -> observation, causal assessment and improvement
```

이 흐름은 partial order다. 독립 read-only 조사와 phase 내부의 non-overlapping lane은
병렬일 수 있다. effective mode 이전의 architecture는 hypothesis일 뿐이며,
protected effect는 current authority와 admission 뒤에만 올 수 있다. validation,
acceptance, integration, settlement는 서로 대체할 수 없다.

## 범위와 비범위

### 범위

- engineering environment 구성 요소와 semantic/runtime/effect 책임 지도;
- six-mode와 agent/workflow architecture의 호환·활성·완료·수렴 표현;
- reusable Loop·Agent·Skill·Knowledge·tool profile 선택과 dynamic fallback;
- worktree, Git, external tool, runtime adapter의 운영 결합;
- rule/context 전달·적용·재평가와 bypass 탐지;
- request-to-settlement observability와 typed unavailable;
- product bounded context, Loop Architecture semantic domain, artifact role,
  document role, runtime layer와 provider adapter의 독립 분류;
- rule별 primary/secondary domain, provided/consumed contract, translation
  owner와 progressive-disclosure route closure;
- 문서 context, schema/property, dependency graph, checker, 평가 matrix,
  telemetry, worktree/terminal lifecycle의 측정 가능한 baseline·delta·guardrail;
- report-only에서 runtime-effective로의 별도 promotion 경계.

### 비범위

- 이 문서만으로 runtime route, provider adapter 또는 hard gate 활성화;
- 현재 phase 선택, worker dispatch, Git effect, PR, merge 또는 deployment;
- provider-specific 명령과 credential의 tracked 저장;
- 새로운 reusable package의 선행 승인;
- prompt body, transcript 또는 private reasoning 보존.

## 수용 기준

| 문제        | 수용 증거                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `P-EWO-001` | 구성 요소마다 owner, state class, input/output, authority, runtime consumer와 observability 책임을 가진 matrix가 있다.                                                                                                                                                                                                                                                                                                                    |
| `P-EWO-002` | owner rule ID에 연결된 acyclic partial-order graph가 hard, optional, parallel-safe, recovery edge를 구분한다.                                                                                                                                                                                                                                                                                                                             |
| `P-EWO-003` | 모든 material rule이 준수 수준과 미지원·bypass disposition을 보고하며 수준 간 자동 승격이 거부된다.                                                                                                                                                                                                                                                                                                                                       |
| `P-EWO-004` | six modes, coordinator modes, patterns, execution surfaces와 pattern lifecycle을 검증하는 fixtures가 있다.                                                                                                                                                                                                                                                                                                                                |
| `P-EWO-005` | 기존 artifact 검토, 선택/제외, gap, dynamic fallback, run materialization과 promotion 경계가 digest-bound evidence로 연결된다.                                                                                                                                                                                                                                                                                                            |
| `P-EWO-006` | tool context→qualification→operation binding→local envelope→effect/readback receipt가 provider별로 검증된다.                                                                                                                                                                                                                                                                                                                              |
| `P-EWO-007` | worktree/Git/contribution/assignment/session/effect 상태가 별도 축과 exact joins로 관측되고 한 축으로 완료를 추정하지 않는다.                                                                                                                                                                                                                                                                                                             |
| `P-EWO-008` | context selection·delivery·materialization·application·reassessment receipt가 있고 stale/omitted/conflicting rule이 typed finding이 된다.                                                                                                                                                                                                                                                                                                 |
| `P-EWO-009` | objective부터 settlement까지 required/observed/missing join coverage가 있고 필수 edge 부재 시 결과가 `unavailable`이다.                                                                                                                                                                                                                                                                                                                   |
| `P-EWO-010` | package migration과 live runtime parity 사이에 exact adapter와 operation binding을 검증하는 독립 phase가 있다.                                                                                                                                                                                                                                                                                                                            |
| `P-EWO-011` | Phase 05가 domain model/context map을 독립 승인하고, 모든 material rule과 secondary-domain 관계·provided/consumed contract·translation owner가 owner까지 도달하는 bounded route를 가진다. 파일·규칙·관계·route·runtime coverage는 별도로 검증된다.                                                                                                                                                                                        |
| `P-EWO-012` | 같은 objective/candidate revision과 cold/warm 조건에서 baseline과 candidate를 비교하고, context file/byte/token-estimate/hop, schema property/payload, parse/hash/process, wall/CPU/RSS, invalidation fan-out, test-case 수, telemetry cardinality, worktree/terminal settlement 비용을 보고한다. correctness·authority·privacy·recoverability 위반은 비보상적 실패이며, 누락된 측정은 `unavailable`, 임계값은 owner decision으로 남는다. |

`resolved`는 선택된 phase의 구현, 검증, 독립 acceptance 및 필요한 runtime/effect
owner adoption이 끝난 경우에만 사용한다.
