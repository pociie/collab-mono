# Skill Management and Improvement Plan

## 목적

`resources/skills` 아래에 작성되는 개인/프로젝트 스킬을 점진적으로 보완하고, 실제 Codex 작업에 재사용 가능한 운영 자산으로 관리한다. 이 계획은 특정 스킬 하나의 내용을 정의하지 않고, 스킬을 만들고 검증하고 승격하고 갱신하는 절차를 다룬다.

## 배경

현재 repository에는 다음 성격의 자료가 함께 존재한다.

- 범용 guideline 문서
- 개인 스킬 초안
- 특정 설계 원칙을 담은 `SKILL.md`
- 추후 설치 가능한 Codex Skill 후보

따라서 스킬 본문과 운영 자료를 분리해야 한다.

- `SKILL.md`: 작업 중 에이전트가 읽는 짧은 실행 지침
- `resources/skills/*.md`: 스킬 추출, 리뷰, 개선을 위한 공통 운영 자료
- `resources/plan/*.md`: 장기 계획, 적용 이력, migration 전략

## 관리 원칙

1. 스킬은 반복 행동을 개선하기 위한 지침으로 관리한다.
2. 스킬 본문에는 다음 작업에서 바로 필요한 내용만 둔다.
3. 특정 프로젝트 이력, 실패 사례, 승격 기준은 별도 운영 문서에서 관리한다.
4. 스킬은 `draft -> active -> installed -> deprecated` 흐름으로 상태를 가진다.
5. 설치형 스킬로 승격하기 전에 실제 작업에 적용해 trigger와 검증 기준을 확인한다.
6. 스킬 개선은 내용을 늘리는 것이 아니라, 더 짧고 정확한 행동 규칙으로 정제하는 것이다.

## 문서 구성

운영 자료는 다음 문서로 분리한다.

| 문서 | 역할 |
|---|---|
| `resources/skills/skill-extraction-guidelines.md` | 반복 지식을 스킬로 추출할지 판단하는 기준 |
| `resources/skills/skill-registry.md` | 스킬 목록, 상태, 위치, 다음 점검 기준 관리 |
| `resources/skills/skill-review-checklist.md` | 스킬 작성/수정/승격 전 확인할 체크리스트 |
| `resources/skills/skill-improvement-loop.md` | Observe -> Extract -> Draft -> Apply -> Evaluate -> Revise -> Promote 개선 루프 |
| `resources/plan/skill-management-and-improvement.md` | 장기 운영 계획과 적용 단계 |

## 운영 단계

### 1. Inventory 정리

현재 존재하는 스킬 후보와 guideline 문서를 분류한다.

작업:

- `resources/skills/personal/**/SKILL.md` 목록 확인
- 중복되거나 오탈자가 있는 경로 확인
- 스킬 이름과 폴더 이름이 metadata `name`과 일치하는지 확인
- 레지스트리에 상태와 목적 기록

완료 기준:

- 모든 스킬 후보가 `skill-registry.md`에 등록된다.
- draft, guideline, active 상태가 구분된다.

### 2. Draft 품질 점검

각 스킬이 실제 작업 지침으로 충분한지 점검한다.

작업:

- `description` trigger 검토
- 본문 길이와 중복 표현 검토
- 검증 방법 유무 확인
- 특정 프로젝트 사례가 범용 규칙으로 섞였는지 확인

완료 기준:

- 각 스킬이 `skill-review-checklist.md` 기준을 통과한다.
- 실패하거나 애매한 항목은 다음 개선 항목으로 기록한다.

### 3. 실제 작업 적용

draft 스킬을 실제 작업에 사용해본다.

작업:

- 작업 전 해당 스킬을 명시적으로 참조
- 작업 후 적용 결과 기록
- 잘못 발동하거나 빠진 규칙 기록

완료 기준:

- 최소 1회 이상 실제 적용 사례가 생긴다.
- 적용 결과가 레지스트리 또는 변경 기록에 남는다.

### 4. 개선 및 압축

적용 결과를 바탕으로 스킬을 줄이고 선명하게 만든다.

작업:

- 중복 설명 제거
- 트리거 문장 조정
- 안티패턴과 검증 기준 보강
- 긴 설명은 reference/guideline으로 이동

완료 기준:

- `SKILL.md`가 작업 중 읽기 좋은 크기로 유지된다.
- 핵심 행동 규칙이 더 분명해진다.

### 5. 설치 후보 선정

자주 쓰이고 안정적인 스킬을 설치 후보로 올린다.

작업:

- `active` 상태로 변경
- 설치 경로 결정
- repository 원본과 설치본 동기화 방식 결정

완료 기준:

- 설치할 스킬과 보류할 스킬이 구분된다.
- 설치 후에도 원본 관리 위치가 명확하다.

### 6. 주기적 리뷰

스킬을 방치하지 않고 주기적으로 점검한다.

주기:

- 자주 쓰는 스킬: 2-4주마다
- 안정된 스킬: 큰 실패 사례나 구조 변화가 있을 때
- deprecated 후보: 대체 스킬이 생기면 즉시

검토 항목:

- trigger 정확도
- 본문 길이
- 실패 사례 반영 여부
- reference 분리 필요성
- 설치 경로와 repository 원본의 차이

## 스킬 승격 기준

스킬을 `installed` 후보로 볼 수 있는 조건:

- 실제 작업에서 반복 사용되었다.
- `description`이 충분히 구체적이다.
- 잘못 발동하는 범위가 작다.
- 결과 검증 기준이 있다.
- 본문이 과하게 길지 않다.
- 스킬을 읽었을 때 에이전트의 행동이 실제로 달라진다.

## 스킬 폐기 기준

다음에 해당하면 `deprecated` 후보로 본다.

- 더 나은 스킬로 통합되었다.
- 특정 migration 이력만 남아 범용성이 사라졌다.
- 트리거가 너무 모호해 잘못 발동한다.
- 오래된 도구/구조에 묶여 현재 작업을 방해한다.
- 문서로는 가치가 있지만 작업 지침으로는 쓰이지 않는다.

## 우선 적용 대상

1. `hexagonal-module-design`
   - 모듈 경계 리팩토링에 실제 적용
   - collaboration-first 원칙이 작업 결과에 반영되는지 확인
   - public surface, composition, use-case 경계 체크리스트 보강

2. `skill-extraction-guidelines`
   - 현재 guideline 문서와 personal skill 형태를 비교
   - 스킬 본문은 짧게 유지하고, 긴 설명은 reference 문서로 둘지 결정
   - 경로와 이름 표기를 정리할지 검토

3. `codex-git-workflow`
   - 여러 Codex 에이전트가 동시에 작업할 때 branch ownership과 PR target이 명확한지 확인
   - 객체지향 협력 단위로 branch name과 PR 설명이 작성되는지 검토
   - Git Flow 기반 `master`, `develop`, `feature`, `release`, `hotfix` 운용이 현재 repository 작업 방식에 맞는지 보정

## 다음 작업

- `skill-registry.md`를 현재 실제 스킬 위치 기준으로 업데이트한다.
- `skill-review-checklist.md`를 사용해 `hexagonal-module-design`을 1차 리뷰한다.
- 실제 병렬 작업에서 `codex-git-workflow`를 적용하고 branch naming, PR template, conflict avoidance 규칙을 보정한다.
- 실제 리팩토링 작업에서 `hexagonal-module-design`을 적용하고 누락된 규칙을 기록한다.
- 설치형 스킬로 승격할 위치와 동기화 방식을 결정한다.
