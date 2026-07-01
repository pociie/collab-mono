# Refactor Coupling Metrics Observer Plan

## 목적

`apps/web/metrix-observer`를 단순 runtime 상태 화면에서 다음을 함께 관측하는 리팩토링 품질 대시보드로 확장한다.

- 컨텍스트 엔지니어링 품질
- route/coordination/runtime confidence 품질
- 모듈 간 fan-in/fan-out
- 순환 의존성
- 캡슐화 위반
- DDD/OO 리팩토링 진행 상태
- fitness check 결과

이 문서는 구현 계획이며, 첫 목표는 “완벽한 정량 평가”가 아니라 리팩토링 중 위험 신호를 빠르게 발견하고 추세를 비교할 수 있는 관측 체계를 만드는 것이다.

## 참고 기준

### Fan-in / Fan-out / Instability

Robert C. Martin 계열 package metric을 TypeScript 모듈 경계에 맞게 적용한다.

- Afferent coupling, `Ca`: 외부 모듈이 해당 모듈을 참조하는 수
- Efferent coupling, `Ce`: 해당 모듈이 외부 모듈을 참조하는 수
- Instability, `I = Ce / (Ca + Ce)`
  - `0`에 가까우면 안정적이다. 즉 많이 참조되지만 외부 의존은 적다.
  - `1`에 가까우면 불안정하다. 즉 외부 의존은 많지만 참조하는 쪽은 적다.
- Abstractness, `A`: interface/type/abstract-like contract 비율
- Distance, `D = |A + I - 1|`
  - 안정적인 모듈은 더 추상적이어야 하고, 불안정한 모듈은 더 구체적이어도 된다.

참고:

- https://en.wikipedia.org/wiki/Software_package_metrics
- dependency-cruiser stable dependencies principle 예시: https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md

### Maintainability / Complexity

Microsoft Visual Studio code metrics는 maintainability index, cyclomatic complexity, depth of inheritance, class coupling, lines of code를 위험 탐지 지표로 사용한다. 이 계획에서는 TypeScript에 맞춰 다음 정도만 MVP로 계산한다.

- function complexity proxy: `if`, `switch`, `case`, loop, ternary, logical branch count
- file size: physical LOC
- hotspot score: complexity proxy와 outgoing dependency count를 합산

참고:

- https://learn.microsoft.com/en-us/visualstudio/code-quality/code-metrics-values?view=vs-2022

### Cognitive Complexity / Quality Gate

SonarQube는 security, maintainability, reliability, test coverage, cyclomatic/cognitive complexity, duplicated lines, quality gate status 등을 프로젝트 품질 지표로 다룬다. 이 계획에서는 Sonar 전체를 도입하지 않고, metrix-observer에서 볼 수 있는 최소 지표를 자체 JSON으로 만든다.

참고:

- https://docs.sonarsource.com/sonarqube-server/user-guide/code-metrics/metrics-definition

### Circular Dependency

순환 의존성은 독립 재사용을 어렵게 하고 변경 파급을 키우므로 module-level cycle은 높은 우선순위의 리팩토링 신호로 취급한다. TypeScript에서는 path alias, barrel export, index.ts 재수출 때문에 파일 수준 cycle과 모듈 수준 cycle을 모두 구분해서 봐야 한다.

참고:

- https://en.wikipedia.org/wiki/Circular_dependency
- madge circular dependency 기능: https://github.com/pahen/madge

### Fitness Function

fitness는 단일 절대 점수보다 자동화된 반복 검증에 의미가 있다. 이 계획에서는 다음 원칙을 따른다.

- metric은 리팩토링 판단을 돕는 신호이지, 단독으로 설계 결정을 대체하지 않는다.
- hard gate와 soft signal을 분리한다.
- 신규 코드에는 더 엄격한 기준을 적용하고, 기존 코드는 baseline 대비 악화 방지를 우선한다.
- metrix-observer는 “현재 점수”와 “악화된 지점”을 함께 보여준다.

