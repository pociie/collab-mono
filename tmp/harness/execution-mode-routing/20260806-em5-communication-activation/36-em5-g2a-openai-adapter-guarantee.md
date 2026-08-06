# EM5-G2A OpenAI Adapter Guarantee

## Result

`PASS`

The first EM5-G2 preflight found that the dormant Gateway direct-execution wrapper could not yet
truthfully enforce the Agent Runtime owner decision at the final OpenAI SDK edge. The selected
reasoning effort was resolved but dropped before client construction, and the SDK runner had no
explicit one-turn bound.

EM5-G2A closes only that prerequisite. It does not add the Gateway communication executor, wire
prompt submission, define or read the private activation flag, or make `communication` effective.

## Parallel Preflight Fan-In

| Review                  | Task ID             | Result                        |
| ----------------------- | ------------------- | ----------------------------- |
| Model execution seam    | `task_5791ae55700b` | `RETURN-EM5-G2-MODEL-SEAM`    |
| Route-session lifecycle | `task_7e61958698c6` | `PASS-READY-EM5-G2-LIFECYCLE` |
| Adversarial boundary    | `task_dc0950045e58` | `PASS-READY-EM5-G2-SECURITY`  |

The lifecycle and security reviews found a bounded dormant Gateway design. The model-seam review
returned one blocking issue: `OpenAIAgentsWorkflowAIClient` neither received the resolved
reasoning effort nor supplied `maxTurns: 1` to `Runner.run`. A Gateway-only wrapper would therefore
have claimed low reasoning and no loop without enforcing either at the SDK edge.

D1M already delegates the per-request one-shot invocation allowance to a private Gateway wrapper,
so no new Agent Runtime domain or public authority contract is required. The missing work belonged
to the existing outbound model adapter.

## Implemented Boundary

The exact source slice contains three Agent Runtime files:

- the workflow client factory passes the resolved `WorkflowAIReasoningEffort` into the selected
  OpenAI API-key client without changing provider, model, or credential resolution;
- the OpenAI Agents client applies that value to `Agent.modelSettings.reasoning.effort` when it is
  present and preserves SDK defaults when it is absent;
- structured, text, and streaming SDK calls all pass `maxTurns: 1`, retain the exact cancellation
  signal and stream flag, and create agents with empty tools, MCP servers, and handoffs;
- one no-network SDK harness verifies all constructor and run arguments and the existing stream
  event sequence.

No Gateway, Conversation, public entry, package manifest, model catalog, execution-mode policy,
workspace, tool, worker, loop, or UI file changed.

## Independent Reviews

| Review               | Task ID             | Verdict                                 |
| -------------------- | ------------------- | --------------------------------------- |
| Adapter architecture | `task_7648e053be1f` | `PASS-EM5-G2A-OPENAI-ADAPTER-GUARANTEE` |
| Adversarial security | `task_6972e16fbae4` | `PASS-EM5-G2A-SECURITY`                 |

Both reviewers inspected the exact final three-file slice against commit `d554c1b` and made no
repository changes.

## Validation

- focused adapter suite: 1 file, 3 tests passed;
- full Agent Runtime suite: 106 files, 1,097 tests passed;
- Agent Runtime typecheck, lint, and build passed;
- root typecheck and architecture fitness passed;
- exact touched-file Prettier and `git diff --check` passed;
- source-negative logging, secret-projection, Gateway activation, workspace, tool, MCP, handoff,
  and loop scans passed.

## Next Executable Slice

EM5-G2B may implement the dormant communication direct-execution collaboration. Its bounded source
scope is the existing G1 preparation pair plus one new adjacent execution pair. It must bind the
admitted transcript into the same private one-shot receipt, register the exact persisted
orchestrator/session/optional continuation-attempt lease before the first await, require the
selected client's streaming path, burn the private allowance immediately before one conduct, and
let the existing cancellation registry settle or cancel the exact lease once.

EM5-G2B remains manually constructed and absent from composition, submission, flags, and public
contracts. EM5-G3 is still the only checkpoint allowed to connect the lane and run the live
no-workspace acceptance matrix.
