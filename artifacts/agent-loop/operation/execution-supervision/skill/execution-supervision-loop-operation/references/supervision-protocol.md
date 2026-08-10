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
python3 artifacts/agent-loop/operation/execution-supervision/scripts/execution_supervision.py \
  --input <snapshot.json> --format markdown
```

The evaluator validates strict keys and digests, detects path and semantic
overlap, verifies read-only behavior, checks candidate and base identity,
validates required HITL packets, then applies the documented precedence.

## Route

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
