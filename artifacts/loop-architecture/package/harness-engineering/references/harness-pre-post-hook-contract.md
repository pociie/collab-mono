# Harness PreHook And PostHook Contract

## Purpose

This contract gives harness engineering a provider-neutral way to bind existing
operational hook protocols to exact lifecycle boundaries. It makes timing,
ordering, evidence, failure behavior, and authority reviewable without turning
a Markdown hook into an automatically executed command.

## Ubiquitous Language

| Term               | Meaning                                                                                                                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PreHook`          | A binding evaluated before one declared operation. It may observe, add bounded context, recommend continue/hold/stop, or request HITL within its authority mode.                         |
| `PostHook`         | A binding evaluated after one declared operation. It may validate, reconcile, contain successors, request recovery, or emit a receipt; it cannot undo an effect by assertion.            |
| lifecycle boundary | The named operation around which timing is evaluated, such as context composition, provider mutation, execution activation, validation, integration, phase transition, or session close. |
| hook protocol      | The owner document or deterministic handler describing the checkpoint procedure.                                                                                                         |
| binding            | The project/loop-specific selection of timing, boundary, trigger, order, inputs, outcomes, failure policy, and receipt.                                                                  |
| provider adapter   | A separately governed implementation that maps a binding to Codex, Claude, middleware, CI, or another runtime event model.                                                               |
| receipt            | A content-safe record binding hook-set revision, binding ID, input digest, observed time, outcome, failure/limitation, and decision reference.                                           |

## Hook Set Shape

A `harness-hook-set/v1` record contains:

- one stable hook-set ID, owner, project/loop ref, contract ref, lifecycle
  status, and default failure policy;
- one or more `pre` bindings and one or more `post` bindings;
- stable integer order, exact trigger, local protocol ref, owner, execution
  mode, input/output contracts, allowed outcomes, failure policy, timeout,
  side-effect policy, idempotency keys, and receipt type per binding;
- optional pair refs only between opposite timing roles at the same boundary;
- a promotion decision, rollback ref, and positive authority ref before any
  set becomes `enforced`.

The machine shape is defined in
[harness-hook-set.schema.json](../schemas/harness-hook-set.schema.json). The
checker performs cross-binding and authority rules that JSON Schema alone does
not prove.

## Lifecycle Boundaries

| Boundary               | Typical PreHook                                                           | Typical PostHook                                                              |
| ---------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `context_composition`  | discover sources, verify freshness and budget                             | validate or publish an accepted durable knowledge change                      |
| `provider_mutation`    | snapshot and reconcile provider state                                     | read back mutation, compare drift, emit receipt                               |
| `execution_activation` | readiness, capability, authority, worktree, and duplicate-dispatch review | observe accepted activation or hold execution tracking when evidence diverges |
| `tool_invocation`      | policy, input, path, capability, and protected-effect review              | output, generated-effect, error, and settlement review                        |
| `validation`           | freeze candidate and validation scope                                     | classify result and residual risk                                             |
| `integration`          | exact target, candidate, contribution, settlement, and HITL review        | target reachability and post-completion reconciliation                        |
| `phase_transition`     | verify predecessor and snapshot digest                                    | validate acceptance record and successor fence                                |
| `session_close`        | verify terminal lanes and unresolved resources                            | publish close receipt without inferring other axes                            |

## Ordering

Bindings are sorted by `order` inside one timing/boundary group. The project
does not infer reverse post order from provider behavior. An adapter that must
use stack unwinding records its provider order separately and proves that the
observable project order remains equivalent.

When a pair is declared:

- the pair must exist;
- timing must be opposite;
- lifecycle boundary must match;
- the relation must be symmetric;
- each receipt retains the shared correlation keys without raw payloads.

## Decision And Failure Semantics

Allowed normalized outcomes are `continue`, `hold`, `stop`, `request_hitl`,
and `record_only`. They are evidence results, not effects by themselves.

- A report-only hook may recommend an outcome but performs no source,
  provider, task, Git, permission, or runtime mutation.
- A PreHook cannot claim rollback; the selected operation has not yet run.
- A PostHook cannot claim prevention or input rewrite; the operation has
  already crossed its boundary.
- `continue_with_warning` is allowed only when the omitted evidence is not a
  Tier 0/1 prerequisite and the warning owner/refresh condition are recorded.
- `hold` and `stop` require a named owner and bounded recovery or decision
  route; they do not silently manufacture a retry.
- Timeout and malformed output are failures governed by `failurePolicy`, not
  successful empty decisions.

## Authority And Promotion

The default and current project mode is `report_only`. Promotion to `enforced`
requires all of the following:

1. a named authority ref and digest-bound promotion decision;
2. a provider adapter with exact event and trust mapping;
3. negative and positive fixtures, timeout/error tests, idempotency evidence,
   observability, and rollback;
4. proof that handler capabilities do not exceed the operation authority;
5. independent review against the current engineering and runtime owner
   contracts;
6. a bounded pilot and explicit accepted or narrowed outcome.

Provider configuration examples and similar event names are never promotion
evidence by themselves.

## Receipt Contract

Every applied binding records at least:

```text
hookSetId
hookSetRevisionOrDigest
bindingId
timing
boundary
triggeredAt
inputDigest
handlerRevision
executionOutcome
normalizedDecision
failureOrLimitation
decisionRefWhenRequired
```

Receipts store refs and digests, not prompts, credentials, private reasoning,
unredacted tool output, or replayable authority.

## Project Binding

The GitHub work-item operation binds this contract through
[github-work-item-hook-set.json](../../../../agent-loop/operation/github-issue-planning/hooks/github-work-item-hook-set.json).
That hook set remains report-only: workers apply the named protocols and emit
receipts; Codex, Claude, CI, and other provider command-hook configuration is
not activated by the manifest.

## Validation

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_hook_set.py \
  artifacts/agent-loop/operation/github-issue-planning/hooks/github-work-item-hook-set.json \
  --strict
python3 artifacts/loop-architecture/package/harness-engineering/scripts/test_check_harness_hook_set.py
```

## Non-Authority Boundary

This contract and checker do not execute handlers, install provider hooks,
grant tool permissions, mutate source/provider/runtime state, resolve a gate,
accept a candidate, merge a pull request, or activate an external effect.
