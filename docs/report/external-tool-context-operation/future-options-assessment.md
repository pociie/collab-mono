# 외부 도구 컨텍스트 선택 가능한 후속 계획 평가

## 결론

현재 권고는 L1 candidate를 독립 검토·통합한 뒤 즉시 추가 source/runtime 구현을
시작하지 않는 것이다. 실제 사용에서 반복되는 구성 비용, capability drift,
unsafe effect, unknown outcome 또는 restart loss가 관측되면 그 실패를 포함하는
가장 작은 선택지를 별도 active plan으로 선택한다.

이 평가는 일곱 선택지를 구체화하지만 어느 것도 활성화하지 않는다.

## 현재 확보된 기반

- tool profile과 official/installed/project evidence routing;
- official-information gap taxonomy와 bounded disposition;
- portable `external-tool-context/v1`, checker와 adversarial fixtures;
- project reference와 workflow/governance discovery route;
- read-only owner-axis pilot `ready_with_limitations`;
- L0~L7 reusable adoption model과 project decision reference.

현재 기반은 context 품질을 높이고 잘못된 portable record를 거부한다. exact
runtime target을 장기 저장하거나 실제 effect를 자동 차단/재시도/보장하지 않는다.

## 선택지별 판단

### O1 — capability discovery and shadow composer

가장 현실적인 첫 후속 선택이다. 반복 작업에서 사람이 version/help/status와
profile을 고르는 비용이 커지거나 renamed/missing capability가 누적될 때 선택한다.
초기에는 자동 결과가 작업을 차단하지 않고 human-composed record와의 mismatch를
측정해야 한다. 측정되지 않은 편의성만으로 hard gate로 승격하지 않는다.

필요한 선행 판단은 inventory adapter owner, deterministic composition owner,
sanitized telemetry, profile refresh와 mismatch review threshold다.

### O2 — runtime-private execution envelope

cross-process resume나 자동 JIT target binding이 필요할 때 선택한다. 이 선택지는
credential, exact local path, mutable handle, provider revision, idempotency material,
raw receipt 같은 값을 다루므로 기능 구현보다 data classification, retention,
access, deletion과 incident owner가 먼저다.

Portable context에 필드를 추가하는 방식으로 대체하면 안 된다. 그렇게 하면
knowledge/reference/PR에 private state가 확산되고 stale/replay 위험이 생긴다.

### O3 — pre-effect admission hard gate

특정 unsafe start/mutation을 실제로 막아야 하고, O1 shadow evidence가 안정적이며,
필요한 private facts를 O2가 제공할 때만 선택한다. Enforcement point, fail-open/
fail-closed, bypass, feature flag와 rollback을 소유할 runtime module이 필요하다.

Fresh compare 후 effect 사이에 race가 남는다면 advisory gate일 뿐 atomic gate가
아니다. 그 차이를 테스트와 사용자 표현에서 유지한다.

### O4 — external effect receipts and reconciliation

GitHub PR/issue mutation, push/publication, Orca state mutation처럼 timeout 이후
성공 여부가 불명확하거나 one-axis completion이 생길 수 있는 effect를 하나씩
선택한다. Canonical item identity, request fingerprint, pre/post provider read,
duplicate와 unknown state를 provider별 adapter에서 normalize한다.

모든 도구에 하나의 추상 receipt를 먼저 만드는 것은 권장하지 않는다. 실제
mutation family 하나의 semantics와 failure fixtures가 먼저다.

### O5 — durable completion outbox

프로세스 재시작으로 owner-approved effect가 소실되어서는 안 될 때만 선택한다.
O4의 receipt/reconciliation 없이 outbox를 먼저 만들면 timeout 후 blind retry와
duplicate external effect를 자동화할 수 있다. Durable store, lease, poison item,
idempotency/duplicate strategy, acknowledgement와 drain/rollback 운영이 필요하다.

### O6 — project-owned atomic worker-start wrapper

target/worktree HEAD와 instruction/context가 worker start까지 동일하게 결합돼야
한다는 정확한 correctness property가 있을 때 검토한다. 먼저 public surface에
lease/CAS/fencing primitive가 있는지 read-only feasibility를 수행한다. 없다면
`show -> compare -> start` 순서를 wrapper로 감싸고 atomic이라고 부를 수 없다.