참고:

- https://en.wikipedia.org/wiki/Continuous_design

## 관측 대상

### 1. Runtime context quality

이미 `inspect_runtime` socket으로 가져올 수 있는 `status.quality`를 활용한다.

현재 데이터:

- `profileCount`
- `pendingProposalCount`
- `pendingHandoffReloadRequestCount`
- `blockingHandoffReloadRequestCount`
- `handoffReloadRequests`
- `profiles[].urgentSignals`
- `profiles[].pendingProposals`
- `profiles[].routeSummaries`
- `profiles[].routeRecommendations`

metrix-observer에 추가할 화면:

- Context Quality 카드
- Route Quality 테이블
- Handoff Reload 요청 목록
- Routing Recommendation 목록
- Pending Proposal 목록

### 2. Runtime trace quality

`run_trace_event`와 `runtime_manifest_snapshot`에서 다음 event를 집계한다.

- `context_assembly`
- `runtime_tools_projected`
- `context_inspection`
- `context_compaction`
- `context_sufficiency`
- `confidence`
- `guardrail`
- `dynamic_workflow_plan`
- `consensus`
- `error`

계산 지표:

- `confidenceEventCount`
- `lowConfidenceCount`
- `contextInspectionFailureCount`
- `guardrailFailureCount`
- `contextCompactionCount`
- `toolProjectionCount`
- `manifestSnapshotCount`

### 3. Static refactor/coupling quality

새 스크립트가 생성할 JSON artifact를 metrix-observer에서 읽는다.

추천 artifact:

- `resources/fixtures/metrics/refactor-coupling-report.json`
- `resources/fixtures/metrics/refactor-coupling-report.md`

분석 대상:

- `package.json`의 workspace 전체
- `scripts/module-boundary-map.mjs`에 등록된 공식 module boundary 전체
- `--scope core` 옵션으로는 현재 리팩토링 중심 모듈만 좁혀서 확인할 수 있다.

현재 기본 전체 관측 대상:

- `engine`
- `features/*`
- `services/*`
- `apps/services/*`
- `apps/web/*`
- `e2e`

## 정적 지표 설계

### Module record

```ts
export interface RefactorModuleMetric {
  readonly id: string;
  readonly root: string;
  readonly packageName?: string;
  readonly fileCount: number;
  readonly sourceLineCount: number;
  readonly testFileCount: number;
  readonly domainFileCount: number;
  readonly applicationFileCount: number;
  readonly adapterFileCount: number;
  readonly fanIn: number;
  readonly fanOut: number;
  readonly instability: number;
  readonly abstractness: number;
  readonly distanceFromMainSequence: number;
  readonly circularDependencyCount: number;
  readonly forbiddenDependencyCount: number;
  readonly encapsulationViolationCount: number;
  readonly deprecatedAliasCount: number;
  readonly compatibilityWrapperCount: number;
  readonly hotspotCount: number;
  readonly fitnessStatus: 'pass' | 'warn' | 'fail';
  readonly score: number;
}
```

### Dependency edge

```ts
export interface RefactorDependencyEdge {
  readonly fromModule: string;
  readonly toModule: string;
  readonly fromFile: string;
  readonly toFile: string;
  readonly importKind: 'value' | 'type' | 'side_effect' | 'dynamic' | 'unknown';
  readonly boundary: 'internal' | 'allowed_external' | 'forbidden_external';
  readonly layerViolation?: string;
}
```

### Hotspot record

```ts
export interface RefactorHotspot {
  readonly file: string;
  readonly moduleId: string;
  readonly reason:
    | 'high_fan_out'
    | 'high_fan_in'
    | 'cycle_member'
    | 'layer_violation'
    | 'barrel_overexposure'
    | 'large_file'
    | 'branch_complexity'
    | 'compatibility_wrapper'
    | 'deprecated_alias'
    | 'fitness_violation';
  readonly severity: 'info' | 'warning' | 'blocking';
  readonly value: number;
  readonly threshold: number;
  readonly suggestion: string;
}
```

