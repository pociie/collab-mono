# Option E Component Subpart Review Matrix

Generated: 2026-07-11T16:32:53.923Z

Use this matrix before assigning subagents. Pick a component, confirm its primary style contract, then route only the specific subparts whose geometry, density, typography, or surface treatment visibly drifts from the target crop.

| Component | Group | Similarity | Pixel Diff | Layout Delta | Identity | Visual Contracts | Subparts | Review Subparts | Top Diff Bands |
|---|---|---:|---:|---:|---:|---|---:|---:|---|
| Sidebar Navigation | shell | 93% | 7.08% | 0 | 100% | layoutRatio, navigationStyle | 14 | 0 | 0:9.73%, 4:9.57%, 3:8.4% |
| Global Command Bar | shell | 20% | 80.09% | 0 | 100% | layoutRatio, commandStyle | 11 | 0 | 9:85.87%, 0:85.75%, 6:74.69% |
| Runtime Risk Overview | runtime | 20% | 79.56% | 0.002 | 100% | layoutRatio, barStyle | 6 | 0 | 0:87.3%, 2:86.74%, 1:85.56% |
| Module Priority Table | module-priority | 18% | 81.76% | 0.028 | 89% | layoutRatio, tableStyle | 11 | 1 | 4:85.65%, 3:84.67%, 11:84.36% |
| Runtime + Static Correlation | analysis | 17% | 83.19% | 0.02 | 100% | layoutRatio, chartStyle | 10 | 0 | 1:87.27%, 6:86.76%, 7:85.65% |
| Architecture Signals | analysis | 20% | 80.03% | 0.005 | 100% | layoutRatio, signalStyle | 4 | 0 | 0:83.27%, 10:82.96%, 8:81.77% |
| Selected Module Detail | investigation | 19% | 80.92% | 0 | 100% | layoutRatio, detailStyle | 7 | 0 | 11:85.04%, 0:84.68%, 1:84.35% |
| Evidence Timeline | investigation | 21% | 79.2% | 0.02 | 100% | layoutRatio, timelineStyle | 9 | 0 | 10:87.2%, 11:87.08%, 1:82.08% |
| Refactor Recommendations | investigation | 18% | 81.75% | 0 | 100% | layoutRatio, recommendationStyle | 8 | 0 | 11:86.79%, 10:84.84%, 7:84.7% |
| System Status Strip | status | 17% | 83.18% | 0.002 | 100% | layoutRatio, barStyle | 8 | 0 | 0:87.31%, 10:86.77%, 2:83.59% |

## Registered Subparts

