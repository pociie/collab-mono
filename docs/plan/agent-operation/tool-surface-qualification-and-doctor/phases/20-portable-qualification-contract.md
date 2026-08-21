# Phase 20: Portable Qualification Contract

## Objective

Provide a closed, provider-neutral evidence record that deterministically
classifies lifecycle stages without converting missing evidence into success.

## Work

1. Add `tool-adapter-qualification/v1` beside the existing adapter manifest.
2. Model lifecycle stages from process start through evidence archive and
   resource release.
3. Retain a common failure category plus a provider-specific detail code.
4. Add semantic rules for status, required stages, stop provenance, root-cause
   certainty, evidence privacy, and authority effect.
5. Add adversarial tests and a sanitized fixture for the failed Orca/Codex
   Phase 3 probe.

## Acceptance Checks

- Every required stage has exactly one closed result.
- `unknown` and `failed` required stages cannot produce `qualified`.
- `resource_released: verified` cannot imply `evidence_archived: verified`.
- `providerFailureConfirmed: false` cannot coexist with a confirmed provider
  root cause.
- Portable evidence rejects runtime handles, absolute local paths, raw prompt
  or transcript bodies, secrets, and private reasoning.
- The Phase 3 fixture retains placement and closure verification while keeping
  acknowledgement, output, completion, and archive limitations visible.

## Exclusions

The checker performs no provider call, runtime mutation, approval, acceptance,
integration, or settlement effect.

## Successor

Phase 30 consumes the stable contract through application ports rather than
embedding provider logic in the domain.
