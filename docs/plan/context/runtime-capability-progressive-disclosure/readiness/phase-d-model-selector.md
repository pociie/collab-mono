# Phase D Model Candidate Selector Readiness

## Decision

- Plan: `docs/plan/context/runtime-capability-progressive-disclosure-work-order.md`
- Predecessor: Phase C bounded repository discovery, focused and full Agent
  Runtime checks passed
- Slice: `phase-d-model-candidate-selector`
- Decision: `ready_with_warnings`
- Owner: Agent Runtime adapter layer; local coordinator integrates
- Execution surface: local tests with an injected fake Workflow AI client; no
  external provider call is required for implementation acceptance

## Active Slice Contract

- Outcome: a provider-neutral model selector adapter receives only sanitized,
  bounded descriptor projections and returns advisory candidate ids/levels;
  invalid or failed model output falls back deterministically.
- Scope: one selector adapter and focused tests
- Non-scope: public composition factory, live provider configuration, selected
  body materialization, sufficiency rounds, Gateway wiring, effective prompt
  mutation
- Compatibility: the adapter remains uncomposed and cannot change current
  runtime behavior
- Stop: model output must contain authority, path, command, environment,
  approval, assignment, tool arguments, or unbounded free-form material

## Model And Cost Envelope

- Provider/model: injected current Workflow AI client; no hard-coded model
- Default reasoning/service: inherited from the current provider adapter; the
  selector does not independently purchase or escalate service
- Input: request summary up to 4,000 characters and up to 80 descriptor
  projections without source paths or bodies
- Output: at most 8 candidates, each with known id, descriptor/body level,
  confidence, and bounded rationale summary
- Attempts: one model call; no automatic model retry
- Failure: bounded lexical descriptor fallback, descriptor level only
- Usage/currency observation: deferred to Phase E composition/runtime trace;
  tests verify call count and bounded payload
- Human gate: required before paid-tier escalation or higher limits

## Guardrails And Validation

- strict JSON schema with `additionalProperties: false`
- runtime validation rejects unknown keys, ids, levels, unsupported body
  disclosure, oversized arrays, and malformed rationale
- adapter assigns candidate ids; the model cannot select execution identity
- descriptors are explicitly labelled untrusted data
- no source ref, source body, MCP command/env, or authority-bearing field enters
  the model payload
- focused tests cover valid structured output, prompt projection, invalid output,
  provider failure, deterministic fallback, and authority effect `none`
- typecheck and full Agent Runtime tests follow focused acceptance

## Warnings And Containment

- The existing Workflow AI interface has no normalized token-usage return. Phase
  D records bounded call shape but cannot report provider cost; runtime
  observation remains a Phase E requirement.
- The adapter is deliberately uncomposed, so live model behavior is not yet
  activated.
- Branch/upstream warnings remain contained by no source-control action.

## Re-Review Triggers

- selector needs raw files, source paths, executable MCP fields, tools, or
  attachments;
- more than one model attempt or a higher service tier is proposed;
- composition or Gateway behavior enters the slice;
- fallback would widen disclosure or grant execution authority.
