# dependency-cruiser Governance Review Plan

## Purpose

This document reviews the current dependency-cruiser findings as governance
constraints, not as a generic dependency report.

The goal is to decide which module dependency constraints should be owned by
dependency-cruiser, which should remain in Node fitness functions, and which
should run in dual mode until the project-structure reorganization stabilizes.

## Source Evidence

Command:

```sh
npm run fitness:dependency-cruiser:report
```

Current report:

```text
.tmp/governance/dependency-cruiser/report.json
```

Current config/catalog mapping report:

```text
.tmp/governance/dependency-cruiser/config-fitness-report.json
```

Current baseline:

```text
governance/tools/dependency-cruiser/dependency-cruiser-baseline.json
```

Current result:

| Rule                       | Severity | Count |
| -------------------------- | -------- | ----- |
| `no-circular-dependencies` | error    | 16    |

Baseline interpretation:

| Metric                      | Count |
| --------------------------- | ----- |
| known baseline violations   | 16    |
| new violations              | 0     |
| retired baseline violations | 0     |

The current baseline makes existing circular dependencies visible without
turning them into blockers. A future report with `newViolationCount > 0` means
new dependency drift was introduced after the baseline and must be reviewed
before any promotion decision.

No current findings were reported for:

- `domain-must-not-depend-on-adapters`;
- `domain-must-not-depend-on-composition`;
- `application-must-not-depend-on-adapter-implementation`;
- `supporting-domain-must-not-access-core-domain-internals`;
- `production-code-must-not-import-tests`.

## Constraint Ownership Decision

| Constraint Family                         | Tool Ownership                             | Decision                                                                                                              |
| ----------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| circular dependency detection             | dependency-cruiser primary                 | `GOV-DEPGRAPH-CYCLE-001`; warning candidate after baseline review                                                     |
| domain layer import direction             | dependency-cruiser primary, Node secondary | `GOV-DEPGRAPH-LAYER-001`; promoted to strict after parity-clean Node review                                           |
| application adapter implementation access | dependency-cruiser primary, Node secondary | `GOV-DEPGRAPH-APPLICATION-ADAPTER-001`; warning before strict while composition/adapter wiring semantics are reviewed |
| module shape and expected folders         | Node fitness primary                       | keep Node; dependency-cruiser cannot inspect missing folders or package intent                                        |
| context-map package relationships         | Node primary, dependency-cruiser secondary | Node owns declared context policy; dependency-cruiser supplies actual import evidence                                 |
| package public imports                    | Node primary, dependency-cruiser secondary | Node owns package export semantics; dependency-cruiser can catch direct internal source imports                       |
| production-to-test imports                | dependency-cruiser primary                 | `GOV-DEPGRAPH-PROD-TEST-001`; strict candidate after false-positive review                                            |
| supporting-domain to core internals       | dependency-cruiser secondary, Node primary | `GOV-DEPGRAPH-INTERNAL-001`; warning before strict after context-map parity review                                    |

## Catalog Split

The dependency graph governance surface is now split this way:

| Rule ID                                | Tool Rule Family                                          | Current Evidence                                          | Promotion Review     |
| -------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------- | -------------------- |
| `GOV-DEPGRAPH-001`                     | `all`                                                     | total report summary                                      | `keep-report-only`   |
| `GOV-DEPGRAPH-CONFIG-001`              | config/catalog mapping                                    | 6 configured rules mapped to governance families          | `keep-report-only`   |
| `GOV-DEPGRAPH-CYCLE-001`               | `no-circular-dependencies`                                | 16 known, 0 new                                           | `warning`            |
| `GOV-DEPGRAPH-LAYER-001`               | `domain-layer-direction`                                  | 0 findings across 2 configured domain rules; parity-clean | promoted to `strict` |
| `GOV-DEPGRAPH-APPLICATION-ADAPTER-001` | `application-adapter-access`                              | 0 findings                                                | `warning`            |
| `GOV-DEPGRAPH-PROD-TEST-001`           | `production-code-must-not-import-tests`                   | 0 findings                                                | promoted to `strict` |
| `GOV-DEPGRAPH-INTERNAL-001`            | `supporting-domain-must-not-access-core-domain-internals` | 0 findings                                                | `warning`            |

The scorecard reads the same dependency-cruiser report for the import graph
rule IDs, but each family rule receives only the relevant `ruleFamilies`
evidence.

