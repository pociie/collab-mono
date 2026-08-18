# Phase 1 — Deterministic Transition Admission Contract

Document role: `phase_execution_contract`.

## Entry Gate

- Phase 0 defines the ordered authority chain and non-authority boundary;
- exact local predecessor contracts and their limitations are identified;
- one writer owns the new package paths.

## Owned Scope

- add `assurance-authority-transition/v1` JSON schema;
- implement a pure evaluator with no network, filesystem, provider or Git I/O;
- report all structural/binding gaps and return the first actionable gate;
- add synthetic ready-for-integration and missing-authority fixtures;
- test exact binding, scope narrowing, distinct reviewers, stale/revoked
  authority, rejected reviews, retained limitations, effect envelope and
  integration/activation prerequisites;
- register the package in the loop artifact index and architecture checker.

## Completion Contract

- schema and evaluator agree on a closed packet shape;
- every decision returns `authorityEffect: none` and
  `acceptedAsEvidence: false`;
- integration readiness is not integration, and activation readiness is not
  activation or observed convergence;
- synthetic success cannot be mistaken for repository approval.

## Validation

```sh
python3 -m unittest discover \
  -s artifacts/loop-architecture/package/assurance-authority-transition-contract/scripts \
  -p 'test_*.py'
python3 artifacts/loop-architecture/package/assurance-authority-transition-contract/scripts/check_assurance_authority_transition.py \
  --input artifacts/loop-architecture/package/assurance-authority-transition-contract/examples/ready-for-integration.synthetic.json
```

## Retry, Replan And External Blockers

One correction attempt is allowed per changed checker fingerprint. Structural
truth that requires an external source is represented as evidence input and
never inferred by the evaluator.

## Successor And Rollback

Accepted focused validation selects Phase 2. A contract ambiguity returns to
Phase 0 and keeps the package report-only.
