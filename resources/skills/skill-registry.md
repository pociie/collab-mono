# Skill Registry

이 문서는 repository 안에서 관리되는 스킬의 상태와 운영 정보를 추적한다. `SKILL.md` 본문은 에이전트가 실제 작업 중 읽는 실행 지침이고, 이 레지스트리는 사람이 스킬의 성숙도, 설치 여부, 검토 주기를 관리하기 위한 보조 자료다.

## 상태 정의

| 상태 | 의미 |
|---|---|
| `note` | 반복될 가능성이 있는 관찰 또는 메모 |
| `guideline` | 여러 작업에 적용 가능한 기준 문서 |
| `draft` | `SKILL.md` 형태로 작성되었지만 검증 중 |
| `active` | repository 안에서 작업 지침으로 사용 중 |
| `installed` | Codex가 자동 발견할 수 있는 위치에 설치됨 |
| `deprecated` | 더 이상 사용하지 않거나 다른 스킬로 대체됨 |

## 현재 스킬 목록

| 이름 | 위치 | 상태 | 목적 | 다음 점검 |
|---|---|---|---|---|
| `hexagonal-module-design` | `resources/skills/personal/hexagonal-module-design/SKILL.md` | `draft` | 헥사고날 모듈 경계, inbound port, collaboration-first domain modeling, composition root 설계 지침 | 실제 모듈 리팩토링에 적용 후 트리거/체크리스트 보정 |
| `codex-git-workflow` | `resources/skills/personal/codex-git-workflow/SKILL.md` | `draft` | 여러 Codex 에이전트의 Git Flow, 협력 단위 브랜치, PR, 충돌 회피 원칙 | 실제 병렬 작업에 적용 후 branch naming/PR template 보정 |
| `skill-extraction-guidelines` | `resources/skills/personal/skill-extration-guidelines/SKILL.md` | `draft` | 반복 지식과 절차를 스킬로 추출할지 판단하는 기준 | 이름/경로 표기 정리와 설치 후보 여부 검토 |
| `dashboard-ui-design-guidelines` | `resources/skills/personal/dashboard-ui-design-guidelines/SKILL.md` | `active` | 운영형 대시보드, observer, command center UI의 디자인 시스템, 정보 구조, 레이아웃, 검증 지침 | `metrix-observer` 개편 적용 후 누락된 detail pane/table 규칙 보정 |
| `operational-dashboard-visual-validation` | `resources/skills/personal/operational-dashboard-visual-validation/SKILL.md` | `draft` | dashboard UI 변경 뒤 typecheck/build, viewport screenshot, horizontal overflow, shell visibility를 검증하는 절차 | 추가 dashboard 작업에 재사용 후 Playwright 예시를 줄이거나 script 분리 여부 검토 |
| `data-heavy-react-view-model-design` | `resources/skills/personal/data-heavy-react-view-model-design/SKILL.md` | `draft` | report DTO, runtime event, metric payload를 React dashboard용 view model과 action queue로 분리하는 절차 | PyYAML 설치 또는 validator 대체 후 skill validation 재시도, props/type 경계 보정 |
| `operational-table-toolbar-design` | `resources/skills/personal/operational-table-toolbar-design/SKILL.md` | `draft` | data-heavy dashboard table에 search, filter, sort, reset, result count, selected row, empty state를 배치하는 절차 | Refactor/Validation 외 다른 observer table에 1회 더 적용 후 trigger와 reset/selection 규칙 보정 |
| `frontend-app-design-system-contract` | `resources/skills/design/frontend-app-design-system-contract/SKILL.md` | `draft` | 프론트 앱 디자인/개편 전에 semantic token, component anatomy, state vocabulary, responsive density, implementation handoff를 계약화하는 절차 | 실제 신규 앱 또는 metrix-observer 다음 pass에 적용 후 token/component contract 누락 규칙 보정 |
| `frontend-accessibility-ui-review` | `resources/skills/design/frontend-accessibility-ui-review/SKILL.md` | `draft` | WCAG 지향 keyboard, focus, semantic HTML, labels, contrast, status text, responsive accessibility, UI state 검토 절차 | Playwright keyboard/focus 검증 예시를 실제 UI 작업에 적용 후 구체화 |
| `frontend-design-review-gate` | `resources/skills/design/frontend-design-review-gate/SKILL.md` | `draft` | 프론트 UI merge/ship 전 hierarchy, layout rhythm, visual polish, anti-AI-slop, state coverage, responsiveness를 점검하는 senior design review gate | metrix-observer 최종 리뷰에 적용 후 scoring 기준과 finding 형식 보정 |
| `agent-runtime-metric-intelligence` | `resources/skills/agent-runtime-metric-intelligence/SKILL.md` | `draft` | agent-runtime, conversation, workflow, trace, static quality 지표를 의사결정 신호와 UI 표현, 개선 루프로 가공하는 절차 | agent-runtime-observer 개선 작업에 적용 후 derived signal 계산식과 validation 항목 보정 |
| `skill-extraction-guidelines` reference | `resources/skills/skill-extraction-guidelines.md` | `guideline` | 스킬 추출 기준을 문서형 참조 자료로 보관 | 스킬 본문과 중복되는 내용이 있는지 정리 |

## 신규 스킬 등록 양식

```text
Name:
Location:
Status: note | guideline | draft | active | installed | deprecated
Trigger:
Purpose:
Core workflow:
Validation:
Known failure case:
Owner:
Last reviewed:
Next review:
Promotion criteria:
```

## 운영 규칙

- `SKILL.md`는 작업 중 에이전트가 읽을 핵심 지침만 담는다.
- 상태, 실패 사례, 설치 여부, 변경 이력은 이 레지스트리 또는 plan 문서에서 관리한다.
- `description`이 모호하면 스킬이 잘못 발동하거나 발동하지 않으므로, 리뷰 때마다 먼저 확인한다.
- 같은 내용이 guideline 문서와 `SKILL.md`에 중복되면 `SKILL.md`에는 행동 규칙만 남기고 설명은 guideline으로 이동한다.
- 스킬을 설치하기 전에는 최소 1회 실제 작업에 적용해 트리거와 검증 기준이 충분한지 확인한다.