## 계산 방식

### Fan-in / Fan-out

입력:

- TypeScript/JavaScript import graph
- `scripts/module-boundary-map.mjs`
- package root

계산:

- `fanOut(module) = count(unique target modules imported by module)`
- `fanIn(module) = count(unique source modules importing module)`
- type-only import는 별도 count로 기록하되 기본 fan-out risk에는 낮은 weight를 적용한다.

권장 기준:

- `fanOut <= 3`: good
- `4 <= fanOut <= 6`: watch
- `fanOut > 6`: warn
- `fanOut > 10`: fail 후보

### Instability

계산:

```txt
instability = fanOut / (fanIn + fanOut)
```

해석:

- `0.0 ~ 0.2`: stable
- `0.2 ~ 0.8`: balanced
- `0.8 ~ 1.0`: volatile

주의:

- application shell, adapter, UI entry는 높은 instability가 자연스럽다.
- domain contract, public package entry는 낮은 instability가 바람직하다.

### Abstractness

TypeScript 기준 proxy:

```txt
abstractness =
  (interfaceCount + typeOnlyContractCount + abstractClassCount)
  / (interfaceCount + typeAliasCount + classCount + functionExportCount)
```

보정:

- `*.port.ts`, `*.inbound-port.ts`, `*.outbound-port.ts`는 contract weight를 높인다.
- DTO-only type alias는 abstractness에 포함하되 낮은 weight를 적용할 수 있다.

### Distance from main sequence

계산:

```txt
distance = abs(abstractness + instability - 1)
```

해석:

- `0.0 ~ 0.25`: balanced
- `0.25 ~ 0.5`: watch
- `> 0.5`: refactor candidate

주의:

- 이 값은 절대 품질 점수가 아니라 “안정성과 추상화 균형” 신호다.
- 앱 entry, composition root, generated-like file은 예외 가능하다.

### Circular dependencies

계산:

- 파일 graph에서 strongly connected components를 찾는다.
- module graph에서도 cycle을 찾는다.
- barrel export로 인한 cycle은 `index.ts` 경유 여부를 따로 표시한다.

기준:

- module-level cycle: blocking
- domain 내부 작은 value object cycle: warning
- test-only cycle: info 또는 warning

### Encapsulation violation

규칙 예시:

- `domain/**`은 `application/**`, `adapters/**`, `apps/**`를 import하면 fail
- `application/**`은 `adapters/**`를 import하면 fail
- `features/*/domain/**`에서 다른 feature의 내부 `domain/**` 직접 import는 warn/fail
- 외부 모듈은 가능하면 package public entry 또는 port를 통해 접근해야 한다.
- `apps/**`는 composition/root 수준에서는 feature engine/composition을 import할 수 있지만 domain internals 직접 import는 warn

### Barrel overexposure

`domain/index.ts`, `application/index.ts`가 너무 많은 구체 class를 export하면 캡슐화가 약해질 수 있다.

계산:

- export count
- type export count
- concrete class/function export count
- deprecated export count

기준:

- `domain/index.ts` concrete export가 급증하면 warn
- deprecated alias가 신규 파일에서 import되면 fail

### Compatibility wrapper count

계산:

- `export function`
- `export const name = (...) =>`
- wrapper body가 새 객체 메서드에 위임하는 경우

해석:

- wrapper는 migration 기간에는 정상이다.
- wrapper가 새 코드에서 계속 사용되면 리팩토링 완료도를 낮춘다.

### Hotspot score

파일 단위 점수:

```txt
hotspotScore =
  fanOut * 3
  + incomingDependents * 2
  + branchComplexity
  + circularMemberPenalty
  + layerViolationPenalty
  + deprecatedAliasPenalty
  + compatibilityWrapperPenalty
```

권장 threshold:

