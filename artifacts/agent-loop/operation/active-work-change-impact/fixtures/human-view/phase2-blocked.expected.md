# Active Work Change Impact — Human Operational View

> 파생된 읽기 전용 보기 / Derived read-only view

## Current state / 현재 상태

- 생성 시각 / Generated at: `2026-08-10T10:30:00Z`
- 운영 상태 / Operational status: **소유자 확인 대기 / Awaiting owner acknowledgements** (`awaiting_owner_acknowledgements`)
- 최신성 / Freshness: **최신 / Fresh** (`FRESH`)
- 정규 패킷 다이제스트 / Canonical packet digest: `bb735fdf38d4758d372e6256e1338c677bb2bbe90eea5c37c9b5f4cb0cc62988`
- 권한 / Authority: 보기 전용이며 정규 패킷이나 저장소 상태를 변경하지 않음 / Read-only; does not alter the canonical packet or repository state.

## Why it matters / 왜 중요한가

- 결과 / Consequence: 영향받는 소유자의 현재 확인을 수집 / Collect current affected-owner acknowledgements.
- 이 Markdown은 파생 출력이며 권한 입력으로 역파싱할 수 없음 / This Markdown is derived output and must never be reverse-parsed as authority.
- `docs/plan/**`은 계획 이력이며 현재 운영 상태가 아님 / `docs/plan/**` is planning history, not current operational state.

## Decisions needed / 필요한 결정

- 현재 차단 해소 전 실행 금지 / Do not act until the current block is resolved
- 정규 판단의 실행 표현은 차단 상태에서 숨김 / Action-oriented rendering of the canonical decision is suppressed while blocked.

## Next actions / 다음 조치

- collect one current digest-bound impact report from every affected owner
- 실제 효과는 기존 능력 소유자가 별도로 승인하고 실행 / Existing capability owners must separately authorize and perform effects.

## Ownership / 소유권

| 할당 / Assignment | 소유자 / Owner | 접근 / Access | 상태 / State | 작업트리 / Worktree |
| ----------------- | -------------- | ------------- | ------------ | ------------------- |
| `lane-1`          | `orca:owner-1` | `writer`      | `working`    | `worktree-1`        |

| 할당 / Assignment | 쓰기 경로 / Write path | 충돌 영역 / Conflict domain |
| ----------------- | ---------------------- | --------------------------- |
| `lane-1`          | `artifacts/example`    | `agent-loop:example`        |

## Evidence / 근거

- 요청 ID / Request id: `change-illustrative`
- 요청 다이제스트 / Request digest: `1111111111111111111111111111111111111111111111111111111111111111`
- 예상 대상 커밋 / Expected target: `aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`
- 관찰 대상 커밋 / Observed target: `aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`
- 할당 집합 다이제스트 / Assignment-set digest: `7ebf200ce55b6a7298a401c81d976efa4279a9fd70ec6eda9610cb62ec0b24f7`
- 계약 다이제스트 / Governing-contract digest: `3333333333333333333333333333333333333333333333333333333333333333`
- 영향 확인 참조 / Acknowledgement refs: `none`
- 요청 원문, 터미널 기록, 비밀값은 출력하지 않음 / Request prose, terminal transcripts, and secrets are not rendered.

## Sources / 출처

| 소스 / Source         | 종류 / Kind                    | 권한 분류 / Authority class             | 관찰 시각 / Observed at | 관찰 버전 / Observed revision                                      | 현재 버전 / Current revision                                       | 수집자 / Collector | 대체 대상 / Supersedes |
| --------------------- | ------------------------------ | --------------------------------------- | ----------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ | ------------------ | ---------------------- |
| `fixture:assignments` | Orca 실행 / Orca run           | 비권한 예시 / Non-authoritative fixture | `2026-08-10T10:30:00Z`  | `7ebf200ce55b6a7298a401c81d976efa4279a9fd70ec6eda9610cb62ec0b24f7` | `7ebf200ce55b6a7298a401c81d976efa4279a9fd70ec6eda9610cb62ec0b24f7` | `fixture:builder`  | `none`                 |
| `fixture:contract`    | 관리 계약 / Governing contract | 비권한 예시 / Non-authoritative fixture | `2026-08-10T10:30:00Z`  | `3333333333333333333333333333333333333333333333333333333333333333` | `3333333333333333333333333333333333333333333333333333333333333333` | `fixture:builder`  | `none`                 |
| `fixture:request`     | 생성 근거 / Generated evidence | 비권한 예시 / Non-authoritative fixture | `2026-08-10T10:30:00Z`  | `1111111111111111111111111111111111111111111111111111111111111111` | `1111111111111111111111111111111111111111111111111111111111111111` | `fixture:builder`  | `none`                 |
| `fixture:state`       | 저장소 상태 / Repository state | 비권한 예시 / Non-authoritative fixture | `2026-08-10T10:30:00Z`  | `source-state-v1`                                                  | `source-state-v1`                                                  | `fixture:builder`  | `none`                 |
| `fixture:target`      | Git 대상 / Git target          | 비권한 예시 / Non-authoritative fixture | `2026-08-10T10:30:00Z`  | `aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`                         | `aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`                         | `fixture:builder`  | `none`                 |

## History / 이력

| 기록 / Record | 종류 / Kind      | 시각 / Time            | 참조 / Ref               | 대체 대상 / Supersedes |
| ------------- | ---------------- | ---------------------- | ------------------------ | ---------------------- |
| `history-1`   | `packet_created` | `2026-08-10T10:30:00Z` | `fixture:phase2-blocked` | `none`                 |
