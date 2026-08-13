# 외부 도구 컨텍스트 수집·검증·재사용 문제 보고서

## 보고서 식별 정보

- 안건 ID: `external-tool-context-operation`
- 상태: `analyzed; implementation-candidate-present`
- 최초 관측: `2026-08-12`
- 범위 정정: `2026-08-13`
- 대상: Collab-mono가 외부 도구로 소비하는 Orca, Git, GitHub의 CLI, MCP,
  connected application, provider API
- 관련 계획:
  [External Tool Context Operation Roadmap](../../plan/agent-operation/external-tool-context-operation/00-roadmap.md)
- 해결 장부: [solution.md](solution.md)
- 역사적 선행 감사:
  [제품 구현 트랙 Phase 3 준비도](../runtime-context-and-lifecycle-convergence/phase-3-readiness.md)

## 요약

선행 분석은 Orca 1.4.180 제품 내부에 원자적인 worktree 선택/HEAD 검증/instruction
binding/worker start, durable completion acknowledgement, outbox, lifecycle store를
구현하는 상황으로 문제를 해석했다. 그 해석에서는 Orca 제품 source repository와
exact commit이 없으므로 source 작업을 중지하는 것이 맞았다.

그러나 실제 사용 목적은 다르다. 이 프로젝트는 Orca, Git, GitHub를 외부 도구로
소비하여 작업 공간, 소스 이력, 이슈/PR/CI를 관리한다. 따라서 핵심 문제는 외부
제품의 내부 구현 위치를 찾는 것이 아니라 다음 질문에 답하는 것이다.

1. 현재 작업의 다음 결정에 어떤 도구 정보가 필요한가?
2. 그 정보는 어느 owner system이 소유하는가?
3. 공식/버전 일치 문서, 설치 상태, 프로젝트 정책은 서로 무엇을 증명하는가?
4. 확인되지 않은 기능이나 보장을 어떻게 unknown/gap으로 남길 것인가?
5. 민감하거나 가변적인 실행 정보를 지식 저장소에 누출하지 않으면서 다음
   작업자가 같은 맥락을 재사용하게 할 방법은 무엇인가?
6. 외부 도구를 실제 사용하기 직전에 target, capability, auth, provider state가
   여전히 유효함을 어떻게 검증할 것인가?

현재 저장소에는 Orca와 Git의 재사용 프로필, 일반 knowledge projection 계약,
tool-adapter manifest가 있었지만 GitHub 통합 프로필, 외부 도구 전용 gap 절차,
프로젝트별 합성 문서, 후속 작업용 machine-checkable context record가 없었다.

## 범위와 비범위

### 이 안건의 범위

- 외부 도구 기능과 제약을 공식/버전 일치/설치 관찰/프로젝트 owner 자료에서
  취합한다.
- 반복 사용 가능한 내용은 `artifacts/knowledge/**`에 안정적인 지식 ID로
  발행한다.
- Collab-mono에 특화된 조합과 도구 간 owner 경계는 `docs/reference/**`에
  발행한다.
- 후속 작업이 선택한 지식과 gap을 소비하도록 portable record와 checker를
  제공한다.
- 공식 자료가 없거나 설치 표면과 맞지 않을 때 bounded probe, compatibility note,
  change request, external-owner request, HITL 또는 block으로 분기한다.
- 계획, 작업 이력, 검증, 미해결 위험을 `docs/report/**`에서 추적한다.

### 이 안건의 비범위

- Orca, GitHub, Git 제품 source 수정·빌드·배포;
- Orca 1.4.180 binary와 private product commit의 재현;
- 공개 표면에서 증명되지 않은 atomic compare-and-start 보장 구현;
- 프로젝트 production outbox, exactly-once application 또는 eight-axis lifecycle
  store 구현;
- GitHub issue/PR/Actions 또는 remote branch의 실제 변경;
- 기존 terminal/worktree 삭제, 정리 또는 runtime promotion;
- tool context를 작업 권한이나 source ownership으로 승격하는 행위.

## 관측된 현재 상태

### 지식 저장소

- `artifacts/knowledge`에는 reusable claim, provenance, freshness,
  non-authority, privacy와 publication 규칙이 있다.
- 기존 Orca 프로필은 version-matched skill guide를 우선하고 Orca lineage와 Git
  base를 분리한다.
- 기존 Git 프로필은 working tree/index/commit/remote/PR 상태를 분리한다.
- GitHub provider/CLI/MCP를 한 owner-system 관점에서 다루는 프로필은 없었다.
- 공식 자료가 없을 때 무엇을 검색하고 어떤 제한된 결론을 보존할지 전용
  taxonomy가 없었다.

