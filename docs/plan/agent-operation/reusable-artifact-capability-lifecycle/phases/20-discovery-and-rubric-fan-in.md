# Phase 20: Deterministic Discovery And Rubric Fan-In

- Phase ID: `reusable-artifact-capability-lifecycle-20`
- Plan status: `planned`
- Predecessor: `reusable-artifact-capability-lifecycle-10`
- Successor: `reusable-artifact-capability-lifecycle-30`
- Authority effect: `none`

## Purpose

Produce a reproducible shortlist and one evidence-separated decision without
converting relevance, popularity, or an aggregate score into authority.

## Selection Algorithm

1. Verify kind, status, authority non-effect, request shape, and exact
   inventory digest.
2. Apply mandatory scope and base-class filters. Unknown required facts become
   unresolved evidence, not silent exclusion.
3. Select exact artifact ids and exact source-path terms first.
4. Expand only closed inventory relationships to the declared depth, with a
   visited set and deterministic ordering.
5. Match normalized objective/capability terms against ids, source members,
   consumer refs, and validation refs; retain the matching evidence fields.
6. Order candidates lexicographically by evidence tier, graph distance,
   matched-term count, stable id, and digest. No weighted sum is emitted.
7. Return rejected candidates, unresolved facts, residual gap, and one of
   `reuse_as_is`, `compose_existing`, `improve_existing`,
   `qualify_external`, `wrap_external`, `build_internal`,
   `retain_task_specific`, `reject`, or `require_context`.

## Rubric

- Mandatory: identity/digest, authority, ownership when required, privacy,
  security, effect, provenance, compatibility, fallback/recovery.
- Qualifying: consumer fit, interface coverage, representative validation,
  bounded context, lifecycle ownership.
- Comparative: directness, composition cost, maintenance, portability,
  reversibility, expected net reuse.
- Observational: counts, durations, selection tier, unresolved facts, failures,
  recovery, accepted-outcome joins. These never compensate for a failed gate.

## Completion Evidence

Determinism, input-order invariance, depth bound, cycle safety, stale digest,
unknown scope, no-match, and privacy-negative tests plus a human-readable
selection explanation.