- `0 ~ 20`: normal
- `21 ~ 40`: watch
- `41 ~ 70`: warning
- `> 70`: blocking candidate

### Module score

모듈 단위 점수는 감점형으로 시작한다.

```txt
score = 100
  - forbiddenDependencyCount * 15
  - circularDependencyCount * 20
  - encapsulationViolationCount * 12
  - max(0, fanOut - 6) * 3
  - max(0, distanceFromMainSequence - 0.35) * 30
  - deprecatedAliasCount * 3
  - blockingFitnessCount * 20
  - warningFitnessCount * 5
```

상태:

- `score >= 85`: pass
- `70 <= score < 85`: warn
- `score < 70`: fail
- hard gate 위반이 있으면 score와 무관하게 fail 가능

## 도구 설계

### 1. 정적 분석 스크립트

파일:

- `scripts/refactor-coupling-report.mjs`

입력:

- `scripts/module-boundary-map.mjs`
- source roots
- optional baseline JSON

출력:

- `resources/fixtures/metrics/refactor-coupling-report.json`
- `resources/fixtures/metrics/refactor-coupling-report.md`

주요 함수:

- `collectSourceFiles(root)`
- `parseImports(file)`
- `resolveImport(fromFile, specifier)`
- `moduleForFile(file)`
- `buildDependencyGraph(files)`
- `detectCycles(graph)`
- `calculateFanInFanOut(graph)`
- `calculateInstability(moduleMetrics)`
- `calculateAbstractness(files)`
- `detectEncapsulationViolations(edges)`
- `detectHotspots(files, graph, violations)`
- `scoreModules(metrics)`

### 2. Fitness 통합

기존 fitness:

- `features/conversation/fitness/chat-fitness.mjs`
- `features/agent-runtime/fitness/agent-fitness.mjs`
- `apps/services/chat-gateway/fitness/chat-gateway-fitness.mjs`
- `features/team-collaboration/fitness/team-fitness.mjs`
- `features/workspace-model/fitness/workspace-fitness.mjs`

추가할 wrapper:

- `scripts/run-refactor-fitness.mjs`

역할:

- 각 fitness command를 실행한다.
- stdout/stderr를 수집한다.
- pass/warn/fail summary를 JSON에 합친다.
- timeout과 failure reason을 기록한다.

### 3. npm scripts

루트 `package.json` 후보:

```json
{
  "scripts": {
    "metrics:refactor": "node scripts/refactor-coupling-report.mjs",
    "fitness:refactor": "node scripts/run-refactor-fitness.mjs",
    "observer:metrics": "npm run metrics:refactor && npm run fitness:refactor"
  }
}
```

### 4. metrix-observer UI

파일:

- `apps/web/metrix-observer/src/main.tsx`
- `apps/web/metrix-observer/src/styles.css`

추가 상태:

```ts
type RefactorMetricsReport = {
  generatedAt: string;
  summary: {
    moduleCount: number;
    officialBoundaryCount: number;
    discoveredWorkspaceCount: number;
    modulesWithFitnessCount: number;
    modulesMissingFitnessCount: number;
    averageScore: number;
    failCount: number;
    warnCount: number;
    cycleCount: number;
    forbiddenDependencyCount: number;
    encapsulationViolationCount: number;
  };
  modules: RefactorModuleMetric[];
  hotspots: RefactorHotspot[];
  cycles: Array<{ modules: string[]; files: string[]; severity: string }>;
  fitness: Array<{ id: string; status: string; command: string; summary: string }>;
};
```

추가 UI:

- Refactor Health summary cards
- Module Coupling table
- Layer / Fitness filter
- Boundary map source 표시
- Fitness 미구성 모듈 표시
- Cycle list
- Encapsulation violations
- Fitness status list
- Hotspot queue

권장 화면 구성:

1. Runtime Context Quality
2. Runtime Route Quality
3. Refactor Architecture Health
4. Module Coupling Matrix
5. Fitness & Hotspots

## metrix-observer 표시 지표