### 프로젝트 참조 저장소

- `docs/reference`는 reusable knowledge를 프로젝트 목적, target revision,
  owner documents, unknowns, execution-context boundary와 연결하는 용도다.
- 외부 도구 세 개를 task/effect별로 선택하는 routing matrix와 dated local
  compatibility snapshot은 없었다.

### 도구 통합 계약

- `tool-adapter-manifest/v1`은 adapter capability, authority ceiling,
  idempotency, fallback과 failure vocabulary를 선언한다.
- 그러나 “이번 작업이 어떤 지식을 읽었고, 설치 표면에서 어떤 capability를
  확인했으며, 어떤 gap 때문에 ready/blocked인지”를 나타내는 task-bound record는
  없었다.

### 설치 표면의 날짜별 관찰

- Orca runtime은 2026-08-12에 application version 1.4.180과 ready state,
  orchestration/workspace/worktree/session/file-ownership 계열 capability 이름을
  보고했다.
- Git 2.39.3 (Apple Git-146)이 설치되어 있었다.
- GitHub CLI 2.96.0과 active authenticated host가 관찰되었다. credential과 scope는
  durable 문서에 보존하지 않는다.
- 이 관찰은 현재 availability의 일부일 뿐 operation authority, repository-specific
  permission 또는 product guarantee가 아니다.

## 문제 목록

### P-TOOL-001 — 제품 구현과 외부 소비 범위가 혼동된다

외부 CLI/MCP 사용을 위해 product repository와 internal API가 선행되어야 한다고
해석하면, 실제 목적에 불필요한 blocker가 생긴다. 반대로 정말 제품 내부 보장이
필요한 작업에서 public command만 보고 충분하다고 해석하면 안전하지 않다.

발생 조건:

- “Orca 기능이 필요하다”를 “Orca 제품 source를 수정해야 한다”로 자동 변환;
- consumer outcome과 product implementation outcome을 plan에서 구분하지 않음;
- product-level atomicity를 단순 CLI 순서와 동일시함.

영향:

- 합법적이고 안전한 소비자 작업이 무기한 차단된다.
- report-only adapter/type만 늘어나 실제 사용성은 개선되지 않는다.
- 반대로 검증되지 않은 제품 보장을 문서가 암시할 수 있다.

### P-TOOL-002 — 도구별 사실 소유권이 섞인다

Orca worktree/card/terminal, Git worktree/HEAD/index/ref, GitHub
repository/issue/PR/check는 서로 다른 canonical source를 가진다. 하나의 “작업
상태”로 평면화하면 다음과 같은 잘못된 추론이 발생한다.

- Orca child lineage가 Git base를 선택했다;
- Git push가 PR 생성/업데이트와 required checks를 증명한다;
- GitHub merge가 local/resource/session settlement를 완료한다;
- live terminal이나 completed card가 correct instruction 또는 worker completion을
  증명한다.

### P-TOOL-003 — 공식·버전 일치·설치 관찰·프로젝트 정책의 역할이 구분되지 않는다

공식 문서는 지원 semantics를, installed help/status는 현재 표면을, 프로젝트 owner
문서는 authority와 안전 규칙을, provider reread는 현재 target state를 증명한다.
현재는 이 계층을 task-bound record에서 모두 요구하지 않으므로 한 자료만으로
준비도를 과대평가할 수 있다.

### P-TOOL-004 — GitHub CLI/MCP/provider capability가 reusable knowledge로 정리되어 있지 않다

GitHub는 connected app, CLI, REST/GraphQL, MCP server마다 기능·toolset·auth·receipt
detail이 다르다. GitHub MCP는 toolset과 read-only mode에 따라 write tool을
노출하지 않을 수 있고, `gh auth status` 성공은 repository permission이 아니다.
이 사실을 재사용할 profile이 없으면 매 작업이 다시 발견하거나 잘못된 surface를
선택한다.

### P-TOOL-005 — 공식 자료가 없는 기능을 다루는 표준 절차가 없다

필요한 기능이 공식 문서에 없을 때 다음 나쁜 패턴이 발생할 수 있다.

- 기억이나 command 이름으로 semantics를 채운다;
- 같은 검색을 여러 worker/session에서 반복한다;
- 한 번의 local success를 보편적 guarantee로 발행한다;
- 문서 부족을 무조건 product source blocker로 바꾼다;
- atomicity, idempotency, acknowledgement, retry 안전성을 확인하지 않고
  mutation을 계속한다.