`GOV-DEPGRAPH-CONFIG-001` protects the mapping between
`dependency-cruiser.config.cjs`, `dependency-cruiser-rule-families.mjs`, and
the catalog. It prevents a dependency-cruiser rule from being added or removed
without a governance rule family and promotion review.

OPA also consumes that config mapping report as
`reports.dependencyCruiserConfig`. `dependency_cruiser.rego` requires the config
mapping to pass before allowing dependency-cruiser governance, so import graph
policy cannot be considered healthy if the rule-family mapping is stale.

## Layer Parity Evidence

Layer strict promotion is supported by a parity report:

```text
.tmp/governance/dependency-cruiser/layer-parity-report.json
```

Command:

```sh
npm run fitness:dependency-cruiser:layer-parity
```

Current result:

| Evidence                                                                   | Status                          |
| -------------------------------------------------------------------------- | ------------------------------- |
| `component-layer-dependency-fitness.mjs --strict`                          | pass                            |
| `composition-boundary-fitness.mjs --strict`                                | pass                            |
| dependency-cruiser `domain-must-not-depend-on-adapters`                    | 0 findings                      |
| dependency-cruiser `domain-must-not-depend-on-composition`                 | 0 findings                      |
| dependency-cruiser `application-must-not-depend-on-adapter-implementation` | 0 findings as warning candidate |
| replacement decision                                                       | `dual-run`                      |
| strict promotion candidate                                                 | `true`                          |

The parity decision is intentionally `dual-run`, not full replacement:

- dependency-cruiser is the preferred source for direct source import
  direction;
- Node fitness still covers framework/runtime imports and composition-surface
  semantics that dependency-cruiser does not fully express yet.

## Current Circular Findings

| #   | Area                                  | From                                         | To                                                 | Initial Classification                                            |
| --- | ------------------------------------- | -------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------- |
| 1   | agent-runtime adapter model execution | `cli-workflow-ai-client.ts`                  | `local-skill-context.ts`                           | review cycle direction; likely extraction or port split candidate |
| 2   | agent-runtime application assembly    | `chat-runtime-assembly.ts`                   | `build-handoff-context-package.ts`                 | review application orchestration aggregation                      |
| 3   | agent-runtime application assembly    | `chat-runtime-assembly.ts`                   | `runtime-capability-load-planning.ts`              | review planner/assembly dependency direction                      |
| 4   | agent-runtime application/read-model  | `plan-dynamic-workflow.ts`                   | `read-model.ts`                                    | review inbound port/read-model coupling                           |
| 5   | agent-runtime outbound port           | `agent-runtime-driver.ts`                    | `runtime-tool-projection.ts`                       | review port-to-projection dependency direction                    |
| 6   | agent-runtime context package domain  | `context-package-support.ts`                 | `context-package.ts`                               | review domain value object split                                  |
| 7   | agent-runtime handoff domain          | `handoff-package-readiness.ts`               | `handoff-package.ts`                               | review readiness helper placement                                 |
| 8   | agent-runtime runtime session domain  | `chat-runtime-policy.ts`                     | `runtime-agent-profile.ts`                         | review policy/profile mutual dependency                           |
| 9   | agent-runtime runtime session domain  | `runtime-execution-plan.ts`                  | `runtime-workspace-requirement.ts`                 | review domain aggregate/value object direction                    |
| 10  | agent-runtime tooling domain          | `tool-capability-access.ts`                  | `tool-capability-set.ts`                           | review capability access/set split                                |
| 11  | conversation execution domain         | `agent-workflow-route-contract.ts`           | `agent-workflow-route-governance.domain-policy.ts` | review contract/policy direction                                  |
| 12  | conversation execution domain         | `agent-workflow-route-contract.ts`           | `route-control-plane.domain-policy.ts`             | review contract/control-plane dependency                          |
| 13  | conversation execution domain         | `coordination-request.ts`                    | `workflow-control-surface.ts`                      | review request/control-surface direction                          |
| 14  | conversation execution domain         | `execution-plan.ts`                          | `execution.ts`                                     | review aggregate/value object direction                           |
| 15  | conversation input domain             | `instruction-intent.ts`                      | `request-surface-signal.ts`                        | review intent/signal type ownership                               |
| 16  | chat-gateway prompt run route         | `prompt-run-route-execution-base-handoff.ts` | `prompt-run-route-execution-handoff-types.ts`      | review type extraction and runtime base dependency                |

