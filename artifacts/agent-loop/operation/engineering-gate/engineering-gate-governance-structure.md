# Engineering Gate Governance Structure

## Purpose

This report-only operation builds and evaluates exact engineering gate
bindings and acyclic gate sets across workflow edges, lifecycle transitions,
protected resources, effects, HITL holds, progressive waves, postconditions,
and reconciliation. It reports what would be open, closed, held, routed,
expired, unavailable, or not applicable; it never opens a live successor.

## Entry And Exit

Entry requires current six-mode routing, a controlled edge/resource/effect,
candidate/base/environment digests, reusable definition, exact binding,
applicability, policy/rubric, owners, failure semantics, validity, dependencies,
ordering fields, direct successor, and reconciliation path.

Exit preserves member and aggregate states, unevaluated diagnostic coverage,
separate evaluation and authority receipts, a candidate-only activation record,
postcondition status, exceptions, HITL correlation, drift, and recovery needs.

## Workflow

```text
pre-route and controlled-target binding
  -> definition/binding applicability
  -> dependency-ready gate-set schedule
  -> normalized member evaluations
  -> policy-owned aggregate disposition
  -> HITL/authority hold when assigned
  -> fresh pre-activation reread candidate
  -> candidate-only activation record
  -> postcondition and reconciliation projection
  -> settlement
```

Dependency order, evaluation order, schedule priority, and conflict precedence
are separate inputs. Priority affects capacity only and cannot override denial,
authority, expiry, dependency, lock, or policy.

## Role Separation

Checks and rubrics own evidence and classification. The specialist owns
definition/binding/set validation and deterministic aggregation. Policy,
authority, HITL, activation, effect, acceptance, postcondition, and settlement
owners keep their existing responsibilities. Orchestration moves evidence but
does not create permission.

## Guaranteed And Discovered Evidence

Guaranteed local references are the core governance, contract, schema,
checker, example, and this structure. Current provider state, candidate/base,
policy, evaluator result, authority, lock, human response, effect read-back,
postcondition, and reconciliation are discovered. A passing report is not an
activated gate.

## Governance And Guardrails

Governance assigns applicability, failure, authority, exception, conflict,
activation, and promotion owners. Guardrails enforce exact bindings, acyclic
sets, qualified alternatives/quorum, deterministic state aggregation,
freshness, HITL correlation, exception expiry, distinct receipts, retained
short-circuit diagnostics, and `activationPerformed: false`.

## Stop Conditions

Stop or hold when definition, binding, owner, applicability, dependency,
ordering, failure, authority, validity, exception, resource lock, direct
successor, postcondition, or reconciliation is missing or conflicting. Never
turn unavailable evaluation, timeout, node completion, vote count, priority,
or stale human response into `open`.

## Validation

Use the engineering-gate contract test/checker and the common loop package,
link, registry, composition, and architecture fitness checks. Enforced adoption
is a separate specialized-owner transition.
