# Phase 10 — Prompt Engineering-Context Contract

## Objective

Define one privacy-safe, revisioned contract that preserves what engineering
outcome the prompt requests and the environment in which it must be realized
before reusable-artifact or agent architecture selection.

## Entry Contract

- exact prompt-ingress and Composition consumers;
- selected schema-version strategy for `prompt-work-request/v1` compatibility;
- Engineering Operating Model goal and quality-scenario owners;
- exact module-boundary and runtime-capability source contracts; and
- separate validation, acceptance, authority, and effect owners.

## Allowed Changes

- a versioned request or companion engineering-context schema;
- typed goal, scenario, tradeoff, project/module, consumer, environment,
  capability, validation, rollback, acceptance, freshness, and invalidation
  refs;
- Chat Gateway mapping types at the existing application/composition boundary;
- deterministic schema and missing/conflicting-fact tests; and
- documentation and generated-view updates required by those owners.

Do not store prompt bodies or create runtime effects. Do not make the
Engineering Operating Model a runtime authority; bind owner-selected refs and
current facts.

## Required Scenarios

- complete objective and applicable environment;
- ambiguous objective;
- conflicting goals or quality scenarios;
- unknown module or target revision;
- missing or stale environment facts;
- unavailable capability or denied permission;
- unsafe or out-of-scope effect request; and
- changed objective revision invalidating prior selection.

## Exit Evidence

- exact producer-consumer schema bindings;
- deterministic positive and negative cases;
- v1 compatibility and migration disposition;
- privacy and no-authority checks;
- invalidation and `require_context` behavior; and
- independently reviewed contract limitations.

## Rollback And Stop

Rollback is removal of the unadopted versioned mapping while retaining v1
behavior. Stop on unresolved schema ownership, incompatible product consumer,
missing acceptance owner, privacy leakage, or any attempt to infer runtime
authority from engineering goals.
