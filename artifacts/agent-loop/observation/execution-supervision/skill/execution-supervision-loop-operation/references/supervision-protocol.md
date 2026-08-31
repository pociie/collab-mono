# Execution Supervision Protocol

## Capture

Use Orca and Git only outside the evaluator to discover current facts. Capture
one observation boundary and materialize normalized refs, paths, domains,
counts, digests and classifications. Do not place credentials, prompts,
reasoning bodies, complete environment dumps or raw tool output in the packet.

Unknown active access is `unknown`, not `read_only`. A missing title is an
observability warning; a missing owner or write intent requires a safe
checkpoint.

## Evaluate

Run:

```sh
python3 artifacts/agent-loop/observation/execution-supervision/scripts/execution_supervision.py \
  --input <snapshot.json> --format markdown
```

The evaluator validates strict keys and digests, detects path and semantic
overlap, verifies read-only behavior, checks candidate and base identity,
validates required HITL packets, then applies the documented precedence.

## Event Checkpoint Route

For a canonical Delivery or bounded event-wait timeout, materialize an
`orchestration-supervision-checkpoint/v1` packet and run:

```sh
python3 artifacts/agent-loop/observation/execution-supervision/scripts/supervision_checkpoint.py \
  --input <checkpoint.json> --format markdown
```

The router returns one of:

- `route_delivery`: process the complete FIFO Delivery and only then
  acknowledge it;
- `continue_event_wait`: preserve the declared wait and use another bounded
  blocking event wait;
- `dispatch_inspector`: create one read-only inspector from the emitted request;
- `await_inspector`: do not create a duplicate inspector;
- `require_replan_or_hitl`: stop equivalent Task creation and change strategy,
  owner, scope or environment, or create one resumable human gate;
- `reconcile_lifecycle`: preserve output and reconcile Task, Dispatch, worker
  and canonical assignment state before retry.

`lastMeaningfulProgressAt` advances only from accepted output, validation,
lifecycle, decision or changed-checkpoint refs. Heartbeats, terminal output and
CLI keepalive advance liveness only.

An inspector receives the generated `bottleneck-inspection-request/v1`. It may
use canonical task/dispatch/worker/gate facts and one bounded worker-output read
only after the no-progress circuit reaches its inspection threshold. Its report
returns to the coordinator; it performs no intervention itself.

## Supervision Decision Route

- `allow_continue`: existing lane owner continues inside its assignment.
- `continue_with_warning`: coordinator records and schedules correction.
- `hold_integration`: integration owner preserves the candidate and waits.
- `require_safe_checkpoint`: coordinator uses an existing structured channel
  to request a safe checkpoint.
- `require_hitl`: create or refresh one material decision gate.
- `stop_safety`: existing safety owner stops or fences the affected lane.

The evaluator performs none of these effects.

## HITL Packet

Bind the decision to the current snapshot, target HEAD, assignment set and
governing contracts. Record scope, action, write bounds, deferred values,
authority/activation effects, capability-owner refs and invalidation
conditions. A mailbox reply can support the packet but cannot replace it.

## Verification And Recovery

After an authorized action, capture a new snapshot and verify the resulting
facts. If a contract or base changed, fence the previous result and re-evaluate
without consuming a correction retry. If a worker may still be running but
cannot be reached, abandon/fence through the owning runtime rather than
claiming it stopped.
