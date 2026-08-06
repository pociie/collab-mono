# EM5-G2B Dormant Direct Execution

## Result

`PASS`

EM5-G2B adds the bounded communication direct-execution collaboration prepared by EM5-G1 and
EM5-G2A. It remains manually constructed and absent from production composition, submission,
flags, public contracts, and React. Effective `communication` therefore remains inactive.

## Implemented Boundary

The exact source slice is confined to four adjacent Chat Gateway files:

- the G1 preparation binds one descriptor-safe, deeply frozen canonical transcript snapshot to
  the private one-shot receipt and verifies the owner-admitted UTF-8 limit against that snapshot;
- the dormant executor registers the exact orchestrator, route session, and optional continuation
  attempt before its first await, after which the cancellation registry exclusively owns session
  settlement or cancellation;
- one receipt claim produces the exact provider, auth, model, low-reasoning, transcript, and route
  session material used for one streaming model invocation;
- the one-shot invocation allowance is burned immediately before the only `streamText` conduct,
  with no tools, sandbox, attachments, worker, loop, filesystem, shell, browser, or MCP surface;
- only `started`, `reasoning_summary_delta`, `text_delta`, and `completed` events are admitted;
- cancellation is checked across claim, client creation, start publication, stream side effects,
  iterator progress, and terminal completion, with iterator return requested on cancellation or
  failure;
- a single-use terminal commit capability linearizes completion against cancellation, rejects late
  or retained commits, and prevents a post-commit throw from creating a competing failure result;
- all outward failures use the fixed message `Communication model execution failed.` and native
  Promise rejections returned by terminal collaborators are immediately observed without changing
  the committed terminal outcome.

## Independent Reviews

| Review                 | Verdict                                |
| ---------------------- | -------------------------------------- |
| Lifecycle/architecture | `PASS-EM5-G2-DORMANT-DIRECT-EXECUTION` |
| Adversarial security   | `PASS-EM5-G2-SECURITY`                 |

The reviewers made no repository edits. Their iterative returns covered hostile nested values,
thenable clients and iterators, iterator cleanup, cancellation checkpoints, forged prepared
material, deferred terminal commits, reentrant cancellation, post-commit errors, and rejected
terminal Promise results. Each return was remediated before the final verdicts.

## Validation

- focused communication preparation and direct-execution suite: 2 files, 51 tests passed;
- full Chat Gateway suite (286 files, 1,200 tests), typecheck, lint, and build passed;
- root typecheck and architecture fitness passed;
- touched-file Prettier and `git diff --check` passed;
- production-reference scans confirmed that the executor remains dormant and unwired.

## Next Executable Slice

EM5-G3 is the only next implementation slice. It may atomically connect the already accepted G1
preparation and G2B executor behind the private communication activation flag, then run the live
workspace-omitted acceptance matrix. The mode must remain ineffective unless that matrix and an
independent `PASS-COMMUNICATION-ACTIVATION` both pass.

The live workflow UI remains sequenced behind the execution-mode observation contract in D5 and
the EM7/EM8 delivery steps. Those steps already require mode, selected architecture pattern,
plan/loop/phase/task scope, single versus parallel topology, active-agent state and motion, fan-in,
and predecessor/successor or follow-up loop relationships.
