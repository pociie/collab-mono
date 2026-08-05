# EM2 Conversation Purpose Implementation Report

## Verdict

`PASS` — the additive Conversation purpose/control slice is implemented and remains
inactive beside the unchanged legacy route output. No effective runtime routing, public
transport payload or value export, package export map, root facade file/value export, gate
posture, or workspace authority behavior changed. The existing `inbound` and `read-model`
subpaths intentionally gained additive type contracts, and the unchanged root type
wildcards make those types root-type-reachable.

## Provenance

- `execution_mode`: `codex_subagent`
- `executor`: Codex subagent `/root/em1_conversation_review`
- `task_or_agent_ref`: `em2-conversation-purpose`
- `base_revision`: `241771ad8444a5e9723f50761f6d9db4a3917c9b`
- `started_at`: `2026-08-05T21:43:00+09:00`
- `completed_at`: `2026-08-05T22:25:14+09:00`
- `files_written`: the Conversation source/test files listed below and this report
- `provenance_check`: no Agent Runtime, Gateway, React, package manifest, export map, root
  facade, or product file outside the Conversation package was edited by this executor

## Implemented Contract

The new pure domain contract defines:

- `ConversationPurpose`: `communication`, `task`, `loop`, or `workflow_control`;
- `ConversationControlKind`: `approve`, `reject`, `cancel`, `resume`, `recover`, or
  `inspect_status`;
- `ConversationPurposeDecision`: purpose, bounded confidence, value-free evidence,
  request/task correlation, and optional control.

The returned decision and evidence array are frozen. Evidence records only Conversation
classification material such as intent kind, purpose rule, continuation scope, user write
constraint, and target kind. It does not contain prompt content, path values, provider,
model, selected agent, tool, topology, gate posture, or effective authority.

Purpose classification is deterministic and Conversation-owned:

- explicit approval, rejection, cancellation, recovery, status, and continuation acts
  produce `workflow_control` with an explicit control, including scoped `yes:`/`no:`
  decision replies, multi-clause decision-and-continuation replies, and unambiguous leading
  continuation commands;
- bounded task verbs, concrete targets, and task intent produce `task`;
- explicit loop, planned execution, bounded iteration, and sequenced-work evidence produce
  `loop`;
- meta-level explanation or analysis of work, approval meaning, plan structure, or agent
  configuration remains `communication`, while an explicit request to implement, write, or
  modify the referenced artifact remains `task`;
- requests without task, loop, or control evidence remain `communication`.

Ambiguous material falls to the lower-intensity `communication` result. It never elevates
runtime intensity or authority.

### Independent-review correction

The first independent review returned the slice because unanchored control, continuation,
and loop words could elevate meta-level explanation, documentation, or implementation
requests. The classifier now requires bounded direct performative/imperative syntax for
workflow control and imperative execution syntax for loop selection. A meta/artifact guard
recognizes button, screen, policy, document, code/statement, meaning, decision 여부,
structure, method, and behavior subjects when the requested predicate is explanation,
implementation, documentation, definition, analysis, review, design, creation, addition,
or update.

Guarded requests continue through ordinary task/communication classification rather than
being discarded. `agent_configuration_requested` and generic workflow-management wording
are bounded tasks, not control acts. Only an actual `approve`, `reject`, `cancel`, `resume`,
`recover`, or `inspect_status` act produces `workflow_control`.

The regression matrix includes the seven reproduced false positives, the cancellation
button boundary, direct positive pairs for all six controls and planned-loop execution, and
an agent-configuration ownership case.

### Independent re-review correction

The second independent review found that two exact meta explanations still elevated through
the ordinary concrete-target/intent fallback, and that existing harness decision packet and
continuation forms were not recognized. The classifier now distinguishes meta explanations
from artifact mutations before the ordinary task fallback: explanation or analysis remains
`communication`, whereas implementation, writing, or modification remains `task`.

Control recognition now accepts anchored, scoped `yes:`/`no:` replies, preserves the first
explicit decision in a decision-plus-follow-up clause, and recognizes unambiguous leading
`이어서`/`계속`/`재개` commands. The meta/artifact guard still prevents code, UI, policy, or
documentation mentions without an explicit decision envelope from becoming controls; in
particular, `continue 문을 구현해줘` remains a task. Exact regressions cover both previously
missed meta strings, all eight harness decision/continuation forms from the re-review, and
agent-configuration explanation versus mutation boundaries.

### Independent final-review correction

The final independent review found a bounded precedence defect: artifact language inside
the scope of a real decision packet caused the meta/artifact guard to discard that decision.
The classifier now detects only high-confidence anchored decision envelopes before applying
the guard: a leading `yes:`/`no:` with non-empty scope, or a leading Korean approval/rejection
performative with a clause boundary and following scope. The envelope's `approve` or `reject`
meaning is preserved even when the scope names a UI screen, button, policy, document, or
mutation.