### 상단 카드

- Runtime Confidence Events
- Context Inspection Failures
- Pending Handoff Reload
- Blocking Handoff Reload
- Refactor Score
- Module Cycles
- Encapsulation Violations
- Fitness Failures

### 모듈 테이블 컬럼

- Module
- Score
- Fan-in
- Fan-out
- Instability
- Abstractness
- Distance
- Cycles
- Violations
- Deprecated
- Wrappers
- Fitness

### hotspot 카드

- severity
- file
- reason
- value / threshold
- suggestion

## baseline 전략

초기 리포트는 기존 문제를 모두 fail로 만들면 사용할 수 없다. 따라서 baseline을 둔다.

파일:

- `resources/fixtures/metrics/refactor-coupling-baseline.json`

전략:

- baseline보다 악화되면 fail
- baseline과 같으면 warn 또는 info
- 신규 cycle은 fail
- 신규 forbidden dependency는 fail
- 신규 deprecated alias 사용은 fail

## Quality gate 전략

### Hard gate

- module-level circular dependency 증가
- domain -> application/adapters/apps import
- application -> adapters import
- 신규 forbidden dependency
- fitness script failure
- generated report schema invalid

### Soft signal

- fanOut 증가
- instability 증가
- abstractness/main-sequence distance 증가
- compatibility wrapper 증가
- barrel export 증가
- large file 증가

## 구현 단계

### Phase 1. 지표 스키마와 샘플 리포트

작업:

1. `resources/fixtures/metrics/refactor-coupling-report.sample.json` 작성
2. TypeScript UI에서 사용할 DTO type을 metrix-observer에 정의
3. metrix-observer가 sample JSON을 fetch해서 표시하도록 구성

검증:

- `npm run typecheck --workspace @collab/app-metrix-observer`
- `npm run build --workspace @collab/app-metrix-observer`

### Phase 2. 정적 import graph 생성

작업:

1. `scripts/refactor-coupling-report.mjs` 작성
2. `rg --files` 기반으로 `.ts`, `.tsx`, `.js`, `.mjs` 수집
3. import/export-from 문 파싱
4. module boundary 매핑
5. fan-in/fan-out 계산

검증:

- report JSON 생성
- `features/conversation` fan-out/fan-in 확인

### Phase 3. cycle/encapsulation 분석

작업:

1. DFS 또는 Tarjan SCC로 cycle 탐지
2. module-level cycle과 file-level cycle 분리
3. layer rule 적용
4. violation/hotspot 생성

검증:

- cycle 없는 경우 empty array
- 의도적으로 작은 fixture graph를 넣어 cycle 탐지 테스트

### Phase 4. score와 baseline

작업:

1. module score 계산
2. hard gate status 계산
3. baseline 비교
4. report markdown 생성

검증:

- baseline보다 악화된 metric이 fail로 표시되는지 확인

### Phase 5. fitness 통합

작업:

1. `scripts/run-refactor-fitness.mjs` 작성
2. conversation/agent-runtime/chat-gateway fitness command 실행
3. 결과를 report JSON에 merge

검증:

- fitness pass/fail이 metrix-observer에 표시되는지 확인

### Phase 6. metrix-observer UI 확장

작업:

1. Refactor Health cards 추가
2. Module Coupling table 추가
3. Cycle/Violation/Hotspot list 추가
4. Runtime quality section과 정적 refactor section을 같은 화면에서 비교 가능하게 구성

검증:

- `npm run typecheck --workspace @collab/app-metrix-observer`
- `npm run build --workspace @collab/app-metrix-observer`
- dev server에서 desktop/mobile viewport 확인

### Phase 7. CI/fitness 연동

작업:

1. `npm run observer:metrics`를 CI 또는 local quality command에 연결
2. 신규 hard gate 위반 시 exit code 1
3. metrix-observer는 마지막 report를 읽어 현재 상태를 표시

검증:

