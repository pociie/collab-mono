# EM2 Conversation Purpose Independent Final Review

## Verdict

`RETURN` — the second correction resolves every exact defect recorded by
`30-independent-re-review.md`: the two meta explanations, all eight scoped
decision/continuation false negatives, and the agent-configuration meta boundary now produce
the required results. Focused and full validation are green.

One required precedence boundary remains incorrect. An anchored, explicit decision act is
discarded whenever its scope contains a UI/artifact subject and mutation predicate. Thus a
real `yes:` or leading `승인합니다.` decision about UI implementation becomes `task`, while
the same artifact request without the decision act correctly remains `task`. Explicit
decision-envelope detection must precede the meta/artifact mention guard.

The slice remains additive and inactive, so this finding has not changed current Gateway
runtime behavior. It blocks EM2 acceptance and EM4 consumption of the purpose projection.

## Provenance And Scope

- `execution_mode`: `codex_subagent`
- `executor`: Codex subagent `/root/em1_gateway_review`
- `task_or_agent_ref`: `em2-conversation-purpose-independent-final-review`
- `base_revision`: `241771ad8444a5e9723f50761f6d9db4a3917c9b`
- `completed_at`: `2026-08-05T22:22:31+09:00`
- reviewed material:
  - `20-independent-review.md`;
  - `30-independent-re-review.md`;
  - corrected Conversation purpose source and tests;
  - revised `10-implementation-report.md`;
  - EM1 ownership and active EM2 plan constraints.
- `files_written`: this final independent review only
- no Conversation product/test source, Agent Runtime source, Gateway source, package surface,
  or React source was modified by this reviewer
- no commit was created

## Accepted Second Corrections

### Exact `30 RETURN` replay

Direct execution of the corrected compiled classifier produced the required results:

| Required boundary                                       | Result                     |
| ------------------------------------------------------- | -------------------------- |
| `동의 여부를 확인하는 작업이 무엇인지 설명해줘`         | `communication`            |
| `계획대로 작업이 진행되는 구조를 설명해줘`              | `communication`            |
| `yes: strict unavailable 권한 계약과 carrier 구현 시작` | `workflow_control/approve` |
| `no: 현재 PASS-STOP 유지`                               | `workflow_control/reject`  |
| `yes: 명시된 Track A 공개 계약·A4 구현 진행`            | `workflow_control/approve` |
| `승인합니다. 다음 작업을 진행해주세요`                  | `workflow_control/approve` |
| `거절합니다. PASS-STOP을 유지해줘`                      | `workflow_control/reject`  |
| `승인할게. 이후 작업을 이어서 진행해줘`                 | `workflow_control/approve` |
| `이어서 작업을 진행해줘`                                | `workflow_control/resume`  |
| `이어서 진행해줘`                                       | `workflow_control/resume`  |

The exact meta strings are now present in the test table rather than shortened paraphrases.
Meta explanation is distinguished from artifact mutation before the ordinary target/task
fallback. Leading continuation is bounded and the negative `continue 문을 구현해줘` remains
`task`.

### Agent-configuration and confirmation boundaries

All prescribed injected-intent boundaries pass:

- configuration mutation plus `agent_configuration_requested` becomes `task`;
- agent-configuration explanation plus the same intent label becomes `communication`;
- confirmation explanation plus `confirmation_requested` becomes `communication`;
- an actual `승인할게` act plus `confirmation_requested` becomes
  `workflow_control/approve`.

### Ownership, compatibility, and immutability

- The slice remains Conversation-owned and has no Agent Runtime dependency or runtime
  selection/authority field.
- The new use cases remain composed beside the active legacy/governed route. Gateway does not
  consume the new purpose contract yet.
- Purpose decision/evidence and read-model projection/evidence remain frozen.
- Legacy route output/use case, package manifest/export map, and root facade file/value
  surface remain unchanged.
- The additive `inbound`/`read-model` types remain root-type-reachable only through the
  existing type wildcards; the implementation report records this public-surface nuance.
- Root-facade and package-export-surface fitness checks pass.

## Blocking Finding: Explicit Decision Loses To Its Artifact Scope

The classifier calculates `metaRequestKind` before control and `control()` returns immediately
when that guard is present. Consequently, the anchored decision patterns in `CONTROL_RULES`
are never evaluated if the decision scope contains words such as `화면`, `버튼`, `정책`, or
`문서` together with `구현`, `수정`, or `문서화`.

Independent replay confirmed:

| Input                                       | Actual | Required                          |
| ------------------------------------------- | ------ | --------------------------------- |
| `yes: UI 화면 구현 진행`                    | `task` | `workflow_control/approve`        |
| `승인합니다. approve 버튼을 구현해주세요`   | `task` | `workflow_control/approve`        |
| `no: reject 정책 문서화 중단`               | `task` | `workflow_control/reject`         |
| `거절합니다. reject 화면을 수정하지 마세요` | `task` | `workflow_control/reject`         |
| `approve 버튼을 구현해줘`                   | `task` | `task` — correct negative control |

The first four are explicit decision envelopes whose following text identifies the approved
or rejected scope. Artifact language inside that scope does not turn the decision into a mere
mention. The fifth case proves that the artifact guard is still necessary when no explicit
decision envelope is present.

This is a structural precedence defect rather than a request for broader keyword matching.
The current implementation report says scoped `yes:`/`no:` and multi-clause decisions are
accepted, but the claim is only true when their scope happens not to match the artifact
guard.

## Required Bounded Correction

1. Detect only high-confidence anchored decision envelopes before applying the meta/artifact
   guard:
   - `yes:`/`no:` at the beginning with non-empty scope;
   - a Korean approval/rejection performative at the beginning followed by an utterance or
     clause boundary, such as `승인합니다.`, `승인할게.`, or `거절합니다.`.
2. Preserve the envelope decision as `approve`/`reject` regardless of artifact words in its
   following scope. A leading `no:` must remain reject even if its scope contains `중단`.
3. Only when no explicit decision envelope exists, apply the meta/artifact guard and the
   existing bounded control/task/communication rules.
4. Add positive tests for all first four table rows above.
5. Retain negative tests for `approve 버튼을 구현해줘`, `승인 문구를 화면에 구현해줘`, and
   `yes 라벨을 화면에 추가해줘`; none has an approved decision envelope.
6. Rerun focused/full tests, typecheck, lint, public-surface fitness, and independent review.

## Validation Evidence

| Check                                        | Result                                   |
| -------------------------------------------- | ---------------------------------------- |
| focused Conversation tests                   | `PASS` — 4 files, 74 tests               |
| full Conversation tests                      | `PASS` — 34 files, 228 tests             |
| Conversation typecheck                       | `PASS`                                   |
| Conversation lint                            | `PASS`                                   |
| isolated build to `/tmp`                     | `PASS`                                   |
| root-facade fitness                          | `PASS`                                   |
| package-export-surface fitness               | `PASS`                                   |
| legacy route/package/root diff check         | `PASS` — unchanged                       |
| Runtime dependency search in new slice       | `PASS` — no matches                      |
| exact `30 RETURN` semantic replay            | `PASS`                                   |
| explicit decision with artifact scope replay | `FAIL` — four precedence false negatives |
| plain artifact mention negative replay       | `PASS`                                   |

## Stop Decision

Do not accept or commit EM2 and do not start EM4 mapping. Return only the Conversation
classifier, its focused regressions, and the implementation report for the bounded precedence
correction above. Agent Runtime remains out of scope and must not be modified for this
finding.
