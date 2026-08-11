# Runtime Capability Progressive Disclosure Foundation Delivery

## Identity

- Plan:
  `docs/plan/context/runtime-capability-progressive-disclosure-work-order.md`
- Readiness:
  `docs/plan/context/runtime-capability-progressive-disclosure/readiness/foundation-a-b-readiness.md`
- Slice: `runtime-context-disclosure-foundation-a-b`
- Status: completed
- Source-control action: none

## Delivered Outcome

- Added the report-only `runtime-context-discovery` executable loop package
  with authority-bounded project profile references and a reusable operation
  skill.
- Added Agent Runtime domain language for sanitized capability indexes,
  disclosure levels, advisory candidates, deterministic budgets, admissions,
  rejection reasons, usage, and authority-free snapshots.
- Added outbound discovery/selector ports and a report-only inbound planning
  contract with an injected application use case.
- Preserved the current eager artifact reader, prompt execution, public
  response, manifest, tool approval, and Gateway behavior.

## Behavior Evidence

The domain tests prove:

- known descriptors can be admitted without authority effect;
- unknown ids, unsupported levels, duplicate candidates, and already disclosed
  levels are rejected;
- round, candidate, admitted-item, body-item, and token budgets fail closed;
- descriptor and admission snapshots isolate internal state from mutation;
- the application use case calls injected discovery and selector ports before
  applying deterministic admission.

## Validation

- focused: `npm --prefix apps/components/core-domain/agent-runtime test -- domain/runtime-context-discovery test/plan-runtime-context-disclosure-use-case.test.ts`
  -> 2 files, 6 tests passed
- typecheck: `npm --prefix apps/components/core-domain/agent-runtime run typecheck`
  -> passed
- full package: `npm --prefix apps/components/core-domain/agent-runtime test -- --reporter=dot`
  -> 113 files, 1237 tests passed
- loop package: `python3 artifacts/loop-architecture/scripts/loop_fitness.py artifacts/agent-loop/operation/runtime-context-discovery`
  -> 0 issues, 0 warnings
- skill shape: strict check -> 0 issues, 0 warnings
- agent composition: 7 loops and 18 project profiles -> passed
- loop architecture: strict check -> 0 issues, 0 warnings
- architecture imports: new domain/application/Gateway forbidden-import
  searches -> no findings
- hexagonal structure: 0 issues; 34 existing migration warnings for generated
  directories and flat application files, none introduced by this slice
- diff hygiene: `git diff --check` -> passed

## Compatibility And Residual Scope

- Compatibility status: behavior-preserving and additive
- Effective runtime change: none
- Residual phases: repository discovery adapter, model selector, Gateway shadow
  loop, parity/rollout
- Next phase is not activated by this record; it needs its own phase-entry
  decision.
