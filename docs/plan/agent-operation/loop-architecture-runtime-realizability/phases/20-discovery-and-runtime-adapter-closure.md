# Phase 20 — Discovery And Runtime Adapter Closure

## Objective

Implement one typed anti-corruption adapter that produces current qualified
artifact candidates, evaluates the report-only Composition, and maps eligible
outputs into existing Chat Gateway and Agent Runtime preparation without
moving runtime ownership into source artifacts.

## Entry Contract

- accepted Phase 10 request and engineering-context contracts;
- exact native descriptor roots and family qualification checkers;
- current Chat Gateway routing and Agent Runtime preparation ports;
- product-package typecheck and test readiness; and
- separate instruction-admission, capability, effect, validation, and
  acceptance owners.

## Allowed Changes

- a versioned candidate-projection contract with producer, snapshot,
  descriptor/checker digest, freshness, applicability, compatibility,
  invalidation, and failure fields;
- a Chat Gateway/Agent Runtime composition-layer adapter;
- a runtime-execution-preparation request and typed evidence return mapping;
- family-specific discovery adapters that preserve native semantic ownership;
- contract, transition, recovery, and parity tests; and
- bounded documentation and fitness registration.

Do not turn the Composition into a runtime service or use its report-only
decision as instruction admission, approval, assignment, or capability grant.

## Required Scenarios

- current compatible candidate and complete preparation;
- no candidate and explicit context request;
- stale descriptor or checker digest;
- Knowledge kind normalization and freshness conflict;
- unavailable Agent Architecture, Agent Swarm, Skill, Tool, or provider;
- incompatible Pattern–coordination–Architecture–Swarm tuple;
- pre-execution interruption, retry, recovery, and terminal hold;
- authority-required effect without approval; and
- changed runtime facts invalidating a prior projection.

## Exit Evidence

- complete typed edge graph from prompt projection to runtime preparation;
- bilateral producer-consumer contract tests at `E2` or higher;
- no-authority and no-runtime-state-in-source tests;
- failure, interruption, recovery, and receipt parity;
- exact source and runtime revision bindings; and
- independent adapter review.

## Rollback And Stop

Keep the adapter behind a no-effect feature or shadow boundary until a later
phase. Roll back by disabling the adapter and retaining existing runtime
routing. Stop on semantic loss, permission widening, non-deterministic source
loading, missing failure mapping, or product-package instability.
