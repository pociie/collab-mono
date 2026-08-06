# Phase 11 Vision Quality Critic Fan-In

## accepted

1. Quality evaluation has a separate versioned prompt and port from image
   generation and general chat prompting.
2. The critic receives the generated image plus brief, direction, optional target
   snapshot, and bounded candidate metadata as untrusted input data.
3. The strict output contract scores request fit, visual distinctiveness,
   legibility, accessibility, data fidelity, and implementation feasibility.
4. A deterministic local policy owns acceptance thresholds and the weighted
   overall score; the provider cannot directly mark a concept accepted.
5. Rejected images are discarded, recorded as retryable missing slots, and only
   those slots may be regenerated once within the original candidate budget.
6. Accepted critique provenance, scores, findings, and operation metrics are
   durable and visible in the gallery.
7. The adapter uses high-detail image input, strict JSON-schema output, explicit
   refusal handling, containment-safe artifact reads, abort, and bounded transient
   retries.
8. `display-system` styles only the editor UI; the generated image is not required
   to inherit the editor theme.
9. Once a critic reports available, critique failure is fail-closed for that
   candidate and consumes only the same bounded missing-slot retry policy.

## deferred

- real provider credential, quota, cost, cancel, and image-quality smoke
- app-owned exact source mapper for selected structural recipes
- manual screen-reader traversal in supported production browser/OS pairs

## decision

The vision-quality contract, isolation/regeneration policy, and gallery evidence
pass with a mock Responses provider. The full loop remains active because real
provider operations and authoritative structural source mapping are incomplete.
