# UI Modules

`ui/`는 engine AST와 graph를 화면별 중립 모델로 바꾸고 React prototype에 제공한다. 각 UI 모듈은 작은 헥사고날 경계로 관리한다.

## Dependency

```txt
React global script
      |
      v
adapters/inbound/react
      |
      v
application + domain
      ^
      |
adapters/outbound/engine
      ^
      |
engine AST / graph
```

## Common Layout

```txt
ui/<module>/
  index.ts       # domain과 application 공개 API
  engine.ts      # engine adapter 공개 API
  README.md

  domain/
  application/
  adapters/
    inbound/react/
    outbound/engine/
  fitness/
  test/
```

현재 prototype은 번들러 없이 HTML `<script>`와 `window.*` 전역을 사용한다. React adapter는 `react.ts` module entry 대신 HTML에서 명시적인 asset 경로로 로드한다.

`report`는 event-sourcing adapter와 composition을 함께 가지므로 루트 alias entry를 추가하지 않는다. `ui/report/index.ts`는 core API만 공개하고 adapter 소비자는 실제 중첩 경로를 명시적으로 import한다.

## Rules

- `domain`은 React, engine, adapter를 import하지 않는다.
- `application`은 adapter를 import하지 않는다.
- React adapter는 engine을 직접 import하지 않는다.
- engine adapter는 engine AST 또는 graph를 UI 모델로 투영한다.
- hierarchy가 필요한 engine adapter는 `createDocumentHierarchyReader()`로 reader를
  만들고 `requireVertex()`, `getChildrenOfType()`을 호출한다.
- `index.ts`는 adapter를 export하지 않는다.
- engine adapter가 필요한 소비자는 `engine.ts`를 명시적으로 import한다.

## Modules

| Module | Role |
| --- | --- |
| [`document`](../document/README.md) | Markdown과 sidecar를 Active DOCS 조회 모델로 투영 |
| [`mission`](../mission/README.md) | Mission 초안 생성, 저장 Mission 조회, 배포 전 Goal 편집 |
| [`agent-workflow`](../agent-workflow/README.md) | workflow step, prompt template, 의견 조정, feedback 투영 |
| [`goal`](../goal/README.md) | 배포 후 Goal 상태 정책과 Workspace 조회 모델 |
| [`report`](../report/README.md) | Mission 이후 Report 이벤트, 검토 상태, 배포 패키지, Goal별 workflow tracking graph를 관리하는 로컬 UI sidecar |

## Fitness

```bash
node features/fitness/run-ui-fitness.mjs
```

Fitness suite는 파일 존재 여부뿐 아니라 역방향 import, React와 engine 직접 결합, 기존 `components/` 경로 재생성을 검사한다.