- 신규 forbidden dependency fixture로 fail 확인
- baseline unchanged 상태에서는 pass 확인

## 관측 범위 전략

기본값은 전체 workspace 분석이다. 다만 리팩토링 중 noise를 줄여 특정 영역만 보고 싶을 때 다음 scope를 사용한다.

- `--scope all`: workspace와 boundary map 전체
- `--scope boundary`: `scripts/module-boundary-map.mjs`에 등록된 공식 boundary
- `--scope workspace`: `package.json` workspace 중 package.json이 있는 항목
- `--scope core`: conversation/agent-runtime/chat-gateway/web/react/metrix-observer 중심 핵심 흐름
- `--module <module-key>`: 특정 모듈만 반복 지정

운영 원칙:

- 전체 현황은 항상 기본 dashboard에서 볼 수 있어야 한다.
- core scope는 회귀 원인 분석이나 집중 리팩토링 중에만 사용한다.
- workspace에 추가됐지만 boundary map에 없는 모듈은 `workspace-discovered`로 표시하고 governance 보강 후보로 다룬다.
- fitness command가 없는 모듈은 fail로 취급하지 않고 `not configured`로 표시한다.

## 리스크와 대응

### TypeScript import resolution 부정확

대응:

- MVP는 relative import와 workspace package import를 우선 지원한다.
- path alias는 `tsconfig` paths를 읽는 단계에서 보강한다.

### Barrel export 때문에 false positive 발생

대응:

- `index.ts` 경유 edge를 별도 필드로 표시한다.
- barrel 경유 cycle과 실제 implementation cycle을 구분한다.

### 지표가 설계 결정을 과도하게 지배

대응:

- dashboard에는 “suggestion”을 표시하고 자동 refactor는 하지 않는다.
- hard gate는 architecture boundary와 cycle 증가에만 제한한다.

### 기존 부채 때문에 항상 fail

대응:

- baseline 도입
- 신규 악화분만 fail
- 기존 부채는 hotspot queue로 관리

## 완료 조건

- `npm run metrics:refactor`로 JSON/Markdown report가 생성된다.
- metrix-observer에서 runtime quality와 refactor coupling 지표를 함께 볼 수 있다.
- module-level cycle, forbidden dependency, encapsulation violation이 표시된다.
- conversation 리팩토링 진행 중 hotspot과 coupling 변화를 확인할 수 있다.
- hard gate와 baseline 비교가 가능하다.
- 관련 typecheck/build가 통과한다.

## 구현 현황

- Phase 1 완료: report schema, sample report, baseline artifact, metrix-observer DTO를 추가했다.
- Phase 2 완료: `scripts/refactor-coupling-report.mjs`가 import graph를 생성하고 fan-in/fan-out, instability, abstractness, distance, hotspot, cycle, encapsulation violation을 계산한다.
- Phase 3 완료: file/module cycle과 layer violation을 report에 기록한다.
- Phase 4 완료: module score와 baseline regression 계산을 추가했다.
- Phase 5 완료: `scripts/run-refactor-fitness.mjs`가 주요 fitness command 결과를 report에 병합한다.
- Phase 5 확장 완료: `scripts/check-feature-public-imports.mjs`가 conversation/agent-runtime root import 재도입을 repo-wide로 검사하고 `feature-public-imports` fitness 결과로 report에 병합된다.
- Phase 6 완료: metrix-observer가 `/metrics/refactor-coupling-report.json`을 읽어 Refactor Architecture, Module Coupling, Fitness, Hotspots를 표시한다.
- Phase 6 확장 완료: 기본 분석 범위를 전체 workspace 20개 모듈로 확장하고, layer/fitness filter, boundary source, fitness 미구성 상태를 UI에 반영했다.
- Phase 7 일부 완료: root script `metrics:refactor`, `fitness:refactor`, `observer:metrics`를 추가했다. CI hard gate는 `node scripts/run-refactor-fitness.mjs --fail-on-error` 옵션으로 연결할 수 있다.
