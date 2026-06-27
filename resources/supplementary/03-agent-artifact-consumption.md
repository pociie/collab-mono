# 03. Gateway가 compiled team 프로필을 agent claim에 소비 (Phase 5)

## 정정된 현황

Phase 5의 **artifact 작성은 이미 구현**되어 있다. 미완은 **gateway가 그 compiled 결과를 실제로 소비**하는 부분이다.

- 작성(완료): `apps/services/team-api/store/agent-runtime-profile-artifact.adapter.ts`
  - `writeUserProfile(settings)`가 호출되면 `.collab.artifact/agents/personal/active-profile.json` +
    per-agent `agents/{personal|team}/{id}/{agent.json,instructions.md,skills/manifest.json,mcps/manifest.json,scripts/init.mjs}` +
    `manifest.json`을 작성한다(personal·team 둘 다).
  - 트리거: `apps/services/team-api/store/personal-settings.service.ts:104,139` — 개인 설정 저장 시 `writeUserProfile` 호출.
  - 디스크에 `.collab.artifact/agents/`가 없던 이유 = 이 환경에서 설정 저장이 일어나지 않은 것뿐(코드 갭 아님).

- 소비(미완): chat gateway는
  - 개인 런타임 프로필만 읽음: `readAgentRuntimeProfile()` → `agents/personal/active-profile.json`
    (`apps/services/chat-gateway/chat.gateway.ts:1188-1197`). manifest의 `agentProfile` 요약에만 사용.
  - **팀 agent claim/instructions/skills/mcps는 여전히 HTTP `fetchTeamModelSettings`**로 가져옴
    (`chat.gateway.ts:1651,2147`, `ai/team-settings-client.ts`). 즉 compiled team artifact를 읽지 않음.
  - 상위 문서 Phase 5 완료 기준 "Chat Gateway는 compiled profile을 읽어 agent claim에 사용한다"가 **부분 미충족**.

## 목표

gateway의 agent claim/manifest가 **compiled team agent artifact**(`.collab.artifact/agents/team/{id}/`)를
읽어 instructions/skills/mcps/init script를 채우게 한다(HTTP team-settings는 fallback/모델 인증용으로 유지 가능).

## 진행 방법

1. **결정 필요(상의)**: 서버 gateway가 로컬 `.collab.artifact`를 읽는 게 토폴로지상 맞는가?
   - 세션 저장소 메모리(`collab-session-store-architecture.md`)에 따르면 **chat은 서버, agent 모듈은 로컬**.
   - compiled artifact는 로컬(`.collab.artifact`)에 있음. 현재 gateway가 로컬에서 도므로 직접 읽기가 동작하나,
     배포 분리 시엔 team artifact도 transport/서비스 경유가 맞을 수 있음 → **착수 전 토폴로지 확인**.
2. team artifact 리더 추가(현 단계, 로컬 직접 읽기):
   - `readTeamAgentArtifacts(teamId?)`: `agents/team/manifest.json` + 각 `agents/team/{id}/agent.json`·`instructions.md`·
     `skills/manifest.json`·`mcps/manifest.json` 파싱 → `CollabAgentEntryDto[]` 유사 구조로 변환.
3. `selectRuntimeAgentClaim`/`createManifestSnapshot`이 compiled artifact 결과를 우선 사용하고,
   없으면 `fetchTeamModelSettings` fallback.
4. manifest의 skills/mcps/initScripts를 artifact 기반 실제 값으로 채움(현재는 team-settings name만).

## 참조 파일

- artifact 작성: `apps/services/team-api/store/agent-runtime-profile-artifact.adapter.ts`
- 트리거: `apps/services/team-api/store/personal-settings.service.ts`
- gateway 소비: `apps/services/chat-gateway/chat.gateway.ts` (`readAgentRuntimeProfile`, `selectRuntimeAgentClaim`, `createManifestSnapshot`)
- HTTP fallback: `apps/services/chat-gateway/ai/team-settings-client.ts`
- 런타임 프로필 타입: `features/agent-runtime/application/runtime-agent-profile.ts` (`AgentRuntimeUserProfile`, `AgentRuntimeArtifactManifest`)
- 구조 규약: `resources/plan/context-engineering.md` §4.3

## 완료 기준

- gateway가 compiled team agent artifact의 instructions/skills/mcps/init를 claim·manifest에 반영한다.
- 경로에 `userId`가 없다(§4.3). artifact가 없으면 HTTP fallback으로 무중단 동작.

## 주의

- **토폴로지 상의 우선** — 서버가 로컬 artifact를 직접 읽는 게 임시인지 영구인지 확정.
- 표시 보존: WorkflowAgentPanel의 skills/mcps pill은 기존 렌더 그대로(데이터 출처만 교체).
