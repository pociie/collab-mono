# EM2 Conversation Purpose Independent Review

## Verdict

`RETURN` — the slice is correctly bounded, additive, inactive, runtime-independent, and
immutable, but its control and continuation heuristics do not distinguish an explicit
workflow-control act from a request that merely mentions the same word. Those false
positives elevate ordinary explanation or implementation requests to `workflow_control`.
The planned-loop matcher also elevates a meta-level explanation request to `loop`.

This contradicts the frozen EM1 rule that ambiguous purpose must not elevate runtime
intensity. The defect is in the new inactive purpose contract, so it must be corrected before
EM2 is accepted or used by EM4 shadow mapping.

## Provenance And Scope

- `execution_mode`: `codex_subagent`
- `executor`: Codex subagent `/root/em1_gateway_review`
- `task_or_agent_ref`: `em2-conversation-purpose-independent-review`
- `base_revision`: `241771ad8444a5e9723f50761f6d9db4a3917c9b`
- `completed_at`: `2026-08-05T22:00:47+09:00`
- reviewed authority:
  - `../20260805-em1-owner-contract/80-owner-contract-fan-in.md`;
  - the active execution-mode-routing plan, especially EM2 and mode-selection rules;
  - `10-implementation-report.md`;
  - the uncommitted Conversation source and tests.
- `files_written`: this independent review only
- no Conversation product source, Agent Runtime source, package manifest, export map, root
  facade, Gateway consumer, or React source was modified by this reviewer
- no commit was created

## Accepted Findings

### Ownership and runtime independence

The new domain and application code remains Conversation-owned. It imports no Agent Runtime
contract and does not expose provider, model, selected agent, topology, workstream, tool
policy, gate posture, workspace path, or authority. The standalone use case derives purpose
from content analysis, while the observation use case derives it from the existing legacy
route's Conversation-owned `signalProfile` and `intent`. Runtime availability fields and
structured runtime judgement do not become purpose inputs.

### Additive and inactive composition

`instructionRoutingUseCases()` constructs the new decision and observation use cases beside
the unchanged legacy and governed route use cases. Current Gateway consumption still uses the
legacy governed route; no effective mode, runtime, workspace, or gate behavior is activated by
this slice.

### Compatibility and public surfaces

- `RouteInstructionRequestOutput`, its use case, `package.json`, and the package root
  `index.ts` are unchanged.
- Root-facade and package-export-surface fitness checks pass.
- The new types/functions are intentionally added through the existing `inbound` and
  `read-model` entries. Because the unchanged root uses `export type *` for those entries,
  the new types are also root-type-reachable. This is an additive type-surface effect, not a
  new public transport payload, export-map entry, or root value export. The implementation
  report should describe that distinction rather than broadly implying no public surface
  changed.
- No legacy routing output was deleted, rewritten, or made conditional.

### Immutability

The purpose decision, its evidence array, the read-model projection, and the projected
evidence array are frozen. No new mutable collection is exposed by the reviewed contract.

## Blocking Finding: Mentioned Control Words Become Control Acts

`CONTROL_RULES` uses unanchored keyword patterns and evaluates control before loop and task.
The continuation fallback likewise treats any detected continuation phrase as `resume`.
Consequently, a word that is the subject of an explanation, UI implementation, or policy
documentation request becomes a workflow-control command.

An independent execution of the compiled classifier produced:

| Input                                           | Actual purpose     | Actual control   | Expected conservative meaning |
| ----------------------------------------------- | ------------------ | ---------------- | ----------------------------- |
| `동의 여부를 확인하는 작업이 무엇인지 설명해줘` | `workflow_control` | `approve`        | `communication`               |
| `approve 버튼을 구현해줘`                       | `workflow_control` | `approve`        | `task`                        |
| `거절 정책을 설명해줘`                          | `workflow_control` | `reject`         | `communication`               |
| `status 화면을 구현해줘`                        | `workflow_control` | `inspect_status` | `task`                        |
| `retry 정책을 문서로 작성해줘`                  | `workflow_control` | `recover`        | `task`                        |
| `continue 문을 구현해줘`                        | `workflow_control` | `resume`         | `task`                        |
| `계획대로 작업이 진행되는 구조를 설명해줘`      | `loop`             | none             | `communication`               |

