# External Tool Context 계획 수행 및 수용 상태

## 결론

현재 선택된 consumer roadmap의 Phase 1~3에서 작성자가 수행할 수 있는 구현,
자동 검증과 bounded read-only pilot은 모두 끝났다. candidate 상태는
`ready-for-independent-review`다. 계획이 요구하는 마지막 acceptance는 작성자와
분리된 Draft PR reviewer가 exact candidate를 `accepted` 또는 `revise`로 판정해야
한다. 이 문서는 그 결정을 대신하지 않는다.

## 기준과 상태 의미

- 기준 branch: `judangs/runtime-context-admission-phase31`.
- base commit: `b7fe8c15aca1ebba58beede03af9fdfa1084f421`.
- L1 implementation commit: `9c8520ca0833abe589a99730865a0cbc8d87b85e`.
- pilot 전 settlement commit: `0445579af5a8dabe6d341a9e10bcd7cd169732c9`.
- final candidate: Draft PR head가 고정하는 commit/diff.
- `implemented`: owned artifact가 작성됨.
- `verified`: 자동/수동 bounded validation이 통과함.
- `accepted`: 독립 reviewer의 exact-candidate 결정이 있음.

작업 중인 branch 이름이나 plan 표만으로 phase가 전이되지 않는다. 이 보고서는
immutable 계획 문서 밖의 dated 상태 기록이며, PR review가 최종 독립 gate다.

## Phase별 수행 결과

| Phase                                          | 계획 outcome                                       | 구현 증거                                                                             | 검증 증거                                                                         | 현재 상태                                   | 남은 gate                                        |
| ---------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------ |
| 1. capability knowledge and gap taxonomy       | Orca/Git/GitHub profiles와 gap procedure           | indexed reusable profiles/procedure, source/freshness/non-authority                   | artifact knowledge fitness, source/link/privacy review                            | `implemented-and-verified`                  | exact PR candidate independent review            |
| 2. portable context contract and composition   | schema/checker/tests/example/reference             | `external-tool-context/v1`, semantic checker, adversarial fixtures, project reference | JSON/Ajv, 9 new cases, 4 regression cases, reference fitness                      | `implemented-and-verified`                  | exact PR candidate independent review            |
| 3. pre-route adoption and bounded verification | workflow routing, read-only pilot, feedback/report | workflow/governance hook, sanitized pilot context/report, solution ledger             | settlement allow-current-writer, checker, owner-axis comparison, no-effect review | `implemented-and-verified-with-limitations` | reviewer accepts pilot limitations and candidate |

## Phase 1 상세 판정

Phase 1은 capability availability, authority, target과 outcome을 분리한다. Tool
profile은 stable semantics와 dated installed observation을 구분하고, 공식 자료가
없을 때 gap을 unknown/limitation/block로 보존한다. Knowledge index에서 stable ID와
retrieval cue로 발견할 수 있다.

다음 사항은 의도적으로 Phase 1 완료 조건 밖이다.

- 모든 future Orca/Git/GitHub version의 호환성;
- current account/repository permission;
- product 내부 atomicity/idempotency/acknowledgement;
- runtime-private target과 credential 저장.

## Phase 2 상세 판정

Phase 2는 portable evidence의 최소 계약을 machine-checkable하게 만들었다. Required
capability coverage, four source classes, freshness, mutation exact target, provider
reread, gap disposition, blocking unknown, privacy와 `authorityEffect=none`이 의미
검사 대상이다. 정상 예제는 통과하고 의도적인 누락/유출 fixture는 해당 이유로
거부된다.

Schema validation 환경의 date-time format annotation 경고는 semantic checker의
timezone-aware parsing으로 보완된다. production enforcement나 실제 evidence의
진실성은 이 checker가 증명하지 않는다는 제한을 유지한다.

## Phase 3 상세 판정

Pilot은 read-only repository/worktree/provider-read objective를 사용했다. Orca는
managed runtime/worktree facts, Git은 HEAD/tree/status, GitHub는 hosted repository와
auth/provider facts를 공급했다. Portable record에는 로컬 절대 경로, credential,
runtime/terminal handle, raw provider payload를 저장하지 않았다.

두 항목은 non-blocking limitation으로 남았다.

1. Orca public surface에서 compare-and-start atomicity/durable acknowledgement가
   입증되지 않았다. Pilot이 읽기 전용이므로 요구 capability가 아니었다.
2. connected GitHub app의 성공 receipt가 상세 repo payload를 반환하지 않았다.
   동일한 read fact는 GitHub CLI와 Git remote에서 교차 확인했지만 app surface의
   상세 payload 기능은 입증하지 않았다.

따라서 readiness는 `ready_with_limitations`이며 mutation/product guarantee로
확장할 수 없다.

## 독립 Reviewer 체크리스트

Reviewer는 PR head에서 다음을 확인한다.

1. P-TOOL-001~010이 solution traceability 표의 변경/검증/잔여 위험과 일치한다.
2. consumer scope가 product-source blocker를 제거하되 product guarantee를
   해결했다고 과장하지 않는다.
3. example과 pilot context가 checker를 통과하고 adversarial fixtures가 의도대로
   실패한다.
4. knowledge/reference index, relative links, formatting과 fitness가 통과한다.
5. workflow routing이 evidence requirement만 추가하며 mutation authority를
   만들지 않는다.
6. pilot이 read-only이며 private locator/credential/handle/raw output을 영속화하지
   않았다.
7. 후속 L2~L7 선택지가 현재 plan의 자동 successor로 오해되지 않는다.

Reviewer decision은 다음 중 하나다.

- `accepted`: exact PR candidate가 current plan completion contract를 만족함;
- `revise`: 파일/문제 ID/실패 fingerprint와 요구 evidence를 명시함;
- `blocked`: 외부 상태 없이는 판정할 수 없는 exact blocker와 owner를 명시함.

## 통합 및 Rollback 경계

Draft PR은 dirty shared checkout에 직접 복사하는 대신 isolated branch를 GitHub
review/integration boundary로 전달한다. Base, remote와 PR target은 Git/ GitHub에서
명시적으로 확인하며 Orca lineage로 추론하지 않는다.

Review가 reject되면 workflow의 active routing은 제거하거나 수정할 수 있지만,
dated observations, gap/unknown, fixtures, pilot evidence와 보고 이력은 보존한다.
어떤 rollback도 external item, credential, terminal 또는 worktree 삭제 권한을
부여하지 않는다.