The precedence does not reintroduce keyword matching. `approve 버튼을 구현해줘`, `승인 문구를
화면에 구현해줘`, and `yes 라벨을 화면에 추가해줘` contain no explicit decision envelope and
remain bounded tasks. Exact positive regressions cover the four artifact-scoped decision
forms from `40-independent-final-review.md`.

## Inbound And Read-Model Surfaces

- `DecideConversationPurpose` exposes the standalone inbound purpose use case.
- `ObserveInstructionRouting` exposes an inactive/test observation with two sibling
  values: the unchanged legacy route output and the new purpose decision.
- `ConversationPurposeDecisionReadModel` and
  `projectConversationPurposeDecision()` expose an immutable purpose projection with a
  fixed `conversation_purpose` source marker.
- `instructionRoutingUseCases()` composes both new use cases while continuing to return the
  existing legacy and governed route use cases.

The existing `RouteInstructionRequestOutput` was not modified. Its six keys and current
route contract remain unchanged, and Gateway continues to consume only the legacy use case.

## Runtime Independence Evidence

A focused test evaluates the same content with and without workspace path/write access,
provider, model, agent capability, topology, structured judgement, and model tier. Both
produce an identical `ConversationPurposeDecision`. This proves the new classifier does not
use runtime availability or authority material.

The new domain and application code imports no Agent Runtime type or package. The package
manifest, package export map, root `index.ts` file/value surface, legacy route contract, and
Gateway consumer code are unchanged. The new types are additive through the existing
`inbound` and `read-model` subpaths and therefore become type-reachable through the root's
existing type wildcards; this is not a public transport or root value-export change.

## Files Changed

Source:

- `domain/input/conversation-purpose.ts`
- `domain/input/index.ts`
- `application/ports/inbound/decide-conversation-purpose.ts`
- `application/ports/inbound/observe-instruction-routing.ts`
- `application/use-cases/decide-conversation-purpose-use-case.ts`
- `composition/instruction-routing.ts`
- `inbound.ts`
- `read-model.ts`

Tests:

- `test/conversation-purpose.test.ts`
- `test/conversation-purpose-use-case.test.ts`

## Compatibility And Non-Scope

- Legacy route/topology/model/agent/tool/governance fields remain compatibility-only and
  were not removed or rewritten.
- `DesignAlternativeNeed` and other EM6 removal candidates are unchanged in this additive
  slice.
- No mode is selected and no Gateway shadow mapping is active.
- No Socket/CLI/request payload changed; D4 remains untouched.
- Existing public `inbound`/`read-model` subpaths gained additive purpose types and a
  projection. No new export-map entry or root value export was added.
- No workflow observation event changed; D5 remains untouched.
- No `development_open`, workspace-less campaign, or positive workspace authority behavior
  changed; D2 and D3 remain untouched.

## Validation

```sh
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/conversation run test -- \
  test/conversation-purpose.test.ts \
  test/conversation-purpose-use-case.test.ts \
  test/route-instruction-request-use-case.test.ts \
  test/route-execution-expectation-read-model.test.ts
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/core-domain/conversation run lint
node governance/public-surfaces/root-facade-fitness.mjs
node governance/public-surfaces/package-export-surface-fitness.mjs
git diff --check -- apps/components/core-domain/conversation
```

Results:

- typecheck: `PASS`;
- focused tests: `PASS` — 4 files, 80 tests;
- full Conversation tests: `PASS` — 34 files, 234 tests;
- lint: `PASS`;
- root-facade fitness: `PASS`;
- package-export-surface fitness: `PASS`;
- diff whitespace check: `PASS`.

## Residual Risk And Next Boundary

- The deterministic purpose vocabulary is intentionally conservative. EM4 shadow evidence
  may identify phrase coverage gaps, but those gaps must be corrected in Conversation
  without importing Runtime policy or making a permissive default.
- The broad legacy route remains the active Gateway input. Its removal is still blocked
  until EM4-EM6 consumer migration and compatibility evidence.
- Generic control-plane and design-gallery separation remains an EM6 concern; this slice
  did not partially move or delete it.

## Revision History

- Initial EM2 implementation: additive immutable purpose/control contract, inbound/read
  model, and inactive dual observation.
- Independent-review revision: replaced unbounded control/continuation/loop keyword
  matching with direct-action syntax and a conservative meta/artifact guard; kept agent
  configuration as a bounded task; added negative and positive boundary regressions; and
  clarified additive type-surface reachability.
- Independent re-review revision: separated meta explanation from artifact mutation before
  ordinary task fallback; added scoped decision packet, multi-clause decision, and leading
  continuation support; and added exact regressions for the reported meta, decision,
  continuation, and agent-configuration boundaries.
- Independent final-review revision: moved only anchored, non-empty decision envelopes ahead
  of the meta/artifact guard, preserved artifact-scoped approve/reject acts, and retained
  plain artifact-mention negatives as tasks.

The next allowed integration is EM4 only after the independent EM3 output is reviewed.