### P-TOOL-006 — 후속 작업이 지식을 실제로 소비했는지 증명할 record가 없다

프로필과 참조 문서를 잘 작성해도 다음 worker가 읽지 않거나 stale revision을
사용할 수 있다. 필요한 capability, observed/missing capability, source classes,
freshness, target, gap, unknown, fallback, decision을 하나의 검증 가능한 record로
묶지 않으면 “문서가 존재한다”와 “현재 작업이 문서를 적용했다”를 구분할 수 없다.

### P-TOOL-007 — 점진적 공개와 persistence boundary가 도구 사용 시점에 적용되지 않는다

처음부터 전체 manual, raw status, local path, terminal handle, auth output를 context에
넣으면 정보 과다와 유출 위험이 커진다. 반대로 너무 압축하면 중요한 limitation과
unknown이 사라진다. 어느 정보를 portable하게 먼저 공개하고 어느 정보를
just-in-time runtime envelope에만 둘지 외부 도구 전용 순서가 필요하다.

### P-TOOL-008 — mutation target, provider reread, uncertain retry가 구조적으로 강제되지 않는다

Git branch/remote 이름, current GitHub branch inference, Orca display name 또는 stale
terminal handle은 exact target이 아니다. mutation 직전 reread와 timeout 후 outcome
reconciliation이 없으면 중복 comment/PR/workflow, 잘못된 push/base, stale worktree
작업이 발생할 수 있다.

### P-TOOL-009 — 계획과 보고서가 consumer path와 product path를 분리하지 않는다

기존 Phase 3.1~3.6은 product source, runtime adapter, outbox, lifecycle store를
전제로 한다. 이를 그대로 현재 plan으로 사용하면 모든 소비자 작업이 blocked로
보이고, 나중에 보고서를 읽는 사람이 중지 이유를 오해한다.

### P-TOOL-010 — 피드백이 지식 개선으로 돌아가는 경로가 약하다

tool mismatch, renamed MCP tool, stale help, unsupported option, repeated gap이
발생해도 runtime transcript와 chat에만 남으면 다음 작업이 같은 실패를 반복한다.
그러나 한 번의 관찰이 reusable profile을 직접 수정해서도 안 된다. observation →
change request → review/publication 경계가 필요하다.

## 문제 발생 시나리오

### 시나리오 A — Orca worktree에서 agent를 시작하려 한다

필요한 사실은 Orca selected worktree와 runtime capability, Git actual HEAD/status,
현재 task/instruction context다. 공개 surface가 atomic compare-and-start를 증명하지
않는다면 consumer는 verify-act-reread와 fail-closed limitation을 사용한다. 작업이
그 race를 절대 허용할 수 없다면 consumer plan을 계속하지 않고 product-owner 또는
project-owned wrapper 계획을 선택해야 한다.

### 시나리오 B — Git commit을 push하고 GitHub PR을 연다

Git은 exact local head, base ancestry, remote URL/refspec를 증명한다. GitHub는 exact
head/base repository/ref, matching PR, permission, required checks를 증명한다. Orca
lineage나 remote 이름은 PR target을 선택하지 않는다. timeout 후에는 provider를
다시 읽고 중복 PR 여부를 확인한다.

### 시나리오 C — GitHub MCP에 필요한 tool이 없다

공식 GitHub MCP owner 문서는 toolset/read-only mode를 설명하지만 현재 host가 어떤
tool을 활성화했는지는 runtime fact다. inventory를 관찰하고, read가 가능하면
connected app 또는 `gh`로 fallback한다. write가 필요하고 capability/authority가
없으면 block/HITL한다. shell/REST fallback을 자동으로 넓히지 않는다.

### 시나리오 D — 공식 문서에서 acknowledgement 의미를 찾을 수 없다

“command returned success”와 durable acknowledgement를 동일시하지 않는다.
missing topic, 검색한 owner 자료, local observation, operation risk를 gap에 기록한다.
읽기 작업에는 non-blocking limitation일 수 있지만, completion loss가 허용되지 않는
write workflow에서는 blocking gap이다.

### 시나리오 E — 다음 worker에게 컨텍스트를 전달한다

portable context에는 profile ID/revision, required/observed capability, limitation,
gap/unknown, decision과 invalidation trigger만 둔다. exact local path, terminal handle,
auth token, raw output와 provider revision은 receiving worker가 runtime envelope에서
다시 발견한다. target/profile digest가 달라지면 재합성한다.

## 근본 원인

1. **목표 계층 부재**: consumer operation과 product implementation을 같은
   “기능 구현” 언어로 다뤘다.
