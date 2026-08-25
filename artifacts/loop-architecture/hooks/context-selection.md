# Context Selection Hook

## Purpose

Use this hook to decide what context should be loaded for a loop action.
Context selection is part of the architecture: the worker's behavior depends on what is loaded, what is skipped, and what takes priority.

## Selection Order

1. Latest user request.
2. Context package entry document.
3. Common loop architecture documents.
4. Minimal relevant local skills.
5. Current source evidence.
6. Historical or supporting plans only when needed.

## Context Budget Rules

- Do not load every plan document by default.
- Do not treat historical status as current evidence.
- Do not load unrelated skills just because they exist in the package.
- Prefer direct package references over discovered external references.
- Keep common rules broad and context rules local.

## Execution Binding

Before a material non-communication tool call, account for the complete claim
inventory as selected or explicitly omitted and bind the resulting Projection
and execution-context digests to the exact objective revision, target revision,
consumer, selected tool policy, and canonical session event cursor. Use the
report-only `context-tool-memory-binding/v1` owned by the
[AI Execution Envelope Contract](../package/ai-execution-envelope-contract.md#context-tool-and-memory-join).

When current-task personalization is material, also bind the validated
`mode-user-support-projection/v1` ref/digest, exact mode-state revision,
selected support-item refs, persona claim ceiling, expiry, and recipient
omissions. The projection is optional and report-only. It may narrow
presentation or an already eligible workflow; it cannot fill a missing
authority, safety, privacy, target, validation, acceptance, or settlement fact.

Reassemble or invalidate the binding when the objective, target, owner fact,
authority, capability, selected claims, budget, privacy classification, or
event cursor changes. Compression must retain transformation and omission
lineage; a summary is not proof that omitted evidence is irrelevant.

## Propagation Rules

When a loop delegates work or spawns a subtask, propagate:

- loop purpose;
- selected package entry;
- applicable guardrails;
- validation expectations.
- binding ref and digest, context budget, claim selections and omissions,
  conflicts and unknowns, freshness policy, and invalidation triggers.
- only the recipient-scoped user-support item refs and omissions required by
  the delegated responsibility; never a whole persona projection.

Do not propagate:

- unrelated plan history;
- stale task status;
- local implementation details not needed by the subtask;
- other agents' findings before synthesis when independent review matters.
- user-support claims that are unrelated to the recipient responsibility, have
  expired, or exceed the persona claim ceiling.
