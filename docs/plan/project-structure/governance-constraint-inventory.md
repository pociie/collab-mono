# Governance Constraint Inventory

Status: historical governance inventory evidence. Current root command
ownership is defined by
`docs/plan/project-structure/root-package-script-surface-loop-plan.md`; removed
`ci:governance-policy:*` convenience aliases and `config/ci/**` paths retained
below are historical examples unless repeated by current governance or
`config/cicd/**` documentation.

## Purpose

This inventory records the governance constraints currently expressed in the
`collab-mono-project-structure-reorg` worktree. It is the Slice 1 output for
`docs/plan/project-structure/governance-constraint-tooling-plan.md`.

The inventory is not a second catalog. The catalog remains the machine-readable
source for rule metadata. This document is the review surface that explains how
the rules are grouped by constraint type, source of truth, and promotion state.

Catalog rule count: `62`

## Source Evidence

Primary sources:

- `governance/catalog/governance-rule-catalog.json`;
- `governance/**`;
- `governance/tools/dependency-cruiser/**`;
- `governance/policy/opa/**`;
- `config/project-structure/module-boundary-map.mjs`;
- `config/ci/**`;
- `.woodpecker/**`;
- `package.json`;
- `tsconfig.json`;
- `turbo.json`.

Generated evidence:

- `.tmp/governance/catalog-report.json`;
- `.tmp/governance/constraint-inventory-report.json`;
- `.tmp/governance/dependency-cruiser/report.json`;
- `.tmp/governance/dependency-cruiser/layer-parity-report.json`;
- `.tmp/governance/governance-completion-report.json`;
- `.tmp/governance/openssf-scorecard/scorecard.json`;
- `.tmp/governance/opa/governance-policy-input.json`;
- `.tmp/governance/opa/governance-policy-report.json`;
- `.tmp/governance/policy-tooling-validation-report.json`;
- `.tmp/ci-woodpecker/github-scorecard-token-preflight.json`.

## Inventory Summary

| Constraint Type    | Source Of Truth      | Mode          | Rule Count |
| ------------------ | -------------------- | ------------- | ---------- |
| `cicd-contract`    | `node`               | `strict`      | 6          |
| `import-graph`     | `dependency-cruiser` | `report-only` | 2          |
| `import-graph`     | `dependency-cruiser` | `strict`      | 2          |
| `import-graph`     | `dependency-cruiser` | `warning`     | 2          |
| `import-graph`     | `node`               | `strict`      | 4          |
| `package-metadata` | `node`               | `report-only` | 1          |
| `package-metadata` | `node`               | `strict`      | 11         |
| `policy-decision`  | `node`               | `report-only` | 14         |
| `policy-decision`  | `node`               | `strict`      | 13         |
| `policy-decision`  | `opa`                | `report-only` | 1          |
| `security-posture` | `openssf-scorecard`  | `report-only` | 1          |
| `security-posture` | `openssf-scorecard`  | `warning`     | 3          |

## Constraint Inventory

