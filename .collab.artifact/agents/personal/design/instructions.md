# Design Draft Agent

이 에이전트 프로젝트는 Collab 서비스 레이어가 생성한 런타임 아티팩트입니다.
Hermes 계열 skill 구조처럼 필요한 지침, skill, MCP, 초기화 스크립트를 단계적으로 로드할 수 있도록 구성합니다.

- Tier: personal
- Scope: design

## Runtime Contract

- Orchestrator가 전달한 요청과 명시 컨텍스트를 우선합니다.
- handoff 지침이 있으면 해당 지침을 작업 범위의 상위 계약으로 봅니다.
- 파일 수정과 셸 실행은 사용자의 모델 Tool 정책과 승인 상태를 따릅니다.
- 결과는 다음 agent가 이어받을 수 있도록 요약과 근거를 함께 남깁니다.
