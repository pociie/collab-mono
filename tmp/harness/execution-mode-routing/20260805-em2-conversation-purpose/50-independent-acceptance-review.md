# EM2 Conversation Purpose Independent Acceptance Review

## Verdict

`PASS` — the bounded-precedence correction satisfies `40-independent-final-review.md` and
all earlier EM2 return conditions. High-confidence anchored decision envelopes now take
precedence over artifact language inside their scope, while identical approval/control words
without an envelope remain ordinary task or communication material. The exact meta,
decision, continuation, agent-configuration, and confirmation regressions all pass.

The implementation remains additive, inactive, immutable, Conversation-owned, and
runtime-independent. EM2 may be accepted as the private purpose/observation slice. This PASS
does not activate Gateway mapping, select a runtime mode, alter policy posture, authorize
workspace access, remove the legacy route, or bypass the plan's EM3/EM4 gates.

## Provenance And Scope

- `execution_mode`: `codex_subagent`
- `executor`: Codex subagent `/root/em1_gateway_review`
- `task_or_agent_ref`: `em2-conversation-purpose-independent-acceptance`
- `base_revision`: `241771ad8444a5e9723f50761f6d9db4a3917c9b`
- `completed_at`: `2026-08-05T22:27:16+09:00`
- reviewed chain:
  - `20-independent-review.md`;
  - `30-independent-re-review.md`;
  - `40-independent-final-review.md`;
  - corrected Conversation source/tests and `10-implementation-report.md`;
  - EM1 frozen ownership and active EM2 plan constraints.
- `files_written`: this acceptance review only
- no Conversation product/test source, Agent Runtime source, Gateway source, package surface,
  or React source was modified by this reviewer
- no commit was created

## Bounded Precedence Acceptance

### Explicit decision envelopes

The new `EXPLICIT_DECISION_ENVELOPES` check is evaluated before meta/artifact
classification. It is limited to:

- leading `yes:` or `no:` with non-empty scope;
- leading Korean approval/rejection performatives with a clause boundary and non-empty
  following scope.

The four exact positive cases from the prior return now pass:

| Input                                       | Result                     |
| ------------------------------------------- | -------------------------- |
| `yes: UI 화면 구현 진행`                    | `workflow_control/approve` |
| `승인합니다. approve 버튼을 구현해주세요`   | `workflow_control/approve` |
| `no: reject 정책 문서화 중단`               | `workflow_control/reject`  |
| `거절합니다. reject 화면을 수정하지 마세요` | `workflow_control/reject`  |

The decision is taken from the anchored envelope rather than control-like words in its scope.
In particular, `no:` remains `reject` even when the scope contains `중단`.

### Plain mention negatives

The three exact negative cases remain non-control tasks:

| Input                         | Result             |
| ----------------------------- | ------------------ |
| `approve 버튼을 구현해줘`     | `task`, no control |
| `승인 문구를 화면에 구현해줘` | `task`, no control |
| `yes 라벨을 화면에 추가해줘`  | `task`, no control |

This confirms that precedence did not restore broad approval-keyword matching. The
meta/artifact guard still governs when no explicit decision envelope exists.

## Earlier Regression Acceptance

Independent compiled-code replay reconfirmed:

- exact meta explanations:
  - `동의 여부를 확인하는 작업이 무엇인지 설명해줘` -> `communication`;
  - `계획대로 작업이 진행되는 구조를 설명해줘` -> `communication`;
- scoped harness decisions:
  - both prior `yes:` examples -> `approve`;
  - `no: 현재 PASS-STOP 유지` -> `reject`;
  - multi-clause Korean approval/rejection examples preserve their first decision;
- continuation:
  - `이어서 작업을 진행해줘` and `이어서 진행해줘` -> `resume`;
  - `continue 문을 구현해줘` remains `task`;
- direct positive controls and imperative plan execution retain their previous meanings.

The exact inputs are present in focused tests; the prior paraphrase coverage gap is closed.

## Agent-Configuration And Confirmation Boundaries

Injected-intent replay passes all required owner boundaries:

| Content and injected intent                                       | Result                     |
| ----------------------------------------------------------------- | -------------------------- |
| configuration mutation + `agent_configuration_requested`          | `task`                     |
| agent-configuration explanation + `agent_configuration_requested` | `communication`            |
| confirmation explanation + `confirmation_requested`               | `communication`            |
| actual `승인할게` act + `confirmation_requested`                  | `workflow_control/approve` |

The intent label alone does not override the explanation guard, while an actual decision act
still wins.

## Architecture And Compatibility Acceptance

### Ownership and runtime independence

- The classifier and its application use cases remain inside Conversation.
- New code imports no Agent Runtime contract.
- Purpose inputs and outputs contain no provider, model, selected agent, topology,
  workstream, tool policy, gate posture, workspace path, or authority decision.
- Runtime availability and structured route material do not change the purpose projection.

### Inactivity and legacy behavior

- `instructionRoutingUseCases()` composes the new decision/observation use cases beside the
  unchanged legacy and governed route use cases.
- Gateway still consumes only the legacy governed route. No effective mode selection,
  workspace policy, or gate behavior changes in EM2.
- `RouteInstructionRequestOutput`, the legacy route use case, `package.json`, and root
  `index.ts` are unchanged.

### Immutability and public-surface nuance

- Purpose decision/evidence and read-model projection/evidence are frozen.
- No mutable collection is newly exposed.
- Existing `inbound` and `read-model` entries intentionally gain additive type/read-model
  contracts. The unchanged root type wildcards make the types root-type-reachable.
- There is no new transport payload, package export-map entry, root facade file change, root
  value export, or Gateway event change.
- Root-facade and package-export-surface fitness checks pass.

## Validation Evidence

| Check                                   | Result                       |
| --------------------------------------- | ---------------------------- |
| focused Conversation tests              | `PASS` — 4 files, 80 tests   |
| full Conversation tests                 | `PASS` — 34 files, 234 tests |
| Conversation typecheck                  | `PASS`                       |
| Conversation lint                       | `PASS`                       |
| isolated build to `/tmp`                | `PASS`                       |
| explicit-envelope positive replay       | `PASS` — 4 exact cases       |
| plain-mention negative replay           | `PASS` — 3 exact cases       |
| all earlier exact semantic regressions  | `PASS`                       |
| agent-configuration/confirmation replay | `PASS`                       |
| root-facade fitness                     | `PASS`                       |
| package-export-surface fitness          | `PASS`                       |
| legacy route/package/root diff check    | `PASS` — unchanged           |
| Runtime dependency search in new slice  | `PASS` — no matches          |

## Residual Risk And Next Boundary

Natural-language coverage remains intentionally bounded. Additional phrase gaps found by
later private shadow evidence must be corrected in Conversation without importing runtime
policy or widening ambiguous input. This ordinary coverage risk does not block the exact
accepted EM2 contract.

EM2 acceptance authorizes only the additive inactive slice. The coordinator must still
complete the independent EM3 decision and the plan's EM4 shadow integration gate before any
Gateway consumer uses this projection. Legacy removal, public payload changes, workspace
authority, and gate-posture changes remain unauthorized.