| Rule ID                              | Category               | Type             | Source Of Truth    | Mode        | Failure Handling | Layer     | Evidence Owner                                                                 |
| ------------------------------------ | ---------------------- | ---------------- | ------------------ | ----------- | ---------------- | --------- | ------------------------------------------------------------------------------ |
| GOV-RUNNER-001                       | governance-process     | policy-decision  | node               | strict      | strict           | framework | governance/governance-fitness.mjs                                              |
| GOV-MODULE-001                       | module-boundaries      | package-metadata | node               | strict      | strict           | team      | governance/module-boundaries/module-naming-fitness.mjs                         |
| GOV-MODULE-002                       | module-boundaries      | package-metadata | node               | strict      | strict           | team      | governance/module-boundaries/package-naming-fitness.mjs                        |
| GOV-MODULE-003                       | module-boundaries      | package-metadata | node               | strict      | strict           | team      | governance/module-boundaries/workspace-boundary-fitness.mjs                    |
| GOV-MODULE-004                       | module-boundaries      | import-graph     | node               | strict      | strict           | team      | governance/module-boundaries/import-path-fitness.mjs                           |
| GOV-MODULE-005                       | module-boundaries      | package-metadata | node               | strict      | strict           | team      | governance/module-boundaries/generated-artifact-boundary-fitness.mjs           |
| GOV-MODULE-006                       | module-boundaries      | package-metadata | node               | strict      | strict           | team      | governance/module-boundaries/package-manifest-fitness.mjs                      |
| GOV-MODULE-007                       | module-boundaries      | cicd-contract    | node               | strict      | strict           | team      | governance/module-boundaries/root-script-surface-fitness.mjs                   |
| GOV-MODULE-008                       | module-boundaries      | package-metadata | node               | report-only | report-only      | team      | governance/module-boundaries/package-manifest-policy-report.mjs                |
| GOV-DDD-001                          | ddd                    | policy-decision  | node               | strict      | strict           | team      | governance/ddd/module-responsibility-fitness.mjs                               |
| GOV-DDD-002                          | ddd                    | policy-decision  | node               | strict      | strict           | team      | governance/ddd/context-map-fitness.mjs                                         |
| GOV-TYPESCRIPT-001                   | typescript             | package-metadata | node               | strict      | strict           | framework | governance/typescript/typescript-eslint-config-fitness.mjs                     |
| GOV-SURFACE-001                      | public-surfaces        | package-metadata | node               | strict      | strict           | team      | governance/public-surfaces/package-export-surface-fitness.mjs                  |
| GOV-SURFACE-002                      | public-surfaces        | package-metadata | node               | strict      | strict           | team      | governance/public-surfaces/root-facade-fitness.mjs                             |
| GOV-SURFACE-003                      | public-surfaces        | package-metadata | node               | strict      | strict           | team      | governance/public-surfaces/package-public-import-fitness.mjs                   |
| GOV-SURFACE-004                      | public-surfaces        | package-metadata | node               | strict      | strict           | team      | governance/public-surfaces/feature-composition-surface-fitness.mjs             |
| GOV-HEX-001                          | hexagonal-architecture | package-metadata | node               | strict      | strict           | team      | governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs        |
| GOV-HEX-002                          | hexagonal-architecture | import-graph     | node               | strict      | strict           | team      | governance/hexagonal-architecture/component-layer-dependency-fitness.mjs       |
| GOV-HEX-003                          | hexagonal-architecture | import-graph     | node               | strict      | strict           | team      | governance/hexagonal-architecture/composition-boundary-fitness.mjs             |
| GOV-HEX-004                          | hexagonal-architecture | import-graph     | node               | strict      | strict           | team      | governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs       |
| GOV-WEB-001                          | web                    | cicd-contract    | node               | strict      | strict           | team      | governance/web/web-fitness.mjs                                                 |
| GOV-ENV-001                          | environment            | cicd-contract    | node               | strict      | strict           | team      | governance/environment/env-secret-boundary-fitness.mjs                         |
| GOV-ENV-002                          | environment            | cicd-contract    | node               | strict      | strict           | team      | governance/environment/vercel-env-ownership-fitness.mjs                        |
| GOV-ENV-003                          | environment            | cicd-contract    | node               | strict      | strict           | team      | governance/environment/development-webhook-production-fitness.mjs              |
| GOV-HARNESS-001                      | harness                | policy-decision  | node               | strict      | strict           | team      | governance/harness/harness-engineering-fitness.mjs                             |
| GOV-CONFIG-001                       | governance-process     | cicd-contract    | node               | strict      | strict           | framework | governance/config/config-script-ownership-fitness.mjs                          |
| GOV-DOCS-001                         | documentation          | policy-decision  | node               | strict      | strict           | team      | governance/documentation/module-documentation-fitness.mjs                      |
| GOV-DOCS-002                         | documentation          | policy-decision  | node               | strict      | strict           | team      | governance/documentation/engineering-operating-model-fitness.mjs               |
| GOV-DOCS-003                         | documentation          | policy-decision  | node               | strict      | strict           | team      | governance/documentation/github-issue-operations-fitness.mjs                   |
| GOV-DOCS-004                         | documentation          | policy-decision  | node               | strict      | strict           | team      | governance/documentation/reference-knowledge-fitness.mjs                       |
| GOV-DOCS-005                         | documentation          | policy-decision  | node               | strict      | strict           | team      | governance/documentation/artifact-knowledge-fitness.mjs                        |
| GOV-DOCS-006                         | documentation          | policy-decision  | node               | strict      | strict           | team      | governance/documentation/knowledge-repository-boundary-fitness.mjs             |
| GOV-DOCS-007                         | documentation          | policy-decision  | node               | strict      | strict           | team      | governance/documentation/knowledge-repository-gate-policy-fitness.mjs          |
| GOV-DOCS-008                         | documentation          | policy-decision  | node               | strict      | strict           | team      | governance/documentation/test-knowledge-repository-boundary-fitness.mjs        |
| GOV-DOCS-009                         | documentation          | policy-decision  | node               | strict      | strict           | team      | governance/documentation/test-knowledge-repository-gate-policy-fitness.mjs     |
| GOV-GITHUB-001                       | documentation          | policy-decision  | node               | strict      | strict           | team      | governance/github/github-ui-fitness.mjs                                        |
| GOV-GITHUB-002                       | documentation          | policy-decision  | node               | strict      | strict           | team      | governance/github/human-resources-project-management-fitness.mjs               |
| GOV-REFACTOR-001                     | refactor-coupling      | policy-decision  | node               | report-only | report-only      | team      | governance/refactor-coupling/refactor-coupling-fitness.mjs                     |
| GOV-REFACTOR-002                     | refactor-coupling      | policy-decision  | node               | report-only | report-only      | team      | governance/refactor-coupling/refactor-coupling-report.mjs                      |
| GOV-CATALOG-001                      | governance-process     | policy-decision  | node               | report-only | report-only      | framework | governance/catalog/governance-rule-catalog-fitness.mjs                         |
| GOV-INVENTORY-001                    | governance-process     | policy-decision  | node               | report-only | report-only      | framework | governance/catalog/governance-constraint-inventory-fitness.mjs                 |
| GOV-PROFILE-001                      | governance-process     | policy-decision  | node               | report-only | report-only      | framework | governance/profiles/governance-profile-report.mjs                              |
| GOV-WAIVER-001                       | governance-process     | policy-decision  | node               | report-only | report-only      | framework | governance/process/governance-waiver-fitness.mjs                               |
| GOV-SCORECARD-001                    | governance-process     | policy-decision  | node               | report-only | report-only      | framework | governance/report/governance-scorecard-report.mjs                              |
| GOV-COMPLETION-001                   | governance-process     | policy-decision  | node               | report-only | report-only      | framework | governance/report/governance-completion-report.mjs                             |
| GOV-TOOLCHAIN-PATHS-001              | governance-process     | policy-decision  | node               | report-only | report-only      | framework | governance/toolchain/governance-policy-tool-paths.mjs                          |
| GOV-TOOLCHAIN-INSTALL-001            | governance-process     | policy-decision  | node               | report-only | report-only      | framework | governance/toolchain/install-governance-policy-tools.mjs                       |
| GOV-POLICY-TOOLING-RUNNER-001        | governance-process     | policy-decision  | node               | report-only | report-only      | framework | governance/ci/run-governance-policy-tooling.mjs                                |
| GOV-POLICY-TOOLING-VALIDATION-001    | governance-process     | policy-decision  | node               | report-only | report-only      | framework | governance/ci/validate-governance-policy-tooling.mjs                           |
| GOV-DEPGRAPH-001                     | architecture           | import-graph     | dependency-cruiser | report-only | report-only      | team      | governance/tools/dependency-cruiser/dependency-cruiser-report.mjs              |
| GOV-DEPGRAPH-CONFIG-001              | architecture           | policy-decision  | node               | report-only | report-only      | team      | governance/tools/dependency-cruiser/dependency-cruiser-config-fitness.mjs      |
| GOV-DEPGRAPH-CYCLE-001               | architecture           | import-graph     | dependency-cruiser | report-only | warning          | team      | governance/tools/dependency-cruiser/dependency-cruiser-report.mjs              |
| GOV-DEPGRAPH-LAYER-001               | hexagonal-architecture | import-graph     | dependency-cruiser | strict      | strict           | team      | governance/tools/dependency-cruiser/dependency-cruiser-report.mjs              |
| GOV-DEPGRAPH-APPLICATION-ADAPTER-001 | hexagonal-architecture | import-graph     | dependency-cruiser | warning     | warning          | team      | governance/tools/dependency-cruiser/dependency-cruiser-report.mjs              |
| GOV-DEPGRAPH-LAYER-PARITY-001        | hexagonal-architecture | policy-decision  | node               | report-only | report-only      | team      | governance/tools/dependency-cruiser/dependency-cruiser-layer-parity-report.mjs |
| GOV-DEPGRAPH-PROD-TEST-001           | architecture           | import-graph     | dependency-cruiser | strict      | strict           | team      | governance/tools/dependency-cruiser/dependency-cruiser-report.mjs              |
| GOV-DEPGRAPH-INTERNAL-001            | ddd                    | import-graph     | dependency-cruiser | warning     | warning          | team      | governance/tools/dependency-cruiser/dependency-cruiser-report.mjs              |
| GOV-SECURITY-001                     | security               | security-posture | openssf-scorecard  | report-only | report-only      | team      | governance/tools/openssf-scorecard/openssf-scorecard-report.mjs                |
| GOV-SECURITY-BRANCH-PROTECTION-001   | security               | security-posture | openssf-scorecard  | warning     | warning          | team      | governance/tools/openssf-scorecard/openssf-scorecard-report.mjs                |
| GOV-SECURITY-CODE-REVIEW-001         | security               | security-posture | openssf-scorecard  | warning     | warning          | team      | governance/tools/openssf-scorecard/openssf-scorecard-report.mjs                |
| GOV-SECURITY-TOKEN-PERMISSIONS-001   | security               | security-posture | openssf-scorecard  | warning     | warning          | team      | governance/tools/openssf-scorecard/openssf-scorecard-report.mjs                |
| GOV-POLICY-001                       | governance-process     | policy-decision  | opa                | report-only | report-only      | team      | governance/policy/opa/opa-governance-report.mjs                                |