## Replacement Review

| Existing Fitness                         | dependency-cruiser Replacement Potential     | Decision                                                                        |
| ---------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------- |
| `component-layer-dependency-fitness.mjs` | high for direct import-direction checks      | dual-run now; move source import rules to dependency-cruiser after parity check |
| `composition-boundary-fitness.mjs`       | medium for composition imports               | dual-run; keep Node for composition ownership semantics                         |
| `context-map-fitness.mjs`                | medium for actual source dependency evidence | dual-run; keep Node for declared context relationship policy                    |
| `package-public-import-fitness.mjs`      | medium for internal source import detection  | dual-run; keep Node for export-map and package metadata checks                  |
| future circular dependency custom script | full replacement                             | do not add custom Node cycle detection; use dependency-cruiser                  |

## Promotion Path

1. Keep `GOV-DEPGRAPH-001` as report-only while the 16 baseline cycles are
   classified. New dependency-cruiser findings are no longer mixed into the
   baseline; they appear under `newViolations`.
2. Use the split dependency-cruiser catalog entries for promotion decisions:
   - `GOV-DEPGRAPH-CYCLE-001`;
   - `GOV-DEPGRAPH-LAYER-001`;
   - `GOV-DEPGRAPH-APPLICATION-ADAPTER-001`;
   - `GOV-DEPGRAPH-PROD-TEST-001`;
   - `GOV-DEPGRAPH-INTERNAL-001`.
3. `production-code-must-not-import-tests` has been promoted first because it
   remains clean and represents objective build/runtime hygiene.
4. Keep application-adapter access warning-only until legitimate composition or
   adapter wiring cases are reviewed.
5. Promote domain layer-direction rules after parity with Node fitness is
   proven.
6. Keep circular dependency rules warning-only until existing cycles are either
   fixed, waived with expiry, or isolated to an accepted transitional list.

## Validation

Use:

```sh
npm run fitness:dependency-cruiser:report
npm run fitness:dependency-cruiser:config
npm run fitness:dependency-cruiser:layer-parity
node governance/catalog/governance-rule-catalog-fitness.mjs
node governance/report/governance-scorecard-report.mjs
```

Do not add dependency-cruiser findings to `npm run fitness` as blockers until a
rule-family-specific promotion decision exists.

OPA also evaluates baseline stability through
`governance/policy/opa/dependency_cruiser.rego`. The policy allows the current
report-only dependency graph evidence only when `newViolationCount == 0`.
The same policy now exposes strict dependency-cruiser family violations through
`dependency_cruiser_strict_violation`. When `GOV-DEPGRAPH-LAYER-001` is strict,
OPA also requires the layer parity report to be present, `parity-clean`, and a
`strictPromotionCandidate`.

## Strict Promotion Record

### `GOV-DEPGRAPH-LAYER-001`

Promoted:

- `currentMode`: `strict`;
- `blocking`: `true`;
- `failureHandling`: `strict`;
- source of truth: dependency-cruiser constraint family
  `domain-layer-direction`;
- promotion evidence:
  `.tmp/governance/dependency-cruiser/layer-parity-report.json`.

Current evidence:

| Metric                      | Count          |
| --------------------------- | -------------- |
| layer family violations     | 0              |
| layer family new violations | 0              |
| parity status               | `parity-clean` |
| replacement decision        | `dual-run`     |

Node layer/composition fitness remains in the loop as secondary evidence. The
dependency-cruiser rules are now the primary import-graph control, but the Node
fitness scripts still cover framework/runtime and composition-surface semantics.

### `GOV-DEPGRAPH-PROD-TEST-001`

Promoted:

- `currentMode`: `strict`;
- `blocking`: `true`;
- `failureHandling`: `strict`;
- source of truth: dependency-cruiser rule
  `production-code-must-not-import-tests`.

Current evidence:

| Metric                | Count |
| --------------------- | ----- |
| family violations     | 0     |
| family new violations | 0     |

The governance scorecard remains healthy because this strict family is clean.
If production code starts importing test, tests, or fixtures paths,
`governance-scorecard-report.mjs` records a blocking violation and
`validate-governance-policy-tooling.mjs` fails.
