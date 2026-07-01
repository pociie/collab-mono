# Skill Review Checklist

이 체크리스트는 새 스킬을 만들거나 기존 스킬을 수정하기 전에 사용한다. 목표는 스킬을 더 길게 만드는 것이 아니라, 다음 작업에서 더 정확하게 행동하도록 만드는 것이다.

## 1. Trigger Review

- `description`만 읽어도 언제 사용할지 분명한가?
- 너무 넓은 요청에 발동하지 않도록 범위가 제한되어 있는가?
- 사용자가 실제로 말할 법한 요청 표현과 맞는가?
- 비슷한 스킬과 발동 조건이 겹치지 않는가?

## 2. Scope Review

- 한 번만 필요한 프로젝트 계획이 스킬에 들어가지 않았는가?
- 특정 파일, 특정 모듈, 특정 migration 이력이 범용 원칙처럼 들어가지 않았는가?
- 현재 도구나 라이브러리 버전에 과하게 묶여 있지 않은가?
- 스킬 하나가 너무 많은 종류의 작업을 담당하지 않는가?

## 3. Actionability Review

- 읽고 나면 실제 작업 순서가 달라지는가?
- 금지해야 할 안티패턴이 명확한가?
- 좋은 결과와 나쁜 결과를 가르는 판단 기준이 있는가?
- 추상 원칙만 있고 실행 절차가 없는 상태는 아닌가?

## 4. Context Review

- 본문이 작업 중 바로 필요한 내용만 담고 있는가?
- 긴 배경 설명은 reference나 plan 문서로 분리할 수 있는가?
- 예시는 최소한으로 유지되어 있는가?
- 같은 문장이 다른 스킬이나 guideline과 중복되지 않는가?

## 5. Validation Review

- 스킬 적용 결과를 확인할 방법이 있는가?
- 명령, 테스트, import check, review checklist, 산출물 검토 기준 중 하나 이상이 있는가?
- 실패했을 때 어떤 정보를 기록해야 하는지 알 수 있는가?
- 새 규칙이 기존 작업을 불필요하게 막지 않는가?

## 6. Progressive Disclosure Review

- `SKILL.md`에 반드시 있어야 할 핵심만 남았는가?
- 세부 패턴은 `references/` 또는 별도 guideline으로 분리할 수 있는가?
- 스크립트로 검증할 수 있는 반복 작업은 `scripts/` 후보로 볼 수 있는가?
- 설치형 스킬로 승격할 때 필요한 파일만 포함되어 있는가?

## 7. Promotion Review

스킬을 `draft`에서 `active` 또는 `installed`로 승격하기 전에 다음 질문에 답한다.

- 실제 작업에서 최소 한 번 이상 사용했는가?
- 스킬 때문에 결과가 더 좋아졌다는 근거가 있는가?
- 불필요하게 발동한 사례가 없는가?
- 누락된 발동 사례가 없는가?
- 본문이 500줄 이하이고, 핵심 규칙을 빠르게 스캔할 수 있는가?
- 레지스트리에 상태와 다음 점검 기준이 기록되어 있는가?

## 변경 기록 양식

```text
Date:
Skill:
Change type: trigger | workflow | validation | scope | wording | deprecation
Reason:
Observed failure or repeated need:
Change summary:
Verification:
Next watch item:
```