## Source Of Truth Decisions

`node` remains primary when a rule needs package metadata, boundary-map intent,
public surface semantics, local runtime ownership, documentation shape, or
project-specific generated artifact policy.

`dependency-cruiser` is primary for source import graph constraints. The current
strict families are `GOV-DEPGRAPH-LAYER-001` for domain layer direction and
`GOV-DEPGRAPH-PROD-TEST-001`; existing circular dependencies stay visible but
baseline-managed through `GOV-DEPGRAPH-CYCLE-001`. Application-to-adapter and
supporting-domain-to-core-internal checks are warning controls until their
boundary semantics are reviewed separately.

`openssf-scorecard` is the measurement source for repository security posture.
Branch Protection, Code Review, and Token Permissions are warning controls until
Woodpecker live evidence proves the private repository access path.

`opa` is the policy decision layer for structured evidence. It evaluates
catalog metadata, waiver expiry, dependency-cruiser evidence, OpenSSF policy
input, CI/CD ownership, and GitHub Scorecard token preflight input.

Woodpecker is the CI execution context for governance policy tooling even when
the catalog source of truth is another tool. Vercel can own gateway runtime and
secret-source configuration, but Woodpecker remains the OpenSSF and OPA
execution surface. The project no longer catalogs a separate Woodpecker live
evidence recovery handoff rule; the workflow contract is covered by OPA,
Woodpecker workflow validation, and policy-tooling validation.