| Component | Primary Contract | Subpart | Selector | Expected | Visible | Status | Relative Rect | Sample |
|---|---|---|---|---:|---:|---|---|---|
| Sidebar Navigation | `navigationStyle` | `brand` | `[data-component='sidebar-brand']` | present | 1/1 | pass | 0.039,0.014 0.917x0.019 | 에이전트 런타임 Observer |
| Sidebar Navigation | `navigationStyle` | `brand-mark` | `[data-component='sidebar-brand-mark']` | present | 1/1 | pass | 0.039,0.014 0.092x0.019 | n/a |
| Sidebar Navigation | `navigationStyle` | `brand-copy` | `[data-component='sidebar-brand-copy']` | present | 1/1 | pass | 0.16,0.018 0.796x0.011 | 에이전트 런타임 Observer |
| Sidebar Navigation | `navigationStyle` | `nav` | `[data-component='sidebar-nav']` | present | 1/1 | pass | 0.039,0.05 0.917x0.662 | 개요전체 상태런타임 품질하네스 모니터컨텍스트 준비도실행 신뢰도조율 상태워크플로 상태런타임 Trace아키텍처 상태리팩터링 인텔리전스의존성 그래프순 |
| Sidebar Navigation | `navigationStyle` | `nav-groups` | `[data-component='sidebar-nav-group']` | present | 5/5 | pass | 0.039,0.05 0.917x0.041 | 개요전체 상태 |
| Sidebar Navigation | `navigationStyle` | `nav-group-labels` | `[data-component='sidebar-nav-group-label']` | present | 4/4 | pass | 0.073,0.108 0.85x0.009 | 런타임 품질 |
| Sidebar Navigation | `navigationStyle` | `nav-links` | `[data-component='sidebar-nav-link']` | present | 13/13 | pass | 0.039,0.05 0.917x0.041 | 개요전체 상태 |
| Sidebar Navigation | `navigationStyle` | `active-nav-link` | `[data-component='sidebar-nav-link'][data-active='true']` | present | 1/1 | pass | 0.039,0.05 0.917x0.041 | 개요전체 상태 |
| Sidebar Navigation | `navigationStyle` | `nav-icons` | `[data-component='sidebar-nav-icon']` | present | 13/13 | pass | 0.073,0.063 0.083x0.017 | n/a |
| Sidebar Navigation | `navigationStyle` | `nav-children` | `[data-component='sidebar-nav-children']` | present | 1/1 | pass | 0.121,0.372 0.835x0.117 | 의존성 그래프순환 감지핫스팟테스트 커버리지마이그레이션 부채 |
| Sidebar Navigation | `navigationStyle` | `nav-child-links` | `[data-component='sidebar-nav-child']` | present | 5/5 | pass | 0.16,0.372 0.796x0.023 | 의존성 그래프 |
| Sidebar Navigation | `navigationStyle` | `settings-note` | `[data-component='sidebar-settings-note']` | present | 1/1 | pass | 0.039,0.854 0.917x0.033 | 설정Settings |
| Sidebar Navigation | `navigationStyle` | `settings-icon` | `[data-component='sidebar-settings-icon']` | present | 1/1 | pass | 0.073,0.863 0.083x0.017 | n/a |
| Sidebar Navigation | `navigationStyle` | `settings-copy` | `[data-component='sidebar-settings-copy']` | present | 1/1 | pass | 0.199,0.856 0.723x0.029 | 설정Settings |
| Global Command Bar | `commandStyle` | `project-control` | `[data-component='command-project-control']` | present | 1/1 | pass | 0.011,0.178 0.129x0.622 | 프로젝트front/collab-mono |
| Global Command Bar | `commandStyle` | `environment-control` | `[data-component='command-environment-control']` | present | 1/1 | pass | 0.147,0.178 0.113x0.622 | 환경Local Analysis |
| Global Command Bar | `commandStyle` | `live-state` | `[data-component='command-live-state']` | present | 1/1 | pass | 0.266,0.178 0.105x0.622 | Local07:43:22idle |
| Global Command Bar | `commandStyle` | `refresh-control` | `[data-component='command-refresh-control']` | present | 1/1 | pass | 0.378,0.178 0.084x0.622 | Auto refresh |
| Global Command Bar | `commandStyle` | `refresh-toggle` | `[data-component='command-refresh-toggle']` | present | 1/1 | pass | 0.432,0.333 0.019x0.311 | n/a |
| Global Command Bar | `commandStyle` | `search` | `[data-component='command-search']` | present | 1/1 | pass | 0.469,0.178 0.4x0.622 | ⌕/ |
| Global Command Bar | `commandStyle` | `action-cluster` | `[data-component='command-action-cluster']` | present | 1/1 | pass | 0.876,0.178 0.114x0.622 | Local combined workspace reportsLoaded 2 workspace reports · front/collab-mono?! |
| Global Command Bar | `commandStyle` | `help-action` | `[data-component='command-help-action']` | present | 1/1 | pass | 0.887,0.178 0.021x0.622 | ? |
| Global Command Bar | `commandStyle` | `notification-action` | `[data-component='command-notification-action']` | present | 1/1 | pass | 0.914,0.178 0.021x0.622 | !5 |
| Global Command Bar | `commandStyle` | `user-avatar` | `[data-component='command-user-avatar']` | present | 1/1 | pass | 0.941,0.178 0.021x0.622 | LO |
| Global Command Bar | `commandStyle` | `advanced-drawer` | `[data-component='command-advanced-drawer']` | present | 1/1 | pass | 0.968,0.178 0.021x0.622 | ⚙Gateway ConnectionSocket runtime streamDisconnectedSocket URLLoaded 2 workspace |
| Runtime Risk Overview | `barStyle` | `card-grid` | `.runtime-card-grid` | present | 1/1 | pass | 0.009,0.287 0.983x0.631 | 전체 런타임 위험높음3 missing · 0 risky · 0 misplaced부족/위험 context 정리컨텍스트 준비도16%insuffici |
| Runtime Risk Overview | `barStyle` | `metric-cards` | `[data-component='runtime-metric-card']` | present | 7/7 | pass | 0.009,0.287 0.134x0.648 | 전체 런타임 위험높음3 missing · 0 risky · 0 misplaced부족/위험 context 정리 |
| Runtime Risk Overview | `barStyle` | `card-copy` | `[data-component='runtime-card-copy']` | present | 7/7 | pass | 0.017,0.361 0.117x0.385 | 전체 런타임 위험높음3 missing · 0 risky · 0 misplaced |
| Runtime Risk Overview | `barStyle` | `card-support` | `[data-component='runtime-card-support']` | present | 7/7 | pass | 0.017,0.779 0.117x0.164 | 부족/위험 context 정리 |
| Runtime Risk Overview | `barStyle` | `sparklines` | `[data-component='metric-sparkline-svg']` | optional | 5/5 | pass | 0.158,0.705 0.117x0.164 | n/a |
| Runtime Risk Overview | `barStyle` | `sparkline-paths` | `[data-component='metric-sparkline-polyline']` | optional | 5/5 | pass | 0.191,0.713 0.053x0.131 | n/a |
| Module Priority Table | `tableStyle` | `filter-row` | `[data-component='module-filter-row']` | present | 1/1 | pass | 0.016,0.151 0.969x0.129 | 20개 표시위험전체 위험높음중간낮음정렬우선순위모듈Fan-inFan-out순환Hotspot테스트 비율전환 부채내림차순초기화 |
| Module Priority Table | `tableStyle` | `filter-buttons` | `[data-component='module-filter-button']` | present | 0/0 | review | n/a | n/a |
| Module Priority Table | `tableStyle` | `table-viewport` | `[data-component='module-table-viewport']` | present | 1/1 | pass | 0.016,0.303 0.969x0.669 | #모듈위험맥락신뢰도조율InOut순환핫스팟테스트부채작업1@collab/app-webapps/web/react심각0%68%305있음530%20cyc |
| Module Priority Table | `tableStyle` | `table-grid` | `[data-component='module-table-grid']` | present | 1/1 | pass | 0.017,0.306 1.584x1.326 | #모듈위험맥락신뢰도조율InOut순환핫스팟테스트부채작업1@collab/app-webapps/web/react심각0%68%305있음530%20cyc |
| Module Priority Table | `tableStyle` | `table-head` | `[data-component='module-table-head']` | present | 1/1 | pass | 0.017,0.306 1.584x0.091 | #모듈위험맥락신뢰도조율InOut순환핫스팟테스트부채작업 |
| Module Priority Table | `tableStyle` | `table-body` | `[data-component='module-table-body']` | present | 1/1 | pass | 0.017,0.397 1.584x1.234 | 1@collab/app-webapps/web/react심각0%68%305있음530%20cycle 제거 후 테스트 보강2@collab/app-te |
| Module Priority Table | `tableStyle` | `table-rows` | `[data-component='module-table-row']` | present | 12/12 | pass | 0.017,0.397 1.584x0.103 | 1@collab/app-webapps/web/react심각0%68%305있음530%20cycle 제거 후 테스트 보강 |
| Module Priority Table | `tableStyle` | `selected-row` | `[data-component='module-table-row'][data-selected='true']` | present | 1/1 | pass | 0.017,0.397 1.584x0.103 | 1@collab/app-webapps/web/react심각0%68%305있음530%20cycle 제거 후 테스트 보강 |
| Module Priority Table | `tableStyle` | `identity-cells` | `[data-component='module-identity-cell']` | present | 12/12 | pass | 0.03,0.403 0.455x0.089 | @collab/app-webapps/web/react |
| Module Priority Table | `tableStyle` | `mobile-card-list` | `[data-component='module-mobile-card-list']` | optional | 0/0 | pass | n/a | n/a |
| Module Priority Table | `tableStyle` | `mobile-cards` | `[data-component='module-mobile-card']` | optional | 0/0 | pass | n/a | n/a |
| Runtime + Static Correlation | `chartStyle` | `chart-viewport` | `[data-component='runtime-static-correlation-chart']` | present | 1/1 | pass | 0.033,0.094 0.933x0.586 | 런타임과 정적 위험 산점도각 점은 선택 가능한 모듈입니다. 위로 갈수록 런타임 우선순위가 높고, 오른쪽으로 갈수록 정적 구조 위험이 높습니다.모 |
| Runtime + Static Correlation | `chartStyle` | `chart-grid-layer` | `[data-component='correlation-chart-grid']` | present | 1/1 | pass | 0.142,0.174 0.745x0.397 | n/a |
| Runtime + Static Correlation | `chartStyle` | `chart-axis-layer` | `[data-component='correlation-chart-axis-labels']` | present | 1/1 | pass | 0.042,0.163 0.821x0.474 | 모듈 위험 (복잡도 + 테스트 + 마이그레이션)런타임 위험심각높음중간낮음낮음중간높음심각 |
| Runtime + Static Correlation | `chartStyle` | `chart-point-layer` | `[data-component='correlation-chart-points']` | present | 1/1 | pass | 0.227,0.154 0.542x0.277 | @collab/app-web |
| Runtime + Static Correlation | `chartStyle` | `chart-points` | `[data-component='correlation-chart-point']` | present | 14/14 | pass | 0.594,0.154 0.176x0.057 | @collab/app-web |
| Runtime + Static Correlation | `chartStyle` | `selected-point` | `[data-component='correlation-chart-point'][data-selected='true']` | present | 1/1 | pass | 0.594,0.154 0.176x0.057 | @collab/app-web |
| Runtime + Static Correlation | `chartStyle` | `selected-label` | `[data-slot='selected-label']` | optional | 1/1 | pass | 0.594,0.154 0.176x0.026 | @collab/app-web |
| Runtime + Static Correlation | `chartStyle` | `chart-tooltip` | `[data-component='correlation-chart-tooltip']` | present | 1/1 | pass | 0.582,0.197 0.342x0.166 | @collab/app-web런타임: 심각모듈: 심각신뢰도: 68%맥락: 0% |
| Runtime + Static Correlation | `chartStyle` | `insight-grid` | `[data-component='correlation-insight-grid']` | present | 1/1 | pass | 0.033,0.809 0.933x0.16 | 높은 상관 (0.79)Runtime 위험과 정적 위험이 같은 방향으로 상승합니다.우상단 (위험 중첩)@collab/app-web은 심각 런타임 |
| Runtime + Static Correlation | `chartStyle` | `insight-cards` | `[data-component='correlation-insight-card']` | present | 2/2 | pass | 0.033,0.809 0.458x0.189 | 높은 상관 (0.79)Runtime 위험과 정적 위험이 같은 방향으로 상승합니다. |
| Architecture Signals | `signalStyle` | `signal-rows` | `[data-component='architecture-signal']` | present | 5/5 | pass | 0.047,0.094 0.906x0.14 | 순환 의존1순환 의존 1개 포함 |
| Architecture Signals | `signalStyle` | `signal-labels` | `[data-slot='signal-label']` | present | 5/5 | pass | 0.089,0.12 0.668x0.051 | 순환 의존 |
| Architecture Signals | `signalStyle` | `signal-values` | `[data-slot='signal-value']` | present | 5/5 | pass | 0.791,0.12 0.119x0.051 | 1 |
| Architecture Signals | `signalStyle` | `signal-helpers` | `[data-slot='signal-helper']` | present | 5/5 | pass | 0.089,0.183 0.821x0.029 | 순환 의존 1개 포함 |
| Selected Module Detail | `detailStyle` | `identity-block` | `[data-component='selected-detail-identity']` | present | 1/1 | pass | 0.03,0.034 0.411x0.156 | 선택 모듈 상세@collab/app-web심각react · warn |
| Selected Module Detail | `detailStyle` | `overflow-action` | `[data-component='selected-detail-overflow-action']` | present | 1/1 | pass | 0.922,0.034 0.049x0.067 | n/a |
| Selected Module Detail | `detailStyle` | `tabs` | `[data-component='selected-detail-tabs']` | present | 1/1 | pass | 0.03,0.215 0.941x0.052 | 개요의존성코드 메트릭변경 이력관련 이슈 |
| Selected Module Detail | `detailStyle` | `fact-grid` | `[data-component='selected-detail-fact-grid']` | present | 1/1 | pass | 0.03,0.485 0.935x0.35 | 경로apps/web/reactwrapper / alias210 / 0최근 판단warn소스 상태combined workspace reports의존 |
| Selected Module Detail | `detailStyle` | `facts` | `[data-component='selected-detail-fact']` | present | 6/6 | pass | 0.03,0.488 0.935x0.052 | 경로apps/web/react |
| Selected Module Detail | `detailStyle` | `issue-list` | `[data-component='selected-detail-issue-list']` | present | 1/1 | pass | 0.03,0.856 0.935x0.123 | 순환 의존cycle을 먼저 제거해야 영향 범위를 통제할 수 있습니다. |
| Selected Module Detail | `detailStyle` | `issue-rows` | `[data-component='selected-detail-issue-row']` | present | 1/1 | pass | 0.03,0.92 0.935x0.058 | 순환 의존cycle을 먼저 제거해야 영향 범위를 통제할 수 있습니다. |
| Evidence Timeline | `timelineStyle` | `timeline-header` | `[data-component='evidence-timeline-header']` | present | 1/1 | pass | 0.027,0.034 0.946x0.123 | 근거 타임라인@collab/app-web 관련 근거전체 신호 Runtime Static Inspection |
| Evidence Timeline | `timelineStyle` | `toolbar` | `[data-component='evidence-toolbar']` | present | 1/1 | pass | 0.424,0.034 0.549x0.064 | 전체 신호 Runtime Static Inspection |
| Evidence Timeline | `timelineStyle` | `filter-button` | `[data-component='evidence-filter-button']` | present | 1/1 | pass | 0.424,0.034 0.115x0.064 | 전체 신호 |
| Evidence Timeline | `timelineStyle` | `filter-toggles` | `[data-component='evidence-filter-toggle']` | present | 3/3 | pass | 0.549,0.034 0.134x0.064 | Runtime |
| Evidence Timeline | `timelineStyle` | `evidence-list` | `[data-component='evidence-list']` | present | 1/1 | pass | 0.027,0.178 0.946x0.681 | Coordination열린 조율 요청오후 06:08Route model_response / chain selected 3 agents.JSONT |
| Evidence Timeline | `timelineStyle` | `evidence-rows` | `[data-component='evidence-row']` | present | 5/5 | pass | 0.029,0.181 0.941x0.135 | Coordination열린 조율 요청오후 06:08Route model_response / chain selected 3 agents.JSON |
| Evidence Timeline | `timelineStyle` | `row-markers` | `[data-component='evidence-row-marker']` | present | 5/5 | pass | 0.049,0.236 0.017x0.021 | n/a |
| Evidence Timeline | `timelineStyle` | `row-main` | `[data-component='evidence-row-main']` | present | 5/5 | pass | 0.307,0.202 0.541x0.089 | 열린 조율 요청오후 06:08Route model_response / chain selected 3 agents. |
| Evidence Timeline | `timelineStyle` | `row-title-line` | `[data-component='evidence-row-title-line']` | present | 5/5 | pass | 0.307,0.202 0.541x0.046 | 열린 조율 요청오후 06:08 |
| Refactor Recommendations | `recommendationStyle` | `panel-header` | `[data-component='recommendation-panel-header']` | present | 1/1 | pass | 0.023,0.034 0.955x0.071 | 리팩터링 추천다음 행동 후보AI 제안 |
| Refactor Recommendations | `recommendationStyle` | `recommendation-list` | `[data-component='recommendation-list']` | present | 1/1 | pass | 0.023,0.126 0.955x0.687 | 선택 모듈cycle 제거 후 테스트 보강큐 등록영향도 높음작업량 큼@collab/app-web has priority 100 with 0% te |
| Refactor Recommendations | `recommendationStyle` | `recommendation-cards` | `[data-component='recommendation-card']` | present | 3/3 | pass | 0.023,0.126 0.951x0.227 | 선택 모듈cycle 제거 후 테스트 보강큐 등록영향도 높음작업량 큼@collab/app-web has priority 100 with 0% te |
| Refactor Recommendations | `recommendationStyle` | `card-head` | `[data-component='recommendation-card-head']` | present | 3/3 | pass | 0.045,0.156 0.906x0.074 | 선택 모듈cycle 제거 후 테스트 보강큐 등록 |
| Refactor Recommendations | `recommendationStyle` | `card-icon` | `[data-component='recommendation-icon']` | present | 3/3 | pass | 0.045,0.156 0.025x0.037 | n/a |
| Refactor Recommendations | `recommendationStyle` | `title-block` | `[data-component='recommendation-title-block']` | present | 3/3 | pass | 0.082,0.156 0.738x0.04 | 선택 모듈cycle 제거 후 테스트 보강 |
| Refactor Recommendations | `recommendationStyle` | `card-body` | `[data-component='recommendation-card-body']` | present | 3/3 | pass | 0.045,0.248 0.906x0.071 | 영향도 높음작업량 큼@collab/app-web has priority 100 with 0% test ratio.2개 근거 |
| Refactor Recommendations | `recommendationStyle` | `impact-effort-meta` | `[data-component='recommendation-meta']` | present | 3/3 | pass | 0.045,0.248 0.16x0.064 | 영향도 높음작업량 큼 |
| System Status Strip | `barStyle` | `status-items` | `[data-component='status-strip-item']` | present | 5/5 | pass | 0.001,0.016 0.209x0.968 | 데이터 소스워크스페이스 리포트2개 리포트 · 소켓 대기 |
| System Status Strip | `barStyle` | `status-body` | `[data-component='status-strip-item'][data-slot='status-item-body']` | present | 5/5 | pass | 0.001,0.016 0.209x0.968 | 데이터 소스워크스페이스 리포트2개 리포트 · 소켓 대기 |
| System Status Strip | `barStyle` | `trace-progress` | `[data-component='trace-storage-progress']` | present | 1/1 | pass | 0.391,0.333 0.169x0.556 | 11 traces67% 완성도 |
| System Status Strip | `barStyle` | `progress-track` | `[data-component='trace-storage-progress-track']` | present | 1/1 | pass | 0.391,0.603 0.169x0.048 | n/a |
| System Status Strip | `barStyle` | `progress-fill` | `[data-component='trace-storage-progress-fill']` | present | 1/1 | pass | 0.391,0.603 0.113x0.048 | n/a |
| System Status Strip | `barStyle` | `alert-copy` | `[data-component='status-alert-copy']` | present | 1/1 | pass | 0.752,0.397 0.088x0.413 | 4개4 risk · review queue |
| System Status Strip | `barStyle` | `alert-chip-group` | `[data-component='alert-chip-group']` | present | 1/1 | pass | 0.848,0.46 0.141x0.286 | 0경고4주의1정보 |
| System Status Strip | `barStyle` | `alert-chips` | `[data-component='alert-chip']` | present | 3/3 | pass | 0.848,0.46 0.04x0.286 | 0경고 |

A `review` subpart means the registered selector is missing or hidden. A `pass` subpart can still need visual polish, but patching should be justified by the component crop, top diff bands, and primary style contract.
