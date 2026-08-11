## Parent

<!-- Link the durable parent issue. -->

## Purpose

<!-- State one bounded outcome. -->

## Immutable base

- commit:
- tree:
- accepted predecessors:

## Entry gate

- dependencies:
- required HITL:
- readiness evidence:

## Ownership

- coordinator:
- writer:
- independent validator:
- integration owner:
- exact write paths:
- semantic conflict domains:

## Scope

- [ ]

## Non-scope

- No authority is inferred for production activation, schema mutation,
  external effects, source-control fan-in, push, PR creation, or merge unless
  explicitly listed above with a current approval receipt.

## Stop conditions

- stale base, owner, governing contract, or gate;
- overlapping path or semantic claim;
- unexpected public, schema, Gateway, provider, or runtime effect;
- validation requiring broader mutation than declared.

## Validation

- focused checks:
- package checks:
- architecture checks:
- independent validation:

## Completion evidence

- result commit/tree and exact path manifest;
- validation receipt and repository-write proof;
- contribution disposition;
- residual blockers and successor issues.

## Promotion boundary

<!-- candidate_accepted | integration_ready | integrated | report_only | activated -->
