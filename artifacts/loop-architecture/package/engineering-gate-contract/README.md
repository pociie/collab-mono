# Engineering Gate Contract

## Purpose

`engineering-gate/v1` is the provider-neutral, report-only contract for gates
bound to workflow edges, lifecycle transitions, protected resources, effects,
HITL holds, progressive waves, and postconditions. It separates reusable gate
definitions, exact bindings, acyclic gate sets, evaluation, authority,
activation, postcondition, and exception receipts.

## Package Layout

```text
engineering-gate-contract/
  README.md
  vocabularies/engineering-gate-pattern-catalog.json
  fixtures/adapter-compatibility-fixtures.json
  schemas/engineering-gate.schema.json
  examples/engineering-gate.example.json
  scripts/check_engineering_gate.cjs
  scripts/test_check_engineering_gate.cjs
```

## Role Separation

Checks produce evidence. Rubrics classify evidence. Definitions own reusable
policy semantics. Bindings own exact placement. Sets own member topology and
aggregation. Orchestrators schedule evaluation. Authority owners permit a
bounded effect. Activation owners attempt one direct successor. Postcondition
owners read back and reconcile. HITL supplies one human decision receipt but
never opens the gate by itself.

## Guaranteed And Discovered Evidence

The schema, checker, fixture, and governance are guaranteed local references.
Current candidate, base, environment, policy, evidence, authority, lock,
external effect, human decision, and postcondition state are discovered
evidence. Passing the example does not open any workflow edge.

## Governance And Guardrails

Governance owns applicability, failure policy, authority class, exception,
conflict precedence, direct successor, and lifecycle promotion. Guardrails
enforce exact definition/binding identity, acyclic dependencies, qualified
`any_of` and competence/independence-aware `quorum`, deterministic
aggregation, sealed applicability, separate dependency, evaluation,
scheduling, and conflict order, freshness, exact HITL correlation, and unique
current evaluation, authority, and postcondition receipts. Declared dependency
order is checked against actual evaluation timestamps and terminal predecessor
receipts. HITL bindings resolve request, decision, authority, candidate and
gate digests. Quorum count, member identity, competence/independence digests,
correlation keys, eligibility, veto, dissent, and tie disposition are explicit. Priority never
overrides denial, authority, expiry, dependency, resource lock, or policy
precedence.

## Gate-Set Mechanism

```text
definition + exact workflow/effect binding
  -> applicable member graph
  -> dependency-ready evaluation schedule
  -> normalized member states
  -> policy-owned aggregate disposition
  -> separate positive authority
  -> fresh pre-activation reread
  -> activation receipt
  -> postcondition and reconciliation receipt
```

Safe short-circuiting must retain each unevaluated member and lost diagnostic
coverage, and report-only short-circuiting is permitted only after an evaluated
closed member already determines denial. `unavailable`, timeout, stale
evidence, silence, and transport success never imply `open`. HITL keeps the
original member held; its response only triggers fresh evaluation. Exceptions
are exact to the binding, candidate, effect, and positive authority receipt;
they are expiring, revocable, audited records and never mutate the base policy.

## Adapter Compatibility Fixtures

The adapter corpus covers harness hooks, phase acceptance, human decisions,
and instruction admission. Positive source receipts require fresh generic gate
evaluation; negative states block and unknown states hold. No mapping may open
a gate directly or acquire authority. The edge corpus also preserves evaluator
unavailability, policy-distribution drift, stale HITL resume, expired exception,
partial activation, failed postcondition, and resource-lock conflict. Provider-
specific runtime parity remains a separate adoption prerequisite.

## Validation

```sh
node artifacts/loop-architecture/package/engineering-gate-contract/scripts/test_check_engineering_gate.cjs

node artifacts/loop-architecture/package/engineering-gate-contract/scripts/check_engineering_gate.cjs \
  --input artifacts/loop-architecture/package/engineering-gate-contract/examples/engineering-gate.example.json \
  --pretty
```

## Lifecycle

Version 1 is `report_only`: activation records must remain candidate-only and
`activationPerformed: false`. Enforced adoption requires provider parity,
positive/negative/stale/unavailable/HITL/exception/partial-effect cohorts,
false allow/block review, lock and wave recovery, independent validation,
policy/effect-owner acceptance, migration, observability, and rollback.

## Related Governance

- [Engineering Gate Governance](../../core/engineering-gate-governance.md)
- [Human Decision Loop Contract](../human-decision-loop-contract/README.md)
- [Instruction Execution Admission Contract](../instruction-execution-admission-contract/README.md)
- [Phase Acceptance Gate Governance](../../core/phase-acceptance-gate-governance.md)
- [Engineering Calibration And Review Readiness Contract](../engineering-calibration-readiness-contract/README.md)
