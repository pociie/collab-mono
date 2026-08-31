# Human Decision Loop Governance Structure

## Purpose

This report-only operation prepares, validates, records, and returns one exact
human-owned review, approval, acceptance, acknowledgement, consent, selection,
or exception decision. It is the cohesive operational home for HITL decision
semantics in Loop Architecture. It does not contact a person, infer a response,
grant authority, accept work, activate a successor, or perform an effect.

## Entry And Exit

Entry requires an already-routed waiting operation, resolved technical facts,
a human-owned gap at the last responsible point, one purpose-specific rubric,
candidate/evidence/authority/effect digests, an eligible owner reference,
expiry, recourse, and one direct resume target.

Exit is exactly one of:

- a validated request still held for presentation;
- a purpose-compatible decision receipt returned for fresh owner or gate
  re-evaluation;
- a typed deferred, declined, timed-out, cancelled, expired, corrected,
  appealed, or revoked result; or
- an unresolved-context report returned to pre-route resolution.

## Workflow

```text
pre-route and waiting-operation binding
  -> technical-fact and last-responsible-point admission
  -> individual and team user-support delivery binding
  -> purpose-specific rubric and evidence projection
  -> request semantic alignment and acknowledgement
  -> request validation and accessible presentation candidate
  -> response semantic alignment, correction, and typed normalization
  -> exact receipt validation
  -> correction, appeal, revocation and drift check
  -> waiting-operation re-evaluation request
  -> post-outcome join
  -> settlement
```

The bounded generator-validator cycle may repair a packet, never invent human
intent. Silence and timeout are terminal non-affirmative outcomes.

## Role Separation

The local specialist owns packet composition and deterministic validation only.
Evidence, rubric, human decision, authority, acceptance, activation, effect,
and waiting-operation owners retain their existing contracts. The same runtime
worker may execute several mechanical steps, but the receipts preserve these
logical responsibilities and forbid self-issued authority.

## Guaranteed And Discovered Evidence

Guaranteed local references are the core governance, contract, schema,
checker, and this loop package. Discovered evidence includes the live subject,
current rubric and policy, eligible human owner, accessible interaction state,
actual response, authority receipt, drift, and downstream operation state.
Package presence or fixture success is not a human decision.

## Governance And Guardrails

Governance owners decide whether a human is required, who is eligible, what
rubric and authority envelope apply, and how correction or appeal works.
Guardrails reject malformed, stale, overbroad, inaccessible, privacy-unsafe,
purpose-incompatible, consumer-mismatched, semantically unacknowledged, or
individual/team-conflicted packets. A valid report remains
`authorityEffect: none`; only the original owner can re-evaluate its successor.

## Stop Conditions

Stop on missing or conflicting purpose, subject, rubric, authority, effect,
owner, expiry, waiting operation, direct successor, counterevidence,
accessibility, or correction path. Stop when a prohibited capability, hard
failure, or policy denial is being routed to a human for bypass.

## Validation

Use the deterministic contract test and checker under
`artifacts/agent-loop/work/human-decision/`, then run
the common loop package, link, registry, composition, and architecture fitness
checks. Independent acceptance remains a later owner action.
