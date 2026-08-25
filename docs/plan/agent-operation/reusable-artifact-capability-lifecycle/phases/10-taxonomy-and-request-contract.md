# Phase 10: Taxonomy Reconciliation And Request Contract

- Phase ID: `reusable-artifact-capability-lifecycle-10`
- Plan status: `planned`
- Predecessor: `none`
- Successor: `reusable-artifact-capability-lifecycle-20`
- Authority effect: `none`

## Purpose

Reconcile specialization/base-class invariants and define the exact request,
inventory revision, objective, capability, scope, risk, effect, and context
budget needed for deterministic discovery.

## Work

- reject an inventory unit whose specialization belongs to another base class;
- stop classifying a contract package as the context projection or memory
  policy that the package merely governs;
- define closed request and disposition vocabularies;
- bind every request to the exact inventory source snapshot digest;
- preserve unknown scope, owner, consumer, validation, and capability facts.

## Completion Evidence

- focused catalog/inventory tests, including mismatched-specialization
  negative coverage;
- request schema, example, checker, and privacy-negative tests;
- regenerated inventory and generated-view parity.

## Stop Conditions

Stop on catalog drift, recursive generated input, invented responsibility
ownership, inferred team/personal scope, or stale inventory digest.
