# EM2 Conversation Purpose Independent Re-review

## Verdict

`RETURN` — the correction successfully removes the original keyword-to-control false
positives and preserves the tested direct control pairs, but it does not satisfy the exact
seven-case return contract. Two exact meta-level explanation requests still become `task`
instead of the required conservative `communication` result. The narrowed direct-action
patterns also introduce false negatives for scoped `yes:`/`no:` decision packets,
multi-clause decisions, and natural continuation commands used by the existing harness
workflow.

The slice remains additive and inactive, so current Gateway runtime behavior has not changed.
The purpose contract itself is not ready for acceptance or EM4 shadow consumption.

## Provenance And Scope

- `execution_mode`: `codex_subagent`
- `executor`: Codex subagent `/root/em1_gateway_review`
- `task_or_agent_ref`: `em2-conversation-purpose-independent-re-review`
- `base_revision`: `241771ad8444a5e9723f50761f6d9db4a3917c9b`
- `completed_at`: `2026-08-05T22:15:06+09:00`
- compared material:
  - `20-independent-review.md` and its exact reproduction/required-correction matrix;
  - the corrected Conversation purpose source and tests;
  - the revised `10-implementation-report.md`;
  - frozen EM1 owner contract and active EM2 plan constraints.
- `files_written`: this re-review only
- no Conversation product source, Agent Runtime source, Gateway source, package surface, or
  test source was modified by this reviewer
- no commit was created

## Accepted Corrections

### Keyword mention no longer becomes workflow control

The corrected classifier no longer turns the original mentioned `approve`, rejection,
`status`, `retry`, or `continue` words into control acts. Direct execution of the exact seven
inputs confirmed that all now return `control: undefined`, and the plan-explanation input no
longer returns `loop`.

The six direct control pairs and imperative planned-loop pair also retain their expected
results:

| Input                         | Result                            |
| ----------------------------- | --------------------------------- |
| `승인할게`                    | `workflow_control/approve`        |
| `거절합니다`                  | `workflow_control/reject`         |
| `현재 작업을 취소해줘`        | `workflow_control/cancel`         |
| `현재 작업 상태를 알려줘`     | `workflow_control/inspect_status` |
| `실패한 작업을 재시도해줘`    | `workflow_control/recover`        |
| `이전 작업을 이어서 진행해줘` | `workflow_control/resume`         |
| `계획대로 작업을 진행해줘`    | `loop`                            |

### Intent boundaries

The requested injected-intent boundaries pass:

- `agent_configuration_requested` plus `에이전트 설정을 변경해줘` becomes bounded `task`,
  not workflow control;
- `confirmation_requested` plus `승인 여부가 필요한지 설명해줘` becomes
  `communication`, not workflow control;
- `confirmation_requested` plus the actual act `승인할게` still becomes
  `workflow_control/approve`.

The broad `agent_configuration_requested -> task` mapping nevertheless shares the meta-level
risk described below: when injected for `에이전트 설정이 무엇인지 설명해줘`, it returns
`task`. The classification must use requested action meaning as well as the intent label.

### Ownership, inactivity, compatibility, and immutability

- The new slice remains Conversation-owned and imports no Agent Runtime contract.
- It exposes no provider, model, selected-agent, topology, workstream, tool, gate posture,
  workspace path, or authority decision.
- The purpose and observation use cases remain composed beside, but do not replace or alter,
  the current legacy and governed route use cases.
- Gateway still consumes the legacy governed route; no effective mode or policy behavior is
  activated.
- The purpose decision, evidence, read-model projection, and projected evidence remain
  frozen.
- `RouteInstructionRequestOutput`, the legacy route use case, `package.json`, and root
  `index.ts` remain unchanged. Root and export-surface fitness pass.
- The revised report now accurately records the additive `inbound`/`read-model` type surface
  and root type reachability without claiming a transport, export-map, root-file, or root
  value-export change.

## Blocking Finding 1: The Exact Meta Cases Still Elevate To Task

The new meta/artifact guard only prevents control and loop selection. The guarded input then
continues through `hasConcreteTarget` and task-intent checks. Existing signal analysis treats
the word `작업` as a workspace target, so the two exact return examples still elevate:

| Exact input from the return report              | Corrected actual result | Required result | Evidence causing concern                                                              |
| ----------------------------------------------- | ----------------------- | --------------- | ------------------------------------------------------------------------------------- |
| `동의 여부를 확인하는 작업이 무엇인지 설명해줘` | `task`                  | `communication` | `intent:confirmation_requested`, `purpose_guard:meta_or_artifact`, `target:workspace` |
| `계획대로 작업이 진행되는 구조를 설명해줘`      | `task`                  | `communication` | `intent:reply_requested`, `purpose_guard:meta_or_artifact`, `target:workspace`        |

Both are requests to explain a concept, not to execute or mutate a workspace task. Mapping
them to `task` can later raise the mode from the plan's `communication` fallback to
`single_task`. This remains an intensity elevation prohibited by EM1 even though the
`workflow_control` and `loop` false positives were removed.

The corrected test matrix does not execute these exact strings. It substitutes `동의 여부를
설명해줘` and `계획대로 진행하는 구조를 설명해줘`, which omit the `작업` token that
triggers the false positive. Therefore the implementation report's statement that the seven
reproduced false positives are covered is not accurate.

Required correction:

1. Separate meta explanation/analysis predicates from artifact mutation predicates.
2. A guarded explanation of `작업`, plan structure, approval meaning, or agent configuration
   must remain `communication` unless a separate concrete execution act exists.
3. A guarded `구현`/`작성`/`수정` request such as `approve 버튼을 구현해줘` must continue to
   `task`.
4. Add the exact two strings above to the test table; do not replace them with shortened
   paraphrases.

## Blocking Finding 2: Actual Decisions And Continuations Are Missed

The anchored patterns accept isolated keywords and a small set of single-clause forms, but
the current harness approval workflow uses scoped decision-packet replies and continuation
phrasing. Independent execution reproduced:

| Input                                                   | Actual result   | Required control meaning |
| ------------------------------------------------------- | --------------- | ------------------------ |
| `yes: strict unavailable 권한 계약과 carrier 구현 시작` | `communication` | `approve`                |
| `no: 현재 PASS-STOP 유지`                               | `communication` | `reject`                 |
| `yes: 명시된 Track A 공개 계약·A4 구현 진행`            | `communication` | `approve`                |
| `승인합니다. 다음 작업을 진행해주세요`                  | `task`          | `approve`                |
| `거절합니다. PASS-STOP을 유지해줘`                      | `communication` | `reject`                 |
| `승인할게. 이후 작업을 이어서 진행해줘`                 | `task`          | `approve`                |
| `이어서 작업을 진행해줘`                                | `task`          | `resume`                 |
| `이어서 진행해줘`                                       | `communication` | `resume`                 |

These are not speculative synonyms: scoped `yes:`/`no:` decision packets and “이어서 작업을
진행” are the interaction forms this harness plan already uses to settle explicit user
decisions and continue work. Missing them risks losing existing approval/continuation
behavior when EM4 begins consuming the purpose projection.

Required correction:

1. Accept an anchored `yes:` or `no:` prefix followed by bounded decision scope as an
   approve/reject act while retaining the meta/artifact guard.
2. Accept an anchored direct performative followed by a separate continuation/stop clause,
   preserving the first explicit decision (`승인합니다. …`, `거절합니다. …`).
3. Recognize an unambiguous leading `이어서`/`계속`/`재개` continuation request, preferably
   using available task/run correlation when supplied; do not revive raw keyword matching
   inside code or artifact requests.
4. Add positive regressions for every row above and retain `continue 문을 구현해줘` as a
   negative regression.

## Validation Evidence

| Check                                            | Result                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| focused Conversation tests                       | `PASS` — 4 files, 65 tests                                         |
| full Conversation tests                          | `PASS` — 34 files, 219 tests                                       |
| Conversation typecheck                           | `PASS`                                                             |
| Conversation lint                                | `PASS`                                                             |
| isolated build to `/tmp`                         | `PASS`                                                             |
| root-facade fitness                              | `PASS`                                                             |
| package-export-surface fitness                   | `PASS`                                                             |
| legacy route/package/root diff check             | `PASS` — unchanged                                                 |
| exact seven-case semantic replay                 | `FAIL` — two meta explanations still return `task`                 |
| scoped decision/continuation replay              | `FAIL` — eight false negatives reproduced                          |
| agent-configuration/confirmation boundary replay | `PASS` for prescribed cases; one meta agent-config risk reproduced |

## Stop Decision

Do not accept or commit EM2 and do not start EM4 mapping from this contract. Return only the
Conversation classifier/tests/report for the bounded corrections above. Agent Runtime remains
out of scope and does not need modification for this finding.