가능한 경우에도 domain/application/adapters/composition 경계를 따르고 canonical
lease store, fencing, expiry, crash recovery와 duplicate start를 소유해야 한다.

### O7 — external product implementation

제품 behavior 자체를 바꾸는 것이 목적이거나 O6가 public surface로는 불가능할 때
선택한다. 이때만 product repository/exact commit, owning API/service, build/test,
canonical store, telemetry, activation/rollback과 product PR/release target이 실제
entry gate가 된다.

이 정보 없이 collab-mono에 type/report-only adapter를 더 만드는 것은 product
채택을 해결하지 않고 계약 계층만 늘리므로 금지한다.

## 의존성과 선택 흐름

```text
accepted L1
   │
   ├─ repeated composition/drift ──> O1 shadow composer
   │                                  │
   │                                  └─ stable enforcement evidence
   │                                      + private facts(O2) ──> O3 hard gate
   │
   ├─ one mutation has uncertain outcome ──> O4 receipts/reconciliation
   │                                           │
   │                                           └─ restart loss unacceptable
   │                                               ──> O5 durable outbox
   │
   └─ compare-and-start must be atomic ──> O6 public/project feasibility
                                             │
                                             └─ impossible or product outcome
                                                 ──> O7 product implementation
```

이 흐름은 mandatory pipeline이 아니다. Effect class마다 서로 다른 level에 머물 수
있다.

## 다음 판단에 필요한 관측

| 관측                                            | 수집 위치                       | 선택에 미치는 영향             | privacy/authority 경계          |
| ----------------------------------------------- | ------------------------------- | ------------------------------ | ------------------------------- |
| manual context composition 횟수와 수정률        | sanitized task feedback         | O1 비용 정당화                 | prompt/raw output 저장 금지     |
| capability/profile mismatch 유형                | shadow checker metric           | O1 정확도와 promotion          | knowledge 자동 수정 금지        |
| exact target/auth facts의 process-boundary 필요 | runtime design review           | O2 필요성                      | storage 승인 전 영속화 금지     |
| unsafe start/mutation false allow/block         | shadow admission                | O3 promotion                   | effect authority와 별도         |
| timeout/duplicate/unknown outcome 빈도          | provider-specific receipt       | O4/O5 정당화                   | raw receipt는 private           |
| restart 중 소실 가능한 required intent          | reliability analysis            | O5 필요성                      | owner-approved intent만         |
| public lease/CAS/fencing support                | official docs + versioned probe | O6 feasibility 또는 O7 routing | sequence를 atomic으로 표현 금지 |

두 번 같은 gap/failure fingerprint가 반복되면 동일 probe/task를 만들지 않고 해당
option owner의 decision gate로 보낸다.

## 산출물 위치와 사용법

- 재사용 개념과 수준:
  [external-tool consumer adoption levels](../../../artifacts/knowledge/operations/external-tool-consumer-adoption-levels.md)
- 프로젝트 선택 기준:
  [external-tool context adoption options](../../reference/operations/external-tool-context-adoption-options.md)
- 조건부 계획 catalog:
  [external-tool context future adoption](../../plan/agent-operation/external-tool-context-future-adoption/00-roadmap.md)
- 현재 선택된 L1 계획:
  [external-tool context operation](../../plan/agent-operation/external-tool-context-operation/00-roadmap.md)

다음 작업자는 먼저 project decision reference에서 trigger와 current unknown을
확인하고, reusable level page에서 일반 제약을 가져온다. 실제 option을 선택할
때에만 해당 plan을 exact owner/target/acceptance로 갱신하거나 별도 active plan으로
복제하고 mutable transition record를 만든다.

## 남은 Unknown과 중지 조건

- 실제 반복량과 incident evidence가 없다.
- private store/runtime admission/effect reconciliation owner가 없다.
- provider별 idempotency와 durable acknowledgement가 확정되지 않았다.
- Orca atomic start를 위한 public primitive가 입증되지 않았다.
- product repository/commit/API/deployment/delivery boundary가 지정되지 않았다.

따라서 지금 O2~O7 source 구현을 시작하는 것은 계획의 진입 조건을 위반한다.
O1도 L1 PR acceptance와 실제 mismatch/repetition 관측 전에는 선택하지 않는다.