## Remaining Promotion Work

- `GOV-DEPGRAPH-CYCLE-001`: classify or reduce the 16 baseline circular
  dependencies before moving beyond warning/report-only handling.
- `GOV-DEPGRAPH-CONFIG-001`: keep report-only while dependency-cruiser rule
  family mapping is reviewed as a governance handoff surface.
- `GOV-DEPGRAPH-APPLICATION-ADAPTER-001`: keep warning-only until legitimate
  composition or adapter wiring cases are reviewed.
- `GOV-DEPGRAPH-INTERNAL-001`: keep warning-only and dual-running with DDD
  context-map checks until internal bounded-context access semantics are
  reviewed.
- `GOV-SECURITY-001` and the OpenSSF warning controls: require real Woodpecker
  live evidence with private repository REST and GraphQL token preflight before
  strict or hard-gate promotion.
- `GOV-POLICY-001`: keep OPA report-only until policy readability, failure
  messages, and overlap with Node scripts are reviewed.
- `GOV-COMPLETION-001`: keep report-only while completion evidence remains a
  human handoff surface. It now validates the Woodpecker governance workflow
  wiring through workflow text, OpenSSF/OPA reports, token preflight evidence,
  and cutover verification evidence without a separate live evidence recovery
  bundle.
- `GOV-TOOLCHAIN-PATHS-001`, `GOV-TOOLCHAIN-INSTALL-001`,
  `GOV-POLICY-TOOLING-RUNNER-001`, and
  `GOV-POLICY-TOOLING-VALIDATION-001`: keep report-only while governance policy
  tooling remains an orchestration and evidence-readiness surface. Promote only
  after CLI provenance, checksum policy, and CI failure handling are reviewed.
- `GOV-INVENTORY-001`: keep report-only while the inventory is reviewed as a
  human handoff surface; promote later only if stale inventory becomes a real
  governance risk.

## Validation

Run:

```sh
npm run fitness:governance-catalog
npm run fitness:governance-inventory
npm run ci:governance-policy:local
```

The inventory fitness writes:

```text
.tmp/governance/constraint-inventory-report.json
```
