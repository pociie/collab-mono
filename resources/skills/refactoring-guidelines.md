# Refactoring Guidelines — 구조적 확장 대응 리팩토링 지침

이 문서는 Collab 프로젝트의 기존 코드(`apps/web/react`, `features/*`, `apps/services/*`)가
구조적으로 확장될 때 깨지는 패턴을 **탐지**하고, 어떤 목표 구조로 **이행**할지 계획을 수립하기 위한 지침이다.

[concept-modeling.md](./concept-modeling.md)가 "어떻게 설계하는가(정방향)"라면,
이 문서는 그 짝으로 **"기존 코드가 그 설계에서 얼마나 이탈했는지 탐지하고, 어떤 순서로 되돌릴 것인가(역방향)"**를 다룬다.
모든 "목표 구조"는 새 규칙이 아니라 concept-modeling의 기존 원칙을 인용한다.

---

## 1. 핵심 전제 — 같은 레포, 세 가지 성숙도

이 프로젝트의 리팩토링은 "나쁜 코드를 고치는 것"이 아니라 **"이미 한 영역(features)이 도달한 설계를 다른 영역이 따라가게 만드는 것"**이다.

| 영역 | 현재 구조 | concept-modeling 준수도 | 리팩토링에서의 역할 |
|---|---|---|---|
| `features/*` | `domain / application / adapters / composition` 헥사고날 완비, README + 포트 분리 | **기준점 (reference)** | 다른 영역이 도달해야 할 목표 형태 |
| `apps/services/*` | 평면 구조. `*.gateway.ts` / `*.controller.ts`만 존재 (6개 서비스 전부 domain/application 디렉터리 0개) | **미적용** | inbound port → use-case → outbound port 로 분해 대상 |
| `apps/web/react/*` | `application/`(queries·mutations·selectors·workflows) 레이어는 존재하나 page 컴포넌트가 비대 | **부분 적용** | 이미 있는 `application/` 레이어로 파생·조정 로직 이동 |

**원칙 1 — 기준점을 발명하지 않는다.** 목표 구조가 불명확하면 `features/conversation`의 동등한 구조를 본다.

---

## 2. 구조적 확장 안티패턴 카탈로그

각 패턴은 **탐지 신호 → 진단 질문 → 목표 구조 → 마이그레이션** 4단으로 기술한다.
이 4단이 그대로 §4 리팩토링 계획의 입력이 된다.

### 패턴 A — Discriminator switch/if 체인 (개방-폐쇄 위반)

> 현재 코드베이스 전역에 `switch (x.kind | type | status | variant)` 형태가 **22건** 존재한다.

