---
name: mode-aware-prompt-assistance-loop-operation
description: Use when an exact six-mode decision already exists and a bounded, report-only reasoning envelope is needed to align prompt context, observable reasoning obligations, protected rubrics, and an expiring task or user preference without selecting the mode, executing work, or storing private reasoning.
---

# Mode-Aware Prompt Assistance Loop Operation

Compile one minimal reasoning-assistance envelope for the caller-selected mode.

## Required Inputs

- exact objective, revision, consumer, target, and non-scope refs;
- caller-owned mode decision and mode-state revision;
- current governed catalog digests;
- admitted claim/evidence refs and effect/validation boundaries;
- any purpose-bound, correctable, withdrawable, expiring task/user rubric refs.

Return to pre-route resolution if the mode is absent, conflicting, or stale.
Never infer or change the mode here.

## Procedure

1. Resolve the exact profile for the selected mode.
2. Copy required operators in catalog order; activate optional operators only
   for a named material risk and reject prohibited operators.
3. Select context claims only when their evidence and purpose bind to an
   active operator; classify the rest as omit or require-context.
4. Reject model hypotheses as user facts, and keep sensitive material outside
   this envelope.
5. Apply universal, mode, task, and user rubrics in that order without a total
   score or weakening of an inherited criterion.
6. Emit an advisory reasoning-budget class with a separate runtime owner.
7. Validate the envelope and return exactly one eligible, require-context,
   incompatible, or superseded disposition.

Read [Mode Reasoning Protocol](references/mode-reasoning-protocol.md) before
creating a machine record, adding an optional operator, using a user rubric,
or proposing an RSI change.

## Boundaries

- Store operator/result obligations, never prompt bodies, transcripts, or
  private reasoning.
- Do not retrieve knowledge, call tools, dispatch agents, mutate source or
  memory, advance phases, authorize effects, accept output, or settle work.
- Do not select a model or set provider reasoning effort.
- Do not promote a task or user preference into a durable universal rule.
- Supersede on objective, mode, revision, correction, withdrawal, or expiry.

## Output

Return a valid `mode-reasoning-envelope/v1` candidate with
`authorityEffect: none` and the exact downstream owner/action where applicable.