The first, third, and seventh cases are direct violations of the implementation report's
claim that ambiguous material falls to `communication`. The task cases also demonstrate that
control precedence can discard a concrete requested deliverable. If EM4 mapped these results,
ordinary meta-level requests could be bound to the wrong execution mode or workflow-control
path even though the prompt did not make that control decision.

The current focused tests cover positive control, continuation, task, loop, and
communication examples, but contain no negative examples in which a control/continuation
keyword is quoted, explained, documented, or implemented. The positive test suite therefore
does not protect the semantic boundary required by EM1.

## Required Corrections

1. Recognize approval, rejection, and cancellation only when syntax and classified intent
   show an actual user decision or direct control command. A bare keyword occurrence inside a
   larger explanation or implementation request is insufficient.
2. Recognize recovery and status inspection only as direct workflow requests, not as UI,
   policy, documentation, or code subjects.
3. Require explicit continuation intent tied to a prior task/run before returning `resume`;
   raw `continue`/`이어` wording inside another requested artifact must not win over task
   meaning.
4. Narrow planned-loop matching so a request to explain a plan-following structure remains
   `communication`, while an imperative request to execute the plan remains `loop`.
5. Add negative tests for every reproduced case above, alongside retained positive tests for
   actual `approve`, `reject`, `cancel`, `recover`, `inspect_status`, `resume`, and plan
   execution commands.
6. Rerun package-focused tests, full Conversation tests, typecheck, lint, public-surface
   fitness, and a fresh independent review.

### Minimum action/meta disambiguation contract

The correction does not require a broad natural-language system. At minimum, control may win
only when one of these bounded conditions holds:

- the normalized utterance is an exact short decision such as `yes`, `no`, `approve`,
  `reject`, or its accepted Korean equivalent;
- the utterance contains an anchored direct performative or imperative such as `승인할게`,
  `승인해줘`, `거절합니다`, `작업을 중단해줘`, `현재 상태를 알려줘`, or
  `실패한 작업을 재시도해줘`;
- a trusted Conversation-owned intent/continuation signal already identifies that direct
  action and does not come solely from the same unbounded keyword occurrence.

Before giving control precedence, a meta/task guard must reject the control interpretation
when the token modifies or names an artifact/concept such as `버튼`, `화면`, `정책`, `문서`,
`코드`, `문`, `의미`, or `여부`, and the requested predicate is explanation, analysis,
implementation, or documentation. Rejection by this guard does not discard the request; it
continues through loop/task/communication classification. The same guard applies to English
keywords and quoted/code-form tokens. A continuation control additionally needs explicit
prior-run/task correlation or an unambiguous direct continuation request; lexical presence
alone is insufficient.

Required negative tests include the seven reproduced inputs and these boundary pairs:

| Direct action, must remain control | Meta/task mention, must not be control |
| ---------------------------------- | -------------------------------------- |
| `승인할게`                         | `승인 여부가 무엇인지 설명해줘`        |
| `거절합니다`                       | `거절 정책을 설명해줘`                 |
| `현재 작업을 취소해줘`             | `취소 버튼을 구현해줘`                 |
| `현재 작업 상태를 알려줘`          | `status 화면을 구현해줘`               |
| `실패한 작업을 재시도해줘`         | `retry 정책을 문서로 작성해줘`         |
| `이전 작업을 이어서 진행해줘`      | `continue 문을 구현해줘`               |
| `계획대로 작업을 진행해줘`         | `계획대로 진행되는 구조를 설명해줘`    |

## Validation Evidence

| Check                                         | Result                                              |
| --------------------------------------------- | --------------------------------------------------- |
| focused Conversation tests: 4 files, 48 tests | `PASS`                                              |
| Conversation package typecheck                | `PASS`                                              |
| isolated Conversation build to `/tmp`         | `PASS`                                              |
| root-facade fitness                           | `PASS`                                              |
| package-export-surface fitness                | `PASS`                                              |
| legacy route/package/root source diff check   | `PASS` — unchanged                                  |
| runtime dependency search in the new slice    | `PASS` — none                                       |
| direct negative semantic audit                | `FAIL` — seven false-positive elevations reproduced |

## Stop Decision

Do not accept or commit EM2 and do not start an EM4 consumer/shadow activation from this
contract. Return the slice for the bounded classifier and test corrections above. EM3 may be
reviewed independently because this finding does not authorize or require changes to Agent
Runtime.