2. **owner-axis 평면화**: Orca/Git/GitHub 상태를 하나의 lifecycle로 설명했다.
3. **capability와 authority 결합**: tool이 할 수 있음과 이번 task가 해도 됨을
   구분하는 task record가 없었다.
4. **source hierarchy의 비실행성**: knowledge policy는 있었지만 외부 도구별
   필수 evidence class와 gap taxonomy가 machine-checkable하지 않았다.
5. **점진적 공개의 일반성**: knowledge projection 모델은 있었으나 runtime locator와
   provider reread가 필요한 외부 도구 전용 disclosure sequence가 없었다.
6. **feedback settlement 부재**: 반복되는 gap을 stable ID와 owner disposition으로
   승격하는 경로가 약했다.

## 요구사항

### R-TOOL-001 — scope decision

각 작업은 consumer use인지 product implementation인지 먼저 선언해야 한다. consumer
use는 product repository를 요구하지 않는다. product source 수정/보장이 실제
outcome일 때만 repository/commit/internal owner를 entry gate로 사용한다.

### R-TOOL-002 — reusable profiles

Orca, Git, GitHub 각각 stable knowledge ID, claims, source authority, installed
observation, capability map, failure/recovery, freshness, unknown과 non-authority를
제공해야 한다.

### R-TOOL-003 — project composition

Collab-mono의 task/effect별 primary owner, companion evidence, prohibited inference,
progressive disclosure, gap route, current dated observation을 하나의 reference page로
제공해야 한다.

### R-TOOL-004 — portable context contract

후속 작업은 `external-tool-context/v1`로 tool/profile/surface/capability/source/
freshness/target/gap/unknown/decision/privacy를 바인딩해야 한다. record는 권한을
만들지 않는다.

### R-TOOL-005 — semantic rejection

checker는 missing required capability, stale ready decision, insufficient evidence
classes, ambiguous mutation target, missing provider reread, blocking gap/unknown,
credential/path/handle/raw-output leakage를 거부해야 한다.

### R-TOOL-006 — official-information gap route

gap은 topic, classification, searched evidence, blocking state, disposition, owner,
refresh trigger를 가져야 한다. local probe는 local availability만 증명한다.

### R-TOOL-007 — workflow adoption

agent workflow, knowledge discovery, tool integration routing이 material external-tool
effect 전에 context contract를 가리켜야 한다.

### R-TOOL-008 — auditability

계획은 phase별 entry/completion/validation/retry/rollback/successor를 가져야 하고,
solution report는 문제 ID별 변경, 검증, 현재 동작, 잔여 risk와 integration 상태를
추적해야 한다.

## 수용 기준

- GitHub reusable profile과 external-tool gap procedure가 index에서 검색된다.
- Orca/Git profile이 GitHub와 consumer/product boundary를 참조한다.
- project reference가 세 owner system과 task routing을 설명한다.
- schema/example/checker/tests가 존재하고 positive/adversarial cases를 통과한다.
- workflow와 knowledge/tool governance가 contract 사용을 요구한다.
- 기존 product-track report/plan은 consumer scope에서 superseded임을 표시한다.
- problem/solution/roadmap/phase plans가 링크되고 source-traceable하다.
- artifact/reference knowledge fitness, relevant tests, formatting/link/whitespace
  검증이 통과한다.
- credential, mutable handle, absolute local path 또는 raw runtime output가 reusable
  knowledge/reference/context example에 없다.
- integration 전 isolated candidate와 parent worktree ownership이 정산된다.

## 알려진 한계와 열린 질문

- Orca 1.4.180의 public consumer surface에서 atomic compare-and-start와 durable
  completion acknowledgement는 증명되지 않았다.
- 현재 connected GitHub application/MCP host의 전체 tool inventory와
  repository-specific permission은 portable 문서에 고정하지 않는다.
- contract checker는 구조와 명백한 누출을 검증하지만 문서 claim의 진실,
  permission 또는 live provider state를 증명하지 않는다.
- consumer workflow를 hard runtime gate로 승격할지는 별도 promotion owner가
  결정해야 한다.
- isolated candidate의 parent integration은 공유 worktree settlement 이후 별도
  integration owner가 수행해야 한다.

## 비권한 경계

이 보고서는 문제와 수용 기준을 정의한다. 외부 도구를 실행하거나 source/provider
state를 변경하고, 작업 범위를 넓히고, 제품 기능을 보장하고, plan phase를 전이하거나
candidate를 integration branch에 합칠 권한을 만들지 않는다.
