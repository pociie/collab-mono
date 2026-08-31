# Lifecycle Transition Hook

> Native protocol companion for
> [`hook:lifecycle-transition`](./hook.json). Gate definitions attach this
> reusable protocol; consumers select the attachment through an exact Gate
> binding.

## Purpose

Use this Hook to bind timing and receipt capture when a reusable artifact
lifecycle transition is evaluated or separately effected. Reusable artifact
lifecycle policy belongs to
`artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/**`.
An exact lifecycle-transition or hardening Gate owns the condition that must be
open before a protected successor or effect may proceed.

This Hook does not own transition eligibility, promotion, acceptance, or the
effect. Its checkpoint list identifies evidence presented to the native
Checker and Gate; the Hook owns only when that evidence is requested and how
the timing receipt is handled.

## Lifecycle States

- candidate;
- draft;
- operating;
- improving;
- hardening;
- merging;
- retired.

## Checkpoint

1. Confirm the target lifecycle state.
2. Confirm the transition is supported by evidence.
3. Confirm package references and registry entries are updated.
4. Confirm report-only checks remain report-only unless hardening is approved.
5. Confirm retired or merged packages are marked or removed consistently.
6. When the transition delivers a completed slice, confirm source-control
   delivery evidence: commits, push status, pull request status, validation, and
   any handoff blocker.

## Hardening Rule

A report-only check may become a hard gate only when:

- the rule is stable;
- current violations are understood;
- the owner accepts the rule;
- a migration path exists;
- the rule is documented in the package or common architecture.

These criteria are Gate/policy inputs, not a Hook decision. The consuming Loop
must preserve the Hook receipt, Gate evaluation, authority decision,
activation/effect receipt, and postcondition settlement as separate records.