**탐지 신호**
```bash
grep -rnE 'switch ?\((\w+\.)?(kind|type|status|variant)\)' <area> --include='*.ts' --include='*.tsx'
# 또는 같은 discriminator에 대한 if (x.kind === ...) 체인이 2곳 이상에 흩어져 있음
```
- 대표 위치: [chat.gateway.ts:1299](../../apps/services/chat-gateway/chat.gateway.ts#L1299), [:1338](../../apps/services/chat-gateway/chat.gateway.ts#L1338) (`switch (ref.kind)`),
  [OrchestratorChat.client.tsx](../../apps/web/react/src/pages/workspace/components/chat/OrchestratorChat.client.tsx) (`item.kind` / `intent.kind` / `trace.type` 분기)

**진단 질문**
- 새 variant를 추가할 때 **몇 개의 switch 지점**을 동시에 수정해야 하는가? (2곳 이상이면 위험)
- concept-modeling §5(타입 가드), §10 실수 4를 위반하는가 — 도메인 분기가 use-case/컴포넌트에 흩어졌는가?

**목표 구조** (concept-modeling §5 타입 가드 / §4 레지스트리)
- 분기가 **도메인 규칙**이면: discriminated union + 타입 가드 + 도메인 함수로 모음 (§5)
- 분기가 **외부 처리 선택**이면: 레지스트리/전략 맵으로 (`Record<kind, handler>`), 새 variant = 맵에 항목 추가 1곳
- exhaustive check(`default: assertNever(x)`)로 누락을 컴파일 타임에 강제

**마이그레이션**
1. discriminator union 타입을 한 곳(domain)에 정의
2. 흩어진 switch들을 하나의 함수/맵으로 모으고 호출부는 그 함수만 부르게 변경
3. `assertNever`로 누락 검출 → 동작 보존 확인 후 기존 switch 제거

---

### 패턴 B — God Gateway / Controller (서비스의 도메인 경계 부재)

> `apps/services/*` 6개 서비스 **전부** domain/application 디렉터리가 없다.
> [chat.gateway.ts](../../apps/services/chat-gateway/chat.gateway.ts)는 **2869 LOC**, 14개 `@SubscribeMessage` 핸들러 + private 헬퍼 + 도메인 분기가 한 파일에 응집.

**탐지 신호**
- 단일 `*.gateway.ts` / `*.controller.ts`가 **>400 LOC** 이고 핸들러가 5개 이상
- 핸들러 메서드 안에 도메인 규칙(검증·계산·상태 전이)이 인라인으로 들어 있음
- 서비스 디렉터리에 `domain/` 또는 `application/`이 없음

**진단 질문**
- 새 이벤트/엔드포인트 추가 = 이 한 파일에 +1 메서드인가? (god object 신호)
- concept-modeling §2(헥사고날 레이어), §10 실수 2(Repository가 도메인 로직 실행)를 위반하는가?

**목표 구조** (concept-modeling §2 헥사고날, `features/conversation` 동형)
```
apps/services/chat-gateway/
  application/
    ports/inbound/   — receive-instruction.ts 등 (동사형, conduct 메서드)
    ports/outbound/  — repositories.ts, event-publisher.ts
    use-cases/       — 핸들러 1개당 use-case 1개
  adapters/
    chat.gateway.ts  — @SubscribeMessage는 use-case를 호출만 하는 얇은 어댑터로 축소
```
- gateway는 "트랜스포트 어댑터"로만 남는다: 입력 파싱 → use-case 호출 → 출력 직렬화

**마이그레이션** (한 핸들러씩, 동작 보존)
1. 한 핸들러(`handleReceiveInstruction` 등)의 도메인 로직을 use-case 함수로 추출
2. 외부 호출(DB·broadcast)을 outbound port 인터페이스 뒤로
3. gateway 메서드는 use-case 호출만 남도록 축소 → 핸들러 단위 PR로 점진 이행
4. `features/conversation`에 이미 동일 도메인이 있으면 **중복 구현 대신 그 use-case를 재사용**할 수 있는지 먼저 확인

---

### 패턴 C — God Component (fetch + 파생 + 렌더 혼재)

> [OrchestratorChat.client.tsx](../../apps/web/react/src/pages/workspace/components/chat/OrchestratorChat.client.tsx) **1393 LOC**, 30+ useState/useEffect/useMemo.
> [mission-editor-modal.tsx](../../apps/web/react/src/pages/dashboard/components/workspace/mission-editor-modal.tsx) **1357 LOC** 등.
> web에는 이미 `application/selectors`·`application/workflows` 레이어가 있는데도 파생 로직이 컴포넌트 안에 있음.

**탐지 신호**
- 컴포넌트 파일 **>400 LOC**, `useState` 10개 이상 또는 `useMemo`/`useEffect`로 view-model을 컴포넌트 안에서 파생
- 데이터 fetch + view-model 계산 + 렌더가 한 파일에 공존

**진단 질문**
- 이 파생 로직이 다른 컴포넌트에서도 필요해지면 복붙해야 하는가?
- 이미 존재하는 `apps/web/react/src/application/`(selectors/workflows) 레이어로 옮길 수 있는가?

**목표 구조**
- **파생/조정 로직** → `application/selectors`, `application/workflows`로 추출 (순수 함수, 테스트 가능)
- **데이터 fetch** → `application/queries|mutations` (이미 존재하는 react-query 레이어)
- **컴포넌트** → props/hook 결과를 렌더만. 분기(패턴 A)는 작은 하위 컴포넌트 맵으로
- 비대한 modal/panel은 영역별 하위 컴포넌트로 분할

**마이그레이션**
1. 순수 파생 로직(`useMemo` 본문)을 `application/selectors`의 함수로 추출 + 단위 테스트
2. fetch를 `application/queries|mutations`로 이동
3. 컴포넌트는 hook 호출 + 렌더만 남도록 축소

---

### 패턴 D — 레이어 이디엄 분기 (같은 도메인, 다른 표현)

**탐지 신호**
- 같은 도메인 개념(예: chat의 instruction/exchange)이 `features/conversation`에서는 도메인 함수·이벤트로,
  `apps/services/chat-gateway`에서는 gateway 메서드·기술 용어로 표현됨
- concept-modeling §3 어휘 변환 테이블의 ❌ 용어(`callback`, `store`, `input/result`, `run`, `cancel`)가 서비스/web 경계에서 다시 등장

**진단 질문**
- 도메인 언어(§3)·이벤트 명명(§5)이 서비스/UI 경계를 넘으면서 끊기는가?
- 두 영역이 같은 규칙을 **중복 구현**하고 있는가? (한쪽이 진실의 원천이어야 함)

**목표 구조**
- `features/*`를 진실의 원천으로 삼고, services/web은 그 도메인·use-case를 **소비**한다
- 변환이 필요하면 concept-modeling §6 ACL(anti-corruption layer)을 어댑터에 둔다
- 도메인 어휘를 경계 너머까지 유지 (§3 변환 테이블 준수)

**마이그레이션**
1. 중복 도메인 로직 식별 → `features/*`에 단일화
2. services/web은 import/ACL로 소비하도록 변경
3. 경계의 기술 용어를 도메인 어휘로 정렬

---

## 3. "크기"는 신호가 아니다 — 위치가 신호다

파일이 크다고 무조건 리팩토링 대상이 아니다. **어느 레이어에서 비대한가**가 판단 기준이다.

| 위치 | 비대해도 되는가 | 이유 |
|---|---|---|
| `features/*/adapters/outbound/*` | ✅ 허용 | 외부 통합(CLI·HTTP·SDK)은 본질적으로 길다. (예: [cli-workflow-ai-client.ts](../../features/agent-runtime/adapters/outbound/model-execution/cli-workflow-ai-client.ts) 693 LOC — 정상) |
| `*/domain/*`, `*/application/*` | ❌ 위험 | 도메인/유스케이스가 길면 책임이 섞인 것 (패턴 B) |
| 단일 `*.gateway.ts` / `*.controller.ts` | ❌ 위험 | 트랜스포트 어댑터는 얇아야 함 (패턴 B) |
| page/component `*.tsx` | ❌ 위험 | 파생·fetch가 섞인 것 (패턴 C) |

**원칙 2 — 리팩토링 우선순위 산정 시 LOC를 레이어로 가중한다.** adapter의 700 LOC보다 gateway/component의 700 LOC가 우선이다.

---

## 4. 리팩토링 계획 수립 절차

### 4-1. blast radius로 우선순위 산정

각 후보를 다음 점수로 정렬한다 (높을수록 우선):

```
score = (레이어 가중 LOC)
      × (변경 빈도: git log --oneline <file> | wc -l)
      × (discriminator switch 분기 수 + 외부에서 import되는 횟수)
```

- **레이어 가중**: gateway/component/use-case = ×1.0, domain = ×1.0, adapter-outbound = ×0.3
- 변경이 잦고(자주 손대고) + 의존이 많고(많이 쓰이고) + 분기가 많은(확장 압력) 곳이 최우선

### 4-2. 계획 템플릿 (후보 1개당)

```markdown
## 리팩토링 대상: <파일/모듈>
- 매칭 패턴: A / B / C / D 중 어느 것 (복수 가능)
- 탐지 신호: (grep 결과·LOC·switch 수 등 구체 수치)
- 위반 원칙: concept-modeling §N
- 목표 구조: (features/* 동형 구조 또는 application 레이어 이동)
- 마이그레이션 단계: 1) ... 2) ... 3) ... (각 단계가 동작 보존·독립 PR 가능)
- 검증: 관련 fitness 테스트 / 동작 보존 확인 방법
- blast radius 점수: (산정값)
```

### 4-3. 절차

1. **진단 스캔** — §2의 탐지 신호 grep을 3영역에 실행, 후보 목록 산출
2. **패턴 매칭** — 각 후보를 패턴 A~D에 매핑 (안 맞으면 새 패턴 후보로 기록)
3. **우선순위** — §4-1 점수로 정렬
4. **단계 분해** — 후보별 §4-2 템플릿 작성, 각 단계는 **동작 보존 + 독립 PR**
5. **검증** — `features/*/fitness`, 단위 테스트, 동작 비교로 회귀 방지

---

## 5. 안전장치 (리팩토링 불변식)

- **동작 보존이 최우선.** 구조 변경과 동작 변경을 같은 PR에 섞지 않는다.
- **한 번에 한 패턴, 한 핸들러/컴포넌트.** god object는 점진적으로만 분해한다.
- **중복 구현 금지.** services/web에서 도메인 로직을 새로 짜기 전에 `features/*`에 이미 있는지 확인 (패턴 D).
- **기준점 확인.** 목표 구조가 모호하면 `features/conversation`의 동등 구조를 먼저 본다.
- concept-modeling §8 설계 검토 체크리스트를 리팩토링 완료 기준으로 재사용한다.

---

## 6. 빠른 참조 — 탐지 신호 → 패턴 → 원칙

| 탐지 신호 | 패턴 | concept-modeling 원칙 | 목표 |
|---|---|---|---|
| `switch (x.kind)` 2곳 이상 / if-chain 분산 | A | §5, §10-4 | union + 타입가드 / 레지스트리 |
| gateway/controller >400 LOC, domain 없음 | B | §2, §10-2 | inbound port → use-case → outbound port |
| component >400 LOC, useState 10+ | C | (web application 레이어) | selectors/workflows/queries로 분리 |
| 같은 도메인이 영역마다 다른 용어·중복 구현 | D | §3, §6 | features를 원천으로, ACL로 소비 |

---

# Part II — 구조 거버넌스 (Architecture Governance)

Part I(§1~6)이 "흩어진 안티패턴을 사후 탐지·교정"한다면, Part II는 **"모듈의 표준 형태를 사전에 정의하고 그 규칙을 강제"**한다.
리팩토링은 *목표 형태를 향해* 수렴해야 하며, 그 목표와 강제 수단이 없으면 교정은 다시 표류한다.

## 7. 모듈 인벤토리 & 성숙도 지도

거버넌스의 출발점은 "지금 각 모듈이 표준 형태에서 얼마나 떨어져 있는가"다.
아래는 전 워크스페이스를 §8 표준 형태(domain/application/adapters/composition + 공개 API + fitness + README)와 대비한 스냅샷이다.

| 모듈 | domain | app | adapt | comp | index | fitness | README | 성숙도 |
|---|:--:|:--:|:--:|:--:|:--:|:--:|:--:|---|
| `engine` (ast·graph·prompt) | — | — | — | — | ✓ | ✓(서브) | ✓ | **공유 커널** |
| `features/agent-runtime` | ✓ | ✓ | ✓ | — | ✓ | ⚠빈 | ✓ | 헥사고날, 강제 공백 |
| `features/conversation` | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ | 헥사고날, 강제 공백 |
| `features/team-collaboration` | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | **완전 (기준점)** |
| `features/workspace-model` | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ | 헥사고날, 강제 공백 |
| `services/reporting` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | **완전** |
| `services/provenance` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | **완전** |
| `services/plugin-catalog` | ✓ | ✓ | ✓ | ✓ | ✓ | — | — | 헥사고날, 문서·강제 공백 |
| `services/team-contracts` · `services/workspace-contracts` | — | — | — | — | ✓ | — | — | contract/client (의도적 thin) |
| `apps/services/*` (6개 전부) | — | — | — | — | — | — | — | **평면 / 무거버넌스** |
| `apps/web/shared` | — | — | — | — | — | — | — | 평면 UI 공유 |
| `apps/web/react` | — | ✓ | — | — | — | — | — | 부분 (application만) |

**성숙도 4계층 (거버넌스 대상):**
1. **완전** — features/team-collaboration, services/reporting, services/provenance, engine: 표준 형태 + fitness 보유 → *기준점*
2. **헥사고날 / 강제 공백** — features/agent-runtime·chat·workspace, services/plugin-catalog: 구조는 맞으나 fitness 없음(또는 빈)
3. **contract/client (의도적 thin)** — services/team-contracts·workspace: 도메인 없이 계약·클라이언트만. **규칙으로 명문화 필요** (§8)
4. **평면 / 무거버넌스** — apps/services/*, apps/web/shared, (부분)apps/web/react: 표준 형태 미적용 → 이행 대상

---

## 8. 모듈 표준 형태 (Canonical Module Shape)

새 모듈·리팩토링이 비교할 **단일 기준 형태**. 모호하면 `features/team-collaboration`을 본다.

### 8-1. 모듈의 세 가지 역할 — 형태가 역할을 따른다

코드에 이미 세 종류의 워크스페이스가 존재하나 규칙이 암묵적이다. 이를 명문화한다.

| 역할 | 위치 | 표준 형태 | 예시 |
|---|---|---|---|
| **도메인 모듈** | `features/*`, `services/{report,tracker,plugin-settings}` | 풀 헥사고날 (domain/application/adapters/composition + 공개 API + fitness) | features/team-collaboration |
| **공유 커널** | `engine`, `apps/web/shared` | 안정적 leaf, 외부 의존 없음, 하위 단위별 fitness | engine/ast |
| **계약·클라이언트** | `services/team-contracts`, `services/workspace-contracts` | 도메인 없음. contracts + client만 (다른 앱이 소비하는 안정 표면) | services/team-contracts |
| **배포 앱(조립)** | `apps/services/*`, `apps/web/react` | 도메인 로직 금지. inbound 어댑터(gateway/controller/page)가 도메인 모듈의 use-case를 **호출만** | — |

**원칙 3 — 배포 앱은 조립만 한다.** `apps/services/*`·`apps/web/react`에 도메인 규칙이 있으면 그것은 도메인 모듈(`features/*`, `services/*`)로 가야 한다 (패턴 B·C·D의 근본 처방).

### 8-2. 도메인 모듈 내부 레이아웃 (concept-modeling §2 동형)

```
<module>/
  domain/         — 순수 타입 + 비즈니스 함수 (외부 의존 0)
  application/    — ports/{inbound,outbound} + use-cases
  adapters/       — inbound(react/gateway) · outbound(repo/sdk)
  composition/    — feature 간 조합 (단방향 ACL)
  index.ts        — 공개 API: domain + application 만
  engine.ts       — adapter 팩토리 공개 (SDK 미노출)
  {sdk}.ts        — SDK 어댑터 진입점 (예: openai.ts)
  fitness/        — 이 모듈의 아키텍처 경계 검사 (§11)
  README.md       — concept-modeling §7 구조
```

---

## 9. 캡슐화 & 모듈 경계 계약 (Encapsulation)

캡슐화의 본질은 "무엇을 **노출하지 않는가**"다. 다음을 모듈 간 계약으로 강제한다.

- **공개 API로만 소비** — cross-module import는 패키지 진입점(`@collab/x`)으로만. `@collab/x/dist/...`, `.../adapters/...`, `.../domain/...` 같은 **deep import 금지**.
- **의존 방향은 단방향 DAG** — concept-modeling §9 도메인 지도를 거버넌스 규칙으로 승격한다. 역방향·순환 import는 위반.
  ```
  engine (커널) ← features/* ← services/* (도메인) ← apps/services/* (앱)
                                                  apps/web/shared ← apps/web/react
  ```
- **ACL 위치 고정** — 다른 도메인 모듈 참조는 지정 디렉터리(`*-acl/` 또는 `composition/`)에서만. (features/team-collaboration의 `agent-acl/`가 유일하게 `@collab/feature-agent`를 import하는 규칙을 일반 규칙으로 승격)
- **레이어 import 규칙** (concept-modeling §2): `domain`은 외부 라이브러리 import 금지, `application`은 `adapters` import 금지, `domain/application`은 SDK import 금지.

---

## 10. 구조적 확장을 위한 객체지향 원칙 (OO for Extension)

SOLID를 추상 구호가 아니라 이 프로젝트의 패턴·도메인 어휘로 번역한다. 각 원칙은 **"어기면 확장 시 무엇이 깨지는가"**로 동기를 단다.

| 원칙 | 이 프로젝트에서의 의미 | 어기면 깨지는 것 | 연결 |
|---|---|---|---|
| **OCP** (개방-폐쇄) | 조건 분기 대신 discriminated union + 타입가드 / 레지스트리 맵 | 새 variant마다 흩어진 switch 전부 수정 | 패턴 A |
| **DIP** (의존 역전) | 도메인은 port(추상)에만 의존, adapter가 구현 주입 | SDK·DB 교체가 도메인까지 전파 | 패턴 B, §8-2 |
| **SRP** (단일 책임) | "협력" 단위로 책임 분리, 한 협력 = 한 동사 | 수집·분석·판단이 한 곳에 결합 | concept-modeling 협력 설계 |
| **ISP** (인터페이스 분리) | inbound port를 use-case 단위로 잘게 (god port 금지) | 한 포트 변경이 무관한 소비자에 파급 | 패턴 B |
| **합성 > 상속** | 단계적 합성 (Agent Clone: base→workScope→handoffs) | 상속 계층이 변경에 경직 | concept-modeling §11 |
| **캡슐화** | 공개 API(index.ts)로만 노출, deep import 금지 | 내부 구조 변경이 소비자를 깸 | §9 |

**원칙 4 — 분기(다형성)·의존(추상)·노출(캡슐화) 세 축이 구조적 확장성을 결정한다.** 리팩토링 목표는 이 세 축을 강화하는 방향이어야 한다.

---

## 11. 거버넌스 강제 사다리 (Enforcement Ladder)

> **이 프로젝트의 #1 거버넌스 문제**: `*-fitness.mjs`가 8개 존재하나(engine ast·graph·prompt, services/reporting·tracker, features/team-collaboration) **어떤 package.json script·turbo task에도 연결되어 있지 않다.** 강제되지 않는 규칙은 거버넌스가 아니다.

규칙은 강제 수준이 다르다. 약→강 사다리로 정렬하고, 각 규칙을 **가능한 한 위쪽(자동 강제)으로 끌어올린다.**

```
컨벤션(문서)  →  타입(컴파일)  →  린트(import 경계)  →  fitness(아키텍처 검사)  →  CI 게이트
   약 ─────────────────────────────────────────────────────────────────────→ 강
```

| 단계 | 현재 상태 | 목표 |
|---|---|---|
| 컨벤션 | concept-modeling.md + 본 문서 | 유지 |
| 타입 | tsconfig project refs, `@collab/*` 패키지 경계 | deep import를 타입에서 차단 (exports 필드) |
| 린트 | `apps/web/react` eslint `no-restricted-imports`만 | 전 모듈로 import 경계 린트 확대 |
| fitness | 8개 파일 존재, **미연결(orphaned)** | `turbo run fitness`로 일괄 연결, 전 도메인 모듈 보유 |
| CI 게이트 | 없음 | fitness·lint·typecheck를 머지 게이트로 |

### 11-1. 거버넌스 도구 조사 (TS 모노레포 + Turborepo)

기존 grep 기반 fitness 자산을 살리되, 선언적 도구로 보강한다.

| 도구 | 역할 | 이 프로젝트 적합성 |
|---|---|---|
| **현행 grep fitness (`*-fitness.mjs`)** | 모듈별 아키텍처 경계 검사 (ArchUnit의 수제 버전) | 자산 활용 — 공유 헬퍼(`features/fitness/`)로 규칙 단일화 후 전 모듈 확대 |
| **dependency-cruiser** | 의존 규칙을 선언적으로 정의·검증 + 의존 그래프 시각화 | ★ 권장 — deep import·순환·역방향을 한 설정으로 강제 |
| **eslint-plugin-boundaries / `no-restricted-imports`** | import 경계 린트 (IDE 즉시 피드백) | ★ web에 이미 사용 중 → 전 모듈 확대 |
| **ts-arch / arch-unit-ts** | ArchUnit 스타일 fitness 함수(테스트로 작성) | grep fitness를 정식 테스트로 이관 시 후보 |
| **Sheriff (sheriff.dev)** | 태그 기반 모듈 경계 (경량) | 대안 — 경계 규칙만 필요하면 |
| **Nx `@nx/enforce-module-boundaries`** | 태그 기반 경계 강제 | 비권장 — 현 Turborepo를 유지 (전환 비용 큼) |

**권장 조합:** ① grep fitness 규칙을 공유 헬퍼로 단일화 → ② `turbo run fitness` task로 파이프라인 연결 → ③ 선언적 의존 규칙은 **dependency-cruiser**, IDE 피드백은 **eslint 경계**로 이중화 → ④ CI 머지 게이트.

### 11-2. 모든 도메인 모듈이 검사해야 할 표준 경계 (규칙 목록)

(세부 구현이 아닌 *규칙 항목*으로만 — concept-modeling §8 체크리스트와 정합)

- domain은 다른 `@collab/feature-*`·외부 라이브러리·SDK를 import하지 않는다
- application은 adapters를 import하지 않는다
- 다른 도메인 모듈 참조는 `*-acl/` 또는 `composition/`에서만
- cross-module은 공개 API로만 (deep import 금지)
- 공개 API(index.ts/engine.ts)·README가 존재한다

---

## 12. 거버넌스 수립 로드맵

§7 인벤토리를 근거로, 강제 공백을 메우는 순서.

| 단계 | 작업 | 근거 (§7 발견) |
|---|---|---|
| 1 | **fitness 연결** — 8개 orphaned fitness를 `turbo run fitness` + CI 게이트로 연결 | 자산은 있으나 실행 안 됨 (#1 문제) |
| 2 | **규칙 단일화** — team/report/tracker의 중복 grep 로직을 공유 헬퍼로 통합 | 모듈마다 규칙 표류 |
| 3 | **강제 공백 메우기** — features/agent-runtime(빈)·chat·workspace·plugin-settings에 fitness 추가 | 헥사고날이나 미검사 |
| 4 | **앱 경계 도입** — `apps/services/*`에 eslint/dependency-cruiser 경계 (도메인 로직 반입 차단) | 평면·무거버넌스 |
| 5 | **선언적 의존 규칙** — dependency-cruiser로 §9 DAG·deep import 전역 강제 | 의존 방향 미강제 |
| 6 | **앱 분해** — apps/services god-gateway를 use-case 호출로 축소 (Part I 패턴 B 적용) | 평면 앱에 도메인 응집 |

**완료 기준:** 새 모듈/PR이 `turbo run lint typecheck fitness`를 통과하지 못하면 머지되지 않는다 — 거버넌스가 문서가 아니라 파이프라인으로 작동한다.

---

## 13. 코드 스타일 & 네이밍 규약 (Style & Naming Governance)

포매터·린트 인프라는 이미 갖춰져 있다. 이 절은 빠진 두 가지 — **네이밍 규약 명문화**와 **규칙–실재 정합성** — 을 거버넌스로 편입한다.
**의미적 네이밍**(도메인 어휘·비즈니스 이벤트·포트 동사)은 [concept-modeling.md](./concept-modeling.md) §3·§6에 이미 있으므로, 여기서는 **기계적 규약(케이스·suffix·식별자 형태)**만 정하고 의미는 참조로 연결한다 (중복 금지).

### 13-1. 현행 인프라 (재발명 금지)

| 항목 | 위치 | 강제 |
|---|---|---|
| Prettier | `prettier.config.js` (semi, singleQuote, trailingComma:all, printWidth 100, arrowParens:avoid) | `format` / `format:check` |
| EditorConfig | `.editorconfig` (utf-8, lf, space 2) | 에디터 |
| ESLint 공통 | `eslint.config.js` / `apps/web/react/eslint.config.js` | unused-vars(`_`), consistent-type-imports, no-explicit-any(warn) |
| import 경계 | web eslint `no-restricted-imports` | ⚠ 일부 죽은 규칙 (§13-5) |

**원칙 5 — 스타일은 사람이 논쟁하지 않는다.** 포매팅은 Prettier가 단독 결정하며, 스타일 규칙은 코드 리뷰 대상이 아니다.

### 13-2. 파일명 규약 (실측 관습의 명문화)

| 대상 | 규약 | 예 |
|---|---|---|
| `.ts` 소스 | **kebab-case** | `mission-policy.ts`, `receive-instruction-use-case.ts` |
| `.tsx` 컴포넌트 | **kebab-case 허용** (단일 컴포넌트 export 시 PascalCase 권장) | `active-agent-panel.tsx` / `ActiveAgentPanel.tsx` |
| React 훅 | `use-*.ts(x)` | `use-chat-session.ts` |
| 공개 배럴 | `index.ts` (domain+application만 re-export) | — |
| 도메인 파일 | 도메인 **개념명** 단수 | `channel.ts`, `exchange.ts` |

### 13-2a. Suffix = 거버넌스 레버 (이름이 곧 계약)

파일명 base 케이스(kebab/Pascal)는 가독성용이지만, **suffix는 그 파일이 지켜야 하는 불변식을 인코딩**한다.
"suffix를 보면 그 파일이 무엇을 import해도 되고 안 되는지 안다." 이 계약을 fitness가 자동 검사한다 (§18).
**아래 목록 외의 임의 suffix는 금지**한다 — suffix는 장식이 아니라 정책 선언이다.

| suffix | 고정 정책(불변식) | fitness가 강제할 것 |
|---|---|---|
| `*.server.tsx` | 서버 전용 (RSC) | 클라이언트 전용 API(`useState`·`useEffect` 등)·브라우저 전역 import 금지 |
| `*.client.tsx` | 클라이언트 컴포넌트 | 최상단 `'use client'` 필수, 서버 전용 모듈 import 금지 |
| `*.gateway.ts` / `*.controller.ts` | 트랜스포트 어댑터 | 도메인 로직 금지 — use-case 호출만 (패턴 B) |
| `*.use-case.ts` | 애플리케이션 유스케이스 | `adapters/` import 금지 |
| `*.repository.ts` / `*.adapter.ts` | outbound 어댑터 | `domain`만 의존, inbound 미참조 |
| `*.policy.ts` / `*.event.ts` | 도메인 규칙·이벤트 | 외부 라이브러리·SDK import 금지 |
| `*.config.ts` | 설정 | 비즈니스 로직 금지 |
| `*.module.css` | 컴포넌트 스코프 스타일 | 전역 셀렉터 금지 |

**원칙 7 — suffix는 미래에 고정해야 할 정책을 표현하는 수단이다.** 새로운 런타임/책임 경계가 생기면 먼저 suffix로 명명하고, 그 suffix의 불변식을 fitness 규칙으로 등록한다. (예: 향후 `*.worker.ts`, `*.edge.ts` 도입 시 동일 절차)

### 13-3. 식별자 규약

| 대상 | 규약 | 비고 |
|---|---|---|
| 타입·인터페이스·클래스·enum·제네릭 | **PascalCase** | `Exchange`, `WorkflowRegistry` |
| 함수·변수·속성·메서드 | **camelCase** | `replyDelivered`, `pendingAdjustments` |
| 모듈 레벨 불변 상수 | `UPPER_SNAKE_CASE` | `MAX_COORDINATION` |
| 불린 | `is*` / `has*` / `can*` 접두 | `isAwaiting`, `canAccept` (concept-modeling §5 가드와 정합) |
| 타입 가드 | `is<Variant>` | `isPlanProposed` (concept-modeling §5) |
| React 컴포넌트 | PascalCase, 훅 `use*` | — |
| 의도적 미사용 | `_` 접두 | eslint가 이미 강제 |

### 13-4. 의미적 네이밍 — concept-modeling 참조 (중복 금지)

기계적 케이스를 지켜도 *이름의 의미*가 틀리면 안 된다. 다음은 concept-modeling이 원천이다.

| 무엇 | 규칙 | 출처 |
|---|---|---|
| 도메인 함수 이름 | "어떻게 바꾸나"가 아니라 "무슨 일이 일어났나" (비즈니스 이벤트) | concept-modeling §6 |
| 도메인 이벤트 | 과거시제 동사 + 목적어 (`reply_delivered`) | §5 |
| inbound port | 동사형, `conduct` 메서드 | §2 |
| outbound port | `Repository` / `Processor` / `Registry` | §2 |
| Repository 메서드 | CRUD가 아닌 도메인 동작 (`settleExchange`) | §4 |
| 기술→도메인 어휘 | `callback→event`, `store→Repository`, `input→Instruction` | §3 변환 테이블 |

### 13-5. 거버넌스 편입 — 알려진 공백

스타일·네이밍도 §11 강제 사다리에 올린다. 현재 공백:

1. **네이밍 미강제** — `@typescript-eslint/naming-convention`·파일명 규칙이 없어 관습만 존재. 실측 드리프트: features `.ts` 비-kebab 9건, web `.tsx` 비-Pascal 36건(일부는 정당한 suffix, 일부는 실제 드리프트 — 규약화로 구분 가능).
2. **죽은 경계 규칙** — web eslint가 `src/app/`·`src/components/ui/`·`src/components/`를 보호하나 **셋 다 존재하지 않는다.** 실재 구조는 `application/`·`pages/`·`stores/`·`lib/`·`features/`. 규칙이 실재와 표류해 보호 대상은 빈 규칙, 실제 디렉터리는 무방비 (§11 orphaned fitness와 동종 문제).

**처방 (§12 로드맵에 편입):**

| 규약 | 강제 사다리 단계 | 상태 |
|---|---|---|
| 포매팅 | 포매터 (`format:check`) | ✅ 존재 → CI 게이트로 |
| 식별자 케이스 (13-3) | 린트 (`naming-convention`) | 추가 대상 |
| 파일명 케이스·suffix (13-2) | 린트 (`check-file`/`unicorn`) | 추가 대상 |
| import 경계 | 린트 (`no-restricted-imports`) | **죽은 규칙 → 실재 경로로 재정렬** |
| 의미적 네이밍 (13-4) | 리뷰 + 컨벤션 | 자동화 불가 영역 |

**원칙 6 — 규칙은 실재를 보호해야 한다.** 존재하지 않는 경로를 막는 규칙은 거버넌스가 아니라 노이즈다. 규칙 추가 시 대상 디렉터리의 실재를 먼저 확인한다.

---

## 14. 확장 가능한 분기 설계 (Discriminated Union & 표현 문제)

코드 전역에 다음 형태가 흔하다 — `CoordinationKind` 같은 union을 정의하고 분기문에서 소비:
```typescript
export type CoordinationKind = 'single_select' | 'visual_select' | 'code_direction' | 'qa_review' | 'form';
// ... switch (kind) { case 'single_select': ... }
```
이것은 **표현 문제(Expression Problem)**의 전형이다. *무조건 나쁜 게 아니라*, **무엇이 자주 변하는가**에 따라 이디엄을 선택해야 한다.

### 14-1. 선택 기준 — 변화의 축

| 자주 변하는 것 | 적합한 이디엄 | 패러다임 근거 |
|---|---|---|
| variant 집합 **고정**, 동작(연산)이 자주 추가 | discriminated union + `switch` + **망라성 검사**(`assertNever`) | 함수형 / 대수적 데이터 타입 (ADT) |
| variant가 **자주 추가**, 동작은 안정 | 다형성 — `interface` + variant별 구현, 또는 `Record<Kind, Handler>` 레지스트리 | OOP 개방-폐쇄(OCP) / Strategy |
| variant·동작 **둘 다** 자주 변함 | Visitor + 레지스트리, 또는 동작을 데이터로 외부화 | GoF Visitor |

### 14-2. TS 이디엄 내 표현

```typescript
// (a) variant 고정 → union + 망라성: 새 variant 추가 시 컴파일 에러로 누락 강제
const assertNever = (x: never): never => { throw new Error(`unhandled: ${JSON.stringify(x)}`); };
switch (kind) {
  case 'form': return ...;
  // ...
  default: return assertNever(kind);
}

// (b) variant 자주 추가 → 레지스트리: 새 variant = 맵 항목 1개 추가 (호출부 불변)
const coordinationHandlers: Record<CoordinationKind, CoordinationHandler> = { ... };
const handle = (k: CoordinationKind) => coordinationHandlers[k];
```

### 14-3. 규칙

- **같은 discriminator를 2곳 이상에서 `switch`** 하면 → 다형성/레지스트리로 전환 (패턴 A). 한 곳뿐이고 망라성이 보장되면 union+switch 유지.
- union+switch를 유지하더라도 **`assertNever`로 망라성을 강제**한다 (variant 추가 시 컴파일 타임에 누락 검출).
- 분기가 **도메인 규칙**이면 도메인 함수/타입가드로 모은다 (concept-modeling §5).

**참조 개념:** Wadler *Expression Problem* · Fowler *Replace Conditional with Polymorphism* · GoF *Strategy / Visitor* · TS *exhaustiveness check*.

---

## 15. 모듈 토폴로지 & 패키지 3계층

코드에 이미 존재하는 패키지 계층(`@collab/*`)을 거버넌스 규칙으로 명문화한다.

```
@collab/engine               커널 — ActiveDoc AST·graph·prompt (leaf, 의존 0)
      ↑
@collab/feature-*            도메인 — 프레임워크 무관 (domain/application/adapters/composition)
      ↑
@collab/service-*            재사용 서비스 로직·계약·다중 진입점 (/dapr, /grpc, /rsc, /client)
      ↑
@collab/app-*                배포 런타임 — Nest/Vite로 "조립만"
```

- **의존은 위 방향으로만.** 역방향·동일 계층 간 순환 import 금지 (dependency-cruiser/fitness 강제, §9 DAG의 패키지 구체화).
- `@collab/feature-*`는 `@nestjs/*`·트랜스포트(WS/HTTP/gRPC)를 **알지 못한다**.
- `@collab/app-*`에는 도메인 로직이 없다 (원칙 3).
- **다중 진입점이 곧 런타임 경계**: `index.ts`(코어) / `engine.ts` / `openai.ts` / `rsc.ts` / `dapr.ts` / `grpc.ts`. 소비자는 필요한 런타임 표면만 import한다.

---

## 16. 확장 축 — 런타임 승격 & 플러그인 조립

모듈이 커지는 방향은 두 축이다. 둘 다 **feature가 비즈니스 로직을 포트로 노출**하는 데서 출발한다.

### 16-1. 런타임 승격 사다리 (feature → service → app)

`services/reporting`·`services/provenance`가 이미 도달한 형태를 표준 경로로 문서화한다.

| 단계 | 패키지 | 책임 | 비고 |
|---|---|---|---|
| 1 | `@collab/feature-*` | `createXComposition(ports)` 조립 루트 팩토리 노출 | 프레임워크·트랜스포트 무관 |
| 2 | `@collab/service-*` | feature를 감싸 재사용 서비스 로직·계약·진입점(`/dapr`,`/grpc`,`/rsc`) 추가 | 단독 서비스로 승격할 때 |
| 3 | `@collab/app-*` | Nest로 조립해 배포 (포트 바인딩, 트랜스포트) | §17 |

**원칙 8 — feature는 자신이 단독 런타임 서비스로 승격될 수 있도록 설계한다.** 즉 조립 루트(`createXComposition`)와 outbound 포트만 노출하고, 트랜스포트·프레임워크는 상위 계층에 위임한다. 그래야 동일 feature를 (a) 기존 앱에 임베드하거나 (b) 독립 서비스로 떼어낼 수 있다.

### 16-2. 플러그인 조립 (비즈니스 포트 + UI 슬롯)

`features/workspace-model`가 이미 구현한 패턴을 일반 규칙으로 승격한다:
- feature가 **플러그인 포트**를 outbound port로 정의 — [document-viewer-plugin.ts](../../features/workspace-model/application/ports/outbound/document-viewer-plugin.ts)의 `DocumentViewerPlugin` + `DocumentViewerPluginRegistry`
- 외부(플러그인)는 그 포트를 구현해 **비즈니스 로직을 조립**하고, 웹은 `PLUGIN_CATALOG`의 `slots`로 **UI를 구성**

**플러그인 확장 표준 (모든 feature 적용 목표):**
1. feature는 확장점을 `XxxPlugin` 인터페이스(포트) + `XxxPluginRegistry`로 노출한다 (domain이 아닌 application/ports/outbound)
2. 플러그인은 그 포트를 구현하여 비즈니스 로직을 제공한다 (feature 내부에 의존하지 않음 — 포트로만)
3. UI는 **슬롯(slot)** 기반으로 플러그인이 기여하는 화면을 합성한다 (`PluginDescriptor.slots`)
4. 플러그인 메타데이터(`id`/`service`/`slots`/`category`)는 디스크립터로 선언 → 레지스트리가 런타임 조립

**원칙 9 — 확장점은 포트로 노출하고, 플러그인은 포트만 안다.** feature 내부 구조 변경이 플러그인을 깨지 않도록, 플러그인↔feature 결합은 인터페이스(포트)·슬롯·디스크립터로만 한다 (캡슐화 §9의 확장판).

---

## 17. 조립 루트 & DI 전략 (NestJS + Turborepo env)

### 17-1. 현황과 한계

NestJS는 이미 composition root로 쓰인다 — [app.module.ts](../../apps/services/chat-gateway/app.module.ts)가 `createChatComposition()`을 호출해 use-case를 provider로 주입. 그러나 **얕다**:
- 모듈 최상단에서 `new DaprEventPublisher(dapr)`를 **직접 생성** (DI 미사용)
- 문자열 토큰(`'OPEN_CHAT_SESSION'`)
- env가 `process.env['CHAT_PORT']`로 산재 (앱 전역 57곳)

### 17-2. 목표 — DI/설정의 일관 구성

| 항목 | 현재 | 목표 |
|---|---|---|
| 조립 루트 | feature `createXComposition(ports)` | 유지 — **domain/application은 `@nestjs/*` import 금지** |
| outbound 어댑터 | 모듈 최상단 직접 `new` | Nest **factory provider + 동적 모듈(`forRoot`)**로 주입 |
| DI 토큰 | 문자열 | 타입 있는 `InjectionToken` 상수 |
| 환경 설정 | `process.env` 산재 | **`@nestjs/config` ConfigModule**로 일원화 + 스키마 검증 |
| Nest 위치 | app | app/adapter 레이어 **에만** (경계 규칙) |

### 17-3. Turborepo env → @nestjs/config 정합

Turbo와 Nest config는 **서로 다른 책임**이며 함께 써야 한다.

| 메커니즘 | 책임 |
|---|---|
| `turbo.json`의 `globalEnv` / task `env` / `--env-mode` | **캐시 정확성·passthrough** — 어떤 env가 빌드/실행 결과에 영향을 주는지 선언 (현재 `globalEnv` 20여 개) |
| `@nestjs/config` ConfigModule + 검증 스키마 | **런타임 로드·검증·타입** — 부팅 시 env를 읽고 누락/형식 오류를 즉시 실패 |

**원칙 10 — env 변수는 단일 소스에서 선언하고 두 도구가 공유한다.** `turbo.json globalEnv`(캐시 범위)와 ConfigModule 스키마(런타임 검증)가 **같은 env 키 목록**을 참조하도록 한다 (드리프트 시 fitness로 불일치 검출 가능). `.env`/`.env.example`은 그 목록의 문서이자 기본값이다.

---

## 18. 테스트 구조 & 빌드 파이프라인 거버넌스

### 18-1. 현황 — "작성됐으나 안 돌아감"

- 러너는 **Vitest** (테스트 파일 11개, `.js` ESM import). 단 **`vitest.config` 없음**, `features/conversation`은 **테스트 파일은 있는데 `test` script가 없음** → `turbo run test`가 안 잡음.
- `fitness` script·turbo task **없음** (§11).

### 18-2. 레이어별 테스트 피라미드

| 레이어 | 테스트 종류 | 방법 |
|---|---|---|
| domain | 순수 단위 | 도메인 함수·가드·계산 (외부 의존 0) |
| application | use-case | **가짜(fake) outbound 포트** 주입, 흐름 검증 |
| inbound 계약 | contract | `inbound-contract.test.ts` (team·workspace에 이미 존재) — **전 모듈 표준** |
| adapter | 통합 | 실제 어댑터(DB·SDK) 경계 검증 |

### 18-3. 파이프라인 완성

- 모든 패키지가 `test` script + 공유 `vitest.config` 보유
- `turbo.json`에 **`fitness` task 신설**
- **CI 머지 게이트**: `turbo run typecheck lint format:check test fitness` 전부 통과해야 머지
- 빌드(tsc project refs + `^build` 의존)는 이미 정상 → 게이트 연결만 추가

---

## 19. 교차 원칙 — "작성됐으나 강제 안 됨" 금지 (최상위)

이 프로젝트 거버넌스의 **단일 최상위 원칙**. 조사에서 같은 병이 3번 나타났다:

| 자산 | 작성됨 | 강제/실행 |
|---|---|---|
| fitness `*-fitness.mjs` | 8개 | ❌ 어떤 script·turbo task에도 없음 |
| eslint 경계 규칙 | web 3개 | ❌ 보호 대상 경로(`src/app`·`components/ui`) 실재 안 함 |
| Vitest 테스트 | 11개 | ❌ 일부 패키지 `test` script 없음, config 없음, 게이트 미연결 |

**원칙 11 — 파이프라인에 연결되지 않은 규칙·테스트·검사는 거버넌스가 아니다.** 새 규칙을 추가할 때는 항상 (1) 그것이 실재를 검사하는가, (2) 파이프라인(turbo/CI 게이트)에 연결되는가 두 가지를 동시에 만족시킨다. 이 원칙이 §11 강제 사다리·§13-5·§18을 관통한다.
