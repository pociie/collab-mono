# Option E. Refactor Intelligence Board

Visual artifact: `option-e.png`

Selection status: selected as the primary direction for the next iteration.

## Intent

Runtime quality and static architecture board. Prioritize module priority, coupling, cycles, hotspot, test ratio, and runtime/static correlation.

## Review Notes

유지할 것:
- module priority table 중심의 작업 흐름
- runtime risk와 static module risk를 한 화면에서 상관관계로 보여주는 구성
- selected module detail, evidence timeline, refactor recommendation이 이어지는 하단 작업 영역
- 좌측 workspace navigation으로 runtime quality와 architecture health를 분리하는 구조
- status badge와 text label을 함께 쓰는 운영형 dashboard 톤

제거할 것:
- code quality dashboard처럼만 보일 수 있는 과도한 architecture 중심성
- metric card가 많아져 첫 판단이 분산되는 구성
- decorative visual보다 정보 우선순위가 약한 차트 사용
- 원인과 조치가 연결되지 않는 단순 수치 나열

다른 옵션과 섞고 싶은 것:
- Option C의 live runtime status strip과 critical blocker 우선순위
- Option D의 evidence/detail pane과 audit trail 표현
- Option A의 dense table scanning과 compact toolbar
- Option B의 차분한 surface contrast와 장시간 사용 가능한 색감

정보 밀도:
- 현재 적절. 다만 top overview는 runtime decision, context readiness, confidence, coordination blocker를 더 선명하게 압축한다.

색감:
- 현재 적절. danger/warning/success/info의 의미는 유지하되 background와 panel contrast는 조금 더 차분하게 정리한다.

레이아웃:
- navigation: runtime quality, architecture health, AI inspection을 명확히 분리한다.
- overview: live run state, confidence decision, context health, blocker count를 가장 먼저 보이게 한다.
- detail: selected module detail은 risk, evidence, proposed action을 한 흐름으로 제공한다.
- table: module priority table은 primary work surface로 유지하고 search/filter/sort/reset/result count를 포함한다.
- timeline: runtime event와 static analysis event를 하나의 evidence timeline에서 구분한다.

컴포넌트 선호:
- metric card: 작은 card를 유지하되 decision-oriented label을 쓴다.
- risk card: status text, threshold, affected modules, recommended action을 같이 보여준다.
- table: dense, sortable, selected row, severity badge, sparkline/micro-bar를 포함한다.
- detail pane: module summary, evidence, raw/detail drawer entry, action queue를 포함한다.
- timeline: event kind, time, severity, evidence reference, related module을 함께 보여준다.

다음 iteration 지시:
- Option E를 기본으로 삼되, 앱의 정체성을 `Refactor Intelligence Board`가 아니라 `Agent Runtime Observer`로 유지한다.
- 첫 화면은 "실행을 계속해도 되는가"를 5초 안에 판단하게 하고, 그 다음으로 "어떤 module을 먼저 고쳐야 하는가"가 이어지게 한다.
- runtime confidence, context sufficiency, coordination blocker, workflow metric이 module refactor priority로 어떻게 연결되는지 시각적으로 보여준다.
