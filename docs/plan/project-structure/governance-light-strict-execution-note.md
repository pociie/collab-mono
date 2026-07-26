# Governance Light Strict Execution Note

Status: historical light-strict execution evidence. Current root command
ownership is defined by
`docs/plan/project-structure/root-package-script-surface-loop-plan.md`; removed
`ci:governance-policy:*` convenience aliases retained below are historical
examples unless repeated by current `.woodpecker/**` or governance
documentation.

## Purpose

This note records the report-only pre-route workflow evidence for the light
strict expansion track in
`docs/plan/project-structure/governance-constraint-tooling-plan.md`.

It is not a hard gate, runtime route contract, or persisted agent lifecycle
state. It exists so the governance slice can reuse the
`artifacts/loop-architecture/core/pre-route-workflow-resolution.md` discipline
without adding a standing agent team.

## Source Evidence

- `docs/plan/project-structure/governance-constraint-tooling-plan.md`
- `docs/plan/project-structure/dependency-cruiser-governance-review-plan.md`
- `docs/plan/project-structure/governance-constraint-inventory.md`
- `governance/catalog/governance-rule-catalog.json`
- `governance/tools/dependency-cruiser/dependency-cruiser-rule-families.mjs`
- `governance/policy/opa/catalog.rego`
- `governance/policy/opa/openssf.rego`
- `.tmp/governance/dependency-cruiser/report.json`
- `.tmp/governance/dependency-cruiser/layer-parity-report.json`
- `.tmp/governance/opa/governance-policy-report.json`
- `.tmp/governance/governance-scorecard.json`

## Workflow Architecture

| Work Area                           | Pattern                   | Output Contract                                                              | Subagent Decision                                                                   |
| ----------------------------------- | ------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| dependency-cruiser strict expansion | `pipeline`                | rule-family split, catalog mode decision, dependency-cruiser report evidence | no subagent required; current findings are clean except the known circular baseline |
| dependency graph review             | optional `fan_out_fan_in` | accepted, deferred, and rejected promotion notes                             | deferred until a new finding or ambiguous family classification appears             |
| OpenSSF+OPA promotion boundary      | `generator_validator`     | Rego boundary plus one targeted negative test                                | no subagent required; threshold semantics did not change                            |
| CI/CD live evidence                 | `pipeline`                | Woodpecker next-action report and completion evidence                        | deferred until `WOODPECKER_TOKEN` is available                                      |

## Fan-in Summary

Accepted promotions and controls:

- `GOV-DEPGRAPH-LAYER-001` remains strict for `domain-layer-direction`.
- `GOV-DEPGRAPH-PROD-TEST-001` remains strict for
  `production-code-must-not-import-tests`.
- `GOV-DEPGRAPH-APPLICATION-ADAPTER-001` is warning-only for
  `application-adapter-access`.
- `GOV-DEPGRAPH-INTERNAL-001` is warning-only for internal bounded-context
  access.
- OpenSSF aggregate posture remains report-only.
- OpenSSF Branch Protection, Code Review, and Token Permissions remain warning
  controls.
- OPA blocks strict, blocking, or hard-gate security promotion without live
  Woodpecker OpenSSF evidence.

Rejected or deferred promotions:

- circular dependency governance stays report-only with warning handling because
  16 current cycles are known baseline debt;
- application-to-adapter access is not strict until composition or adapter
  wiring semantics are reviewed;
- supporting-domain to core-domain internals is not strict until context-map
  parity review is completed;
- OpenSSF security checks are not strict until Woodpecker live evidence is
  routinely available.

## Validation Evidence

Validated commands:

```sh
npm run fitness:governance-catalog
npm run fitness:governance-inventory
npm run fitness:dependency-cruiser:config
npm run fitness:dependency-cruiser:report
npm run fitness:dependency-cruiser:layer-parity
governance/toolchain/opa/bin/opa test governance/policy/opa --format pretty
npm run fitness:opa:report
npm run ci:governance-policy:local
```

Current report state:

- governance catalog: `44` rules;
- dependency-cruiser: `16` known circular violations, `0` new violations;
- governance scorecard: `healthy`;
- OPA tests: `20/20`;
- completion report: `evidence-required` because live Woodpecker OpenSSF
  evidence still requires `WOODPECKER_TOKEN`.

## Stop Conditions

Stop before stricter enforcement when:

- a dependency-cruiser family has new unclassified findings;
- a warning rule needs domain, composition, or context-map interpretation;
- OpenSSF evidence is local, skipped, or missing private repository token
  preflight;
- a proposed rule would become hard gate without owner, evidence, failure
  handling, waiver policy, and rollback path;
- a subagent role lacks a distinct output contract.
