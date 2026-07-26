# Governance Constraint Tooling Plan

Status: historical governance tooling plan. Current root command ownership is
defined by `docs/plan/project-structure/root-package-script-surface-loop-plan.md`;
removed `ci:governance-policy:*` convenience aliases and
`ci:validate-governance-policy-tooling:woodpecker` examples retained below are
historical unless repeated by current `.woodpecker/**` or governance
documentation.

## Purpose

This plan defines how to express project governance constraints with fit-for-purpose
tools in the current `collab-mono-project-structure-reorg` worktree.

The focus is not governance monitoring first. The focus is:

- identifying the constraints this project must enforce;
- selecting the right tool for each constraint;
- replacing or complementing custom fitness functions when a dedicated tool can
  express the same rule more accurately;
- keeping CLI tool locations stable under `resources/**` instead of temporary
  `.tmp/**` installation paths;
- making Woodpecker CI/CD enforce the constraints that protect build, deployment,
  supply-chain, and policy boundaries.

## Loop Architecture Alignment

Operate this work through the project-structure loop package:

- `artifacts/agents/project-structure/project-structure-governance-structure.md`
- `artifacts/agents/project-structure/skill/project-structure-reorg/SKILL.md`

Use common loop architecture principles:

- start new constraints as report-only evidence before promotion;
- keep framework-level governance reusable and context-free;
- keep project-specific module paths, tool commands, current violations, and CI
  wiring in `governance/**`, `config/ci/**`, `.woodpecker/**`, or this plan;
- promote only proven general principles into `artifacts/loop-architecture/**`.

The loop interpretation is:

| Loop Layer | Constraint Responsibility                                                                           |
| ---------- | --------------------------------------------------------------------------------------------------- |
| Framework  | rule lifecycle, report-only promotion discipline, waiver semantics, tool-backed evidence principles |
| Team       | project-structure constraints, module boundary policy, CI/CD governance wiring, toolchain ownership |
| Individual | inspected evidence, changed files, executed validations, report output, remaining risks             |

### Agent Workflow Architecture

Before executing a stricter governance slice, use
`artifacts/loop-architecture/core/pre-route-workflow-resolution.md` as the
workflow-shape reference. The goal is not to predefine a large standing agent
team. The goal is to choose the smallest architecture that matches the evidence
signals in the current slice.

For this plan, the default workflow is a bounded `pipeline` with two optional
nested patterns:

| Phase Evidence Signal                                                                 | Pattern               | Role Contract                                                                                                                    |
| ------------------------------------------------------------------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| ordered handoff from inventory to tool config to policy report                        | `pipeline`            | coordinator keeps the slice scope, source evidence, and stop conditions aligned                                                  |
| independent review of dependency graph, security posture, and CI/CD policy boundaries | `fan_out_fan_in`      | specialist reviewers produce short finding packets, then the coordinator synthesizes accepted, rejected, and unresolved findings |
| bounded policy or config change followed by validation                                | `generator_validator` | implementer changes the catalog/config/policy, validator runs only the targeted evidence commands                                |

Use subagents only when the work has separable evidence and a distinct output
contract. A subagent is useful for:

- dependency graph review: dependency-cruiser rule families, current findings,
  and Node fitness overlap;
- security policy review: OpenSSF normalized input, warning thresholds, token
  evidence requirements, and OPA policy boundaries;
- CI/CD evidence review: Woodpecker workflow ordering, Vercel gateway
  responsibility, secret-source boundaries, and completion evidence.

Do not add subagents for vague ownership, repeated reading of the same files, or
work that can be handled by one bounded edit. Keep pre-route workflow resolution
report-only until lifecycle hardening explicitly promotes it. If a slice reveals
`agent_inflation`, `missing_aggregation_policy`, `pattern_mismatch`, or
`hard_gate_too_early`, stop the promotion and update the plan or evidence
packet before enforcing the rule.

## Current State

Current tools and scripts exist but are still used mostly as reports:

| Surface              | Current State                                                                                                                                                                                                                                                                             | Gap                                                                                                                                               |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dependency-cruiser` | installed as a dev dependency, reports 16 baseline circular findings, has rule-family ownership recorded in the dependency-cruiser governance review, and now has config/catalog mapping fitness                                                                                          | live cycle remediation and internal-access promotion review remain before broader strict promotion                                                |
| OpenSSF Scorecard    | wrapper exists and CLI can be installed/run; Woodpecker has policy workflow wiring; Branch Protection, Code Review, and Token Permissions are mapped as warning controls                                                                                                                  | real Woodpecker execution with private-repo token preflight is still required before any OpenSSF check can become strict or a hard gate           |
| OPA/Rego             | wrapper and policy families evaluate catalog metadata, waiver expiry, dependency-cruiser report/config evidence, OpenSSF policy input, CI/CD ownership, and GitHub Scorecard token preflight evidence                                                                                     | real Woodpecker OpenSSF execution is still required before security controls can be promoted beyond warning/report-only                           |
| Node fitness scripts | many project-aware checks already exist under `governance/**`; catalog and inventory fitness now keep rule metadata discoverable                                                                                                                                                          | some import/dependency checks may still be better expressed through `dependency-cruiser`; policy checks may still be better expressed through OPA |
| CI/CD governance     | `.woodpecker/ci-governance-policy.yml` runs governance policy tools, including catalog, inventory, dependency-cruiser config mapping, dependency-cruiser report, OpenSSF, OPA, completion evidence, scorecard, and final validation                                                       | live Woodpecker OpenSSF execution still depends on reachable endpoint and private-repo token scope                                                |
| CLI installation     | `governance/toolchain/install-governance-policy-tools.mjs` now installs to `governance/toolchain/<tool>/bin`                                                                                                                                                                              | reports remain under `.tmp/**`; OpenSSF strict promotion still requires Woodpecker token evidence                                                 |
| Constraint inventory | `docs/plan/project-structure/governance-constraint-inventory.md` records all cataloged governance rules by type, source of truth, mode, and evidence owner                                                                                                                                | inventory remains report-only until it is reviewed as a required handoff surface                                                                  |
| Completion evidence  | `governance/report/governance-completion-report.mjs` writes `.tmp/governance/governance-completion-report.json` with the plan completion criteria split into satisfied, missing, and evidence-required states; Woodpecker workflow wiring is validated without a separate recovery bundle | local runs remain report-only until real Woodpecker OpenSSF execution and cutover verification evidence are routinely collected                   |

## Governance Theory Interpretation

Governance theory should be expressed as constraint design, not as decorative
process text.

### PMI Tailoring

PMI-style tailoring maps to control strength:

| Strength    | Meaning In This Repository                                    |
| ----------- | ------------------------------------------------------------- |
| Report-only | collect evidence without blocking current restructuring       |
| Warning     | show expected remediation but do not block until owner review |
| Strict      | fail the owning package or governance workflow                |
| Hard gate   | block merge, release, deployment, or policy rollout           |

### ISO/IEC 38500

Use the Evaluate / Direct / Monitor model this way:

| Activity | Tooling Meaning                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------- |
| Evaluate | run dependency-cruiser, OpenSSF Scorecard, OPA, and Node fitness to reveal current constraint drift  |
| Direct   | encode selected constraints in dependency-cruiser config, Rego policy, rule catalog, and CI workflow |
| Monitor  | keep generated reports and Woodpecker results as evidence after constraints are expressed            |

This plan emphasizes Evaluate and Direct first. Monitor becomes useful only
after the constraints are clearly expressed.

### COBIT Value / Risk / Resource

Every enforceable constraint should explain:

- `valueProtected`: what project value the rule protects;
- `riskIfFailed`: what failure or drift appears if the rule is broken;
- `maintenanceCost`: how expensive the rule is to keep accurate;
- `failureHandling`: warning, strict block, hard gate, or waiver.

These fields belong in `governance/catalog/governance-rule-catalog.json` when a
constraint is promoted from an implementation detail into project governance.

## Constraint Taxonomy

### 1. Module Dependency Constraints

Use `dependency-cruiser` as the primary tool when the rule is about imports or
dependency graph shape.

Candidate constraints:

| Constraint                                               | Preferred Tool                       | Existing Fitness Overlap                                             |
| -------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------- |
| no circular dependencies                                 | dependency-cruiser                   | may replace ad hoc cycle checks if any are added later               |
| `domain/` must not import `adapters/`                    | dependency-cruiser                   | complements `component-layer-dependency-fitness.mjs`                 |
| `domain/` must not import `composition/`                 | dependency-cruiser                   | complements `composition-boundary-fitness.mjs`                       |
| production code must not import tests or fixtures        | dependency-cruiser                   | can replace custom import scanning if current coverage is equivalent |
| supporting domains must not access core-domain internals | dependency-cruiser                   | complements DDD context map checks                                   |
| package consumers must import public entrypoints only    | dependency-cruiser plus Node fitness | Node remains useful for package metadata and export-map awareness    |

Decision rule:

- if the constraint is pure source-to-source import shape, prefer
  `dependency-cruiser`;
- if the constraint needs package metadata, boundary-map governance metadata, or
  generated artifact semantics, keep Node fitness as the source of truth;
- if both exist, classify the overlap and decide whether dependency-cruiser is
  `primary`, `secondary-evidence`, or `retired-candidate`.

### 2. DDD And Hexagonal Constraints

Use a layered approach:

| Constraint Type              | Source Of Truth                                                         |
| ---------------------------- | ----------------------------------------------------------------------- |
| bounded context registration | `config/project-structure/module-boundary-map.mjs` plus Node fitness    |
| subdomain placement          | Node fitness                                                            |
| layer import direction       | dependency-cruiser primary, Node fitness secondary during migration     |
| expected module folders      | Node fitness                                                            |
| root facade shape            | Node fitness                                                            |
| internal package access      | dependency-cruiser for imports, Node fitness for package public surface |

The goal is not to delete Node scripts prematurely. The goal is to stop using
custom scripts for graph rules that dependency-cruiser can express better.

### 3. Security And Supply-Chain Constraints

OpenSSF means Open Source Security Foundation, but in this repository the tool
integration refers to OpenSSF Scorecard.

Use OpenSSF Scorecard as the measurement tool and OPA as the project policy
decision layer.

OpenSSF Scorecard should measure:

- branch protection;
- code review posture;
- token permissions;
- dependency update posture;
- dangerous workflow patterns;
- pinned dependency/action posture where applicable;
- release/package security signals where applicable;
- binary artifact risk where applicable.

OPA should decide:

```rego
package governance.openssf

default allow := false

allow if {
  input.score >= 7
  input.checks["Branch-Protection"] >= 7
  input.checks["Code-Review"] >= 8
  input.checks["Token-Permissions"] >= 8
}
```

The exact thresholds must be introduced as report-only first. Do not use the
aggregate OpenSSF score as a hard gate. Promote reviewed individual checks.

### 4. CI/CD Deployment Constraints

Woodpecker is the execution engine. Vercel gateway provides a stable external
access path for Woodpecker OAuth/webhook/gateway access. Vercel should not be
treated as the OpenSSF execution engine.

CI/CD constraints to express:

| Constraint                                                                   | Tool / Fitness                                                                         |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Woodpecker governance workflow must install fixed governance tools           | `validate-woodpecker-workflows.mjs`                                                    |
| Woodpecker must inject `github_token` for OpenSSF private repo access        | `validate-woodpecker-repository-secrets.mjs` and governance policy workflow validation |
| Woodpecker must run OpenSSF live evidence in governance policy workflow      | `validate-governance-policy-tooling.mjs --woodpecker --require-live-openssf`           |
| OPA must evaluate policy through CLI in CI                                   | `validate-governance-policy-tooling.mjs --woodpecker`                                  |
| Vercel gateway env must not leak local operator secrets into committed files | `audit-vercel-env.mjs` and env boundary fitness                                        |
| Turborepo Remote Cache must use Vercel-managed secret sync into Woodpecker   | `audit-turborepo-ci.mjs` and remote-cache verifier                                     |
| deployment/local smoke must not depend on `develop/woodpecker.env`           | CI env validation and secret-source fitness                                            |

If a future command such as `npm run ci:governance-policy:vercel` is introduced,
it should not run OpenSSF directly on Vercel. It should trigger or validate the
Vercel-backed gateway/secret-sync contract used by Woodpecker.

### 5. Policy Decision Constraints

Use OPA for constraints that are policy decisions over structured evidence:

- Scorecard result threshold decisions;
- rule promotion readiness;
- waiver expiry and waiver completeness;
- whether a strict rule has owner/evidence/failure handling;
- whether security rules have live evidence before hard-gate promotion;
- whether CI/CD workflow evidence satisfies project deployment policy.

Keep Node wrappers responsible for:

- collecting local repository data;
- generating OPA input JSON;
- invoking OPA CLI;
- normalizing OPA output into `.tmp/governance/**` reports.

## Stable Toolchain Location Under `resources/**`

Replace `.tmp/governance/bin` as the default CLI installation target.

Target structure:

```text
governance/toolchain/
  README.md
  toolchain.manifest.json
  openssf-scorecard/
    README.md
    bin/
      .gitkeep
    provenance.json
  opa/
    README.md
    bin/
      .gitkeep
    provenance.json
```

Rules:

- actual downloaded binaries go under
  `governance/toolchain/<tool>/bin/`;
- binary files are ignored by git;
- `.gitkeep`, README, manifest, and provenance policy are tracked;
- reports stay under `.tmp/governance/**`;
- wrappers search governance-local bin paths first, then PATH;
- installer records version, source URL, checksum, command verification, and
  install path;
- CI uses the same governance-local bin paths so local and Woodpecker behavior
  match.

The fixed location makes the toolchain part of the project governance surface
without committing platform-specific binaries.

## Tool Replacement Review

Before replacing a Node fitness function with a dedicated tool, create a review
record with this shape:

| Field                | Meaning                                           |
| -------------------- | ------------------------------------------------- |
| `constraintId`       | stable governance rule id                         |
| `currentNodeFitness` | current script and behavior                       |
| `candidateToolRule`  | dependency-cruiser, OpenSSF, or OPA rule          |
| `coverageComparison` | same, broader, narrower, or different evidence    |
| `falsePositiveRisk`  | known false-positive risk                         |
| `falseNegativeRisk`  | known blind spots                                 |
| `decision`           | keep-node, replace-with-tool, dual-run, or retire |
| `promotionMode`      | report-only, warning, strict, hard gate           |

Initial review candidates:

| Node Fitness                             | Candidate Tool            | Expected Decision                                                                                                     |
| ---------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `component-layer-dependency-fitness.mjs` | dependency-cruiser        | dual-run, then move import-direction checks to dependency-cruiser                                                     |
| `composition-boundary-fitness.mjs`       | dependency-cruiser        | dual-run for import rules, keep Node for composition ownership metadata                                               |
| `context-map-fitness.mjs`                | dependency-cruiser        | dual-run; dependency-cruiser checks source imports, Node checks declared context relationships                        |
| `package-public-import-fitness.mjs`      | dependency-cruiser        | dual-run; Node remains for package export semantics                                                                   |
| `environment/**` fitness                 | OPA                       | keep Node collection, use OPA for decision policy only                                                                |
| governance promotion checks              | OPA                       | move decision logic to Rego after pilot policies are readable                                                         |
| dependency-cruiser rule-family mapping   | Node fitness plus catalog | keep Node; this verifies dependency-cruiser config, family metadata, and catalog ownership rather than source imports |

## Work Slices

### Immediate Track: Light Strict Expansion

The next execution track should strengthen the project without turning every
new tool finding into a blocker. Treat this as a light strict expansion:

- promote only dependency-cruiser rule families that already have clean current
  evidence or a stable baseline strategy;
- keep existing circular dependencies as a reviewed baseline and block only new
  unclassified findings;
- keep OpenSSF aggregate posture report-only and keep individual security checks
  at warning until Woodpecker live evidence is stable;
- use OPA to protect promotion boundaries rather than to create broad new
  security gates;
- avoid heavy learning or exhaustive test expansion while the project structure
  is still moving.

This track is complete when local governance validation proves the stricter
dependency-cruiser families, the OpenSSF warning policy, and OPA promotion
boundaries without requiring live Woodpecker evidence.

Recommended commands:

```sh
npm run fitness:dependency-cruiser:config
npm run fitness:dependency-cruiser:report
npm run fitness:dependency-cruiser:layer-parity
npm run fitness:opa:report
npm run ci:governance-policy:local
```

#### Dependency-cruiser Strict Expansion

Use dependency-cruiser as the primary source of truth for source import graph
rules. The immediate strict expansion should focus on rule families where the
current project already has clean evidence or where existing drift can be
contained by a baseline.

Candidate decisions:

| Rule Family                           | Near-term Mode                              | Rationale                                                                        |
| ------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------- |
| circular dependencies                 | report-only baseline plus new-finding block | 16 current findings are known debt; new cycles should not be silently introduced |
| hexagonal layer direction             | strict                                      | clean current evidence and layer parity already support strict handling          |
| production imports tests or fixtures  | strict                                      | clean current evidence and low false-positive risk                               |
| supporting-domain to core internals   | warning before strict                       | verify intended public entrypoints before blocking all internal access           |
| application to adapter implementation | warning before strict                       | review legitimate composition or adapter wiring before promotion                 |

Implementation guidance:

- update dependency-cruiser rule-family metadata before changing catalog modes;
- keep the baseline file explicit and reviewed;
- make strict failures family-scoped so one report-only family does not block
  unrelated clean strict families;
- keep Node fitness as secondary evidence where it checks ownership,
  package metadata, or public-surface semantics that dependency-cruiser cannot
  fully express;
- do not retire Node fitness in this track unless the replacement coverage is
  proven in the review document.

Evidence to update or inspect:

```text
governance/tools/dependency-cruiser/dependency-cruiser.config.cjs
governance/tools/dependency-cruiser/dependency-cruiser-rule-families.mjs
governance/tools/dependency-cruiser/dependency-cruiser-baseline.json
governance/catalog/governance-rule-catalog.json
governance/policy/opa/dependency_cruiser.rego
docs/plan/project-structure/dependency-cruiser-governance-review-plan.md
```

#### OpenSSF And OPA Security Promotion Preparation

OpenSSF+OPA should be strengthened as a promotion boundary, not as an immediate
hard gate. The security policy should stay intentionally light until the
Woodpecker live evidence loop is stable.

Near-term policy:

- keep `GOV-SECURITY-001` aggregate OpenSSF posture report-only;
- keep `Branch-Protection`, `Code-Review`, and `Token-Permissions` as warning
  controls;
- require live Woodpecker evidence before any OpenSSF rule can become strict;
- require private repository token preflight evidence only in Woodpecker live
  mode;
- use OPA to reject premature hard-gate or strict promotion when live evidence,
  owner, evidence path, failure handling, or waiver policy is missing;
- avoid adding broad new Scorecard checks until the first three warning checks
  produce stable evidence.

This preparation may add small OPA tests for promotion-boundary regressions, but
it should not introduce an exhaustive security policy test matrix. Prefer one
or two targeted negative cases when a policy boundary changes.

Evidence to update or inspect:

```text
governance/tools/openssf-scorecard/openssf-scorecard-report.mjs
governance/policy/opa/openssf.rego
governance/policy/opa/cicd.rego
governance/catalog/governance-rule-catalog.json
config/ci/scripts/validate-github-scorecard-token.mjs
governance/ci/validate-governance-policy-tooling.mjs
.woodpecker/ci-governance-policy.yml
```

#### Pre-route Execution Shape For This Track

Before implementation, create a short report-only execution note or plan update
that binds the selected architecture:

Current execution note:

```text
docs/plan/project-structure/governance-light-strict-execution-note.md
```

| Work Area                           | Pattern                                          | Suggested Subagent Use                                                                          |
| ----------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| dependency-cruiser strict expansion | `pipeline` with optional `fan_out_fan_in` review | use a dependency-graph reviewer only if rule-family findings require independent classification |
| OpenSSF+OPA promotion preparation   | `generator_validator`                            | use a security-policy reviewer only if policy thresholds or token evidence semantics change     |
| CI/CD workflow evidence             | `pipeline`                                       | use a CI evidence reviewer only if Woodpecker command order or secret-source boundaries change  |

Fan-in evidence should summarize:

- accepted rule-family promotions;
- rejected or deferred promotions;
- remaining report-only or warning controls;
- validation commands and generated report paths;
- why no hard gate was introduced in this slice.

### Slice 1: Constraint Inventory

Create a constraint inventory from:

- `governance/**`;
- `config/project-structure/module-boundary-map.mjs`;
- `.woodpecker/**`;
- `config/ci/**`;
- package manifests and TypeScript references.

Output:

```text
docs/plan/project-structure/governance-constraint-inventory.md
```

Classify each constraint as:

- import graph;
- package metadata;
- DDD/hexagonal shape;
- public surface;
- environment/secret;
- CI/CD deployment;
- supply-chain/security;
- policy decision.

Current implementation:

- `docs/plan/project-structure/governance-constraint-inventory.md` exists;
- `governance/catalog/governance-constraint-inventory-fitness.mjs` checks the
  inventory against the catalog;
- `GOV-INVENTORY-001` records the inventory rule in the catalog;
- `npm run fitness:governance-inventory` writes
  `.tmp/governance/constraint-inventory-report.json`;
- `ci:governance-policy:local` now runs the inventory fitness after catalog
  fitness.

### Slice 2: Governance-local Toolchain

Move governance CLI installation from `.tmp/governance/bin` to
`governance/toolchain/<tool>/bin`.

Files to update:

- `governance/toolchain/install-governance-policy-tools.mjs`;
- `governance/tools/openssf-scorecard/openssf-scorecard-report.mjs`;
- `governance/policy/opa/opa-governance-report.mjs`;
- `governance/ci/run-governance-policy-tooling.mjs`;
- `.woodpecker/ci-governance-policy.yml`;
- `config/ci/scripts/validate-woodpecker-workflows.mjs`;
- docs under `governance/tools/**` and `governance/policy/opa/**`.

Validation:

```sh
node governance/toolchain/install-governance-policy-tools.mjs --check-only
node governance/toolchain/install-governance-policy-tools.mjs
npm run fitness:openssf-scorecard:report
npm run fitness:opa:report
npm run ci:validate-governance-policy-tooling
```

### Slice 3: dependency-cruiser Constraint Promotion Review

Run:

```sh
npm run fitness:dependency-cruiser:config
npm run fitness:dependency-cruiser:report
```

Review current violations and classify them by rule family:

- circular dependency;
- domain to adapter/composition;
- application to adapter implementation;
- supporting-domain to core internals;
- production to test imports.

Output:

```text
docs/plan/project-structure/dependency-cruiser-governance-review-plan.md
```

For each rule family, decide:

- keep report-only;
- tune rule;
- map to existing Node fitness;
- replace a Node import scan;
- promote to warning or strict.

### Slice 4: OPA Policy Expansion

Extend OPA from promotion-readiness pilot to structured governance decisions.

Add Rego policy families:

```text
governance/policy/opa/
  governance.rego
  openssf.rego
  cicd.rego
  catalog.rego
```

Candidate policies:

- OpenSSF score and individual check threshold policy;
- no hard-gate security rule without live OpenSSF evidence;
- no strict promotion with expired waiver;
- every strict rule must have owner, evidence, failure handling, and waiver
  policy;
- Woodpecker governance workflow must provide live policy evidence;
- Vercel gateway may provide routing and env ownership but must not own CI
  execution.

Validation:

```sh
npm run fitness:opa:report
GOVERNANCE_REQUIRE_POLICY_CLI=1 npm run fitness:opa:report
opa test governance/policy/opa
```

### Slice 5: OpenSSF Scorecard Policy Input

Convert OpenSSF Scorecard output into OPA input.

Target normalized input:

```json
{
  "score": 8.2,
  "checks": {
    "Branch-Protection": 8,
    "Code-Review": 9,
    "Token-Permissions": 8
  },
  "repo": "github.com/pociie/collab-mono",
  "runContext": "woodpecker"
}
```

Rules:

- do not gate on aggregate score alone;
- treat each check as evidence for a named governance constraint;
- start thresholds as report-only;
- require Woodpecker live evidence for private repository checks;
- document token scope failures separately from failed security posture.

Validation:

```sh
GOVERNANCE_RUN_OPENSSF=1 npm run fitness:openssf-scorecard:report
npm run fitness:opa:report
npm run ci:validate-governance-policy-tooling -- --require-live-openssf
```

### Slice 6: CI/CD Governance Enforcement

Strengthen CI/CD governance where deployment and external access are involved.

Required checks:

- Woodpecker governance workflow exists and runs dependency-cruiser, OpenSSF,
  OPA, and catalog fitness;
- workflow runs governance inventory fitness and dependency-cruiser
  config/catalog mapping fitness before evidence reports;
- workflow injects `github_token` from repository secrets for OpenSSF;
- workflow requires OPA CLI evaluation;
- Vercel env manifest declares gateway/runtime values but does not pretend to
  run OpenSSF;
- Vercel gateway origin update and Woodpecker endpoint validation are separate
  from governance policy evaluation;
- remote cache secret sync remains Vercel-managed and Woodpecker-executed.

Validation:

```sh
npm run ci:validate-woodpecker
npm run ci:validate-governance-policy-tooling:woodpecker
npm run ci:cutover:verify
```

### Slice 7: Catalog And Fitness Integration

Update `governance/catalog/governance-rule-catalog.json` with fields that make
constraints explicit:

```json
{
  "constraintType": "import-graph | package-metadata | policy-decision | security-posture | cicd-contract",
  "decisionLayer": "framework | team | individual",
  "sourceOfTruth": "node | dependency-cruiser | openssf-scorecard | opa | woodpecker",
  "failureHandling": "report-only | warning | strict | hard-gate | waiver-required",
  "controlStrength": "S | M | L | XL",
  "replacementCandidateFor": ["governance/.../some-fitness.mjs"]
}
```

Update catalog fitness so these fields are required for tool-backed rules.

Validation:

```sh
npm run fitness:governance-catalog
npm run fitness:governance-scorecard
```

## Non-goals

- Do not replace all Node fitness scripts with third-party tools.
- Do not promote dependency-cruiser, OpenSSF, or OPA findings to hard gates
  before rule-family review.
- Do not run OpenSSF from Vercel. Use Woodpecker as the execution engine.
- Do not commit downloaded CLI binaries.
- Do not use `.tmp/**` as the stable governance toolchain location after Slice 2.
- Do not treat OpenSSF Best Practices Badge as the same tool as OpenSSF
  Scorecard. The badge is a checklist/certification surface; Scorecard is the
  CI-suitable automated measurement tool.

## Completion Criteria

This plan is complete when:

- every major governance constraint has a selected source of truth;
- the constraint inventory stays aligned with the governance catalog;
- governance-local OpenSSF Scorecard and OPA tool bins are used by local and
  Woodpecker workflows;
- dependency-cruiser import graph rules are classified against current Node
  fitness coverage;
- light strict expansion has report-only pre-route workflow evidence connected
  to this plan;
- OPA evaluates OpenSSF, catalog, waiver, and CI/CD policy inputs;
- Woodpecker governance policy workflow proves live OpenSSF and OPA evidence;
- catalog metadata explains value, risk, cost, tool, failure handling, and
  promotion state for each tool-backed constraint;
- `npm run ci:cutover:verify` remains blocker-free after the stricter
  governance constraint surface is introduced, and writes
  `.tmp/ci-local-smoke/reports/cutover-readiness.json` as completion evidence.

`npm run fitness:governance-completion` records the criteria above in
`.tmp/governance/governance-completion-report.json`. The completion report now
keeps the Woodpecker contract focused on workflow wiring: OpenSSF execution is
requested, policy CLI mode is required, `github_token` is injected, OpenSSF and
OPA reports run, and final policy-tooling validation runs in Woodpecker mode. The
separate Woodpecker live evidence recovery bundle and next-action handoff have
been retired so the project does not keep a CI-log recovery workflow as a
governance rule.
from `.tmp/governance/governance-completion-report.json`.

## Implementation Log

### 2026-07-19 Governance-local Toolchain And Constraint Policy Slice

Implemented:

- added fixed governance toolchain paths under `governance/toolchain/`;
- changed `install-governance-policy-tools.mjs` to install OpenSSF Scorecard and
  OPA into governance-local `bin/` directories;
- changed OpenSSF and OPA wrappers to prefer governance-local tool paths;
- changed `.woodpecker/ci-governance-policy.yml` to export governance-local tool
  paths instead of `.tmp/governance/bin`;
- strengthened `validate-governance-policy-tooling.mjs` so tool installation
  reports must prove fixed resource paths;
- added OPA policy families for catalog, OpenSSF, and CI/CD governance
  decisions;
- added tool-backed constraint metadata to catalog entries for dependency graph,
  OpenSSF Scorecard, and OPA;
- added
  `docs/plan/project-structure/dependency-cruiser-governance-review-plan.md`
  to classify the current dependency-cruiser findings.

Validated:

```sh
node --check governance/toolchain/governance-policy-tool-paths.mjs
node --check governance/toolchain/install-governance-policy-tools.mjs
node --check governance/ci/run-governance-policy-tooling.mjs
node --check governance/tools/openssf-scorecard/openssf-scorecard-report.mjs
node --check governance/policy/opa/opa-governance-report.mjs
node --check governance/ci/validate-governance-policy-tooling.mjs
node --check config/ci/scripts/validate-woodpecker-workflows.mjs
node --check governance/catalog/governance-rule-catalog-fitness.mjs
npm run fitness:governance-catalog
node governance/toolchain/install-governance-policy-tools.mjs
npm run fitness:openssf-scorecard:report
npm run fitness:dependency-cruiser:report
npm run fitness:opa:report
governance/toolchain/opa/bin/opa test governance/policy/opa
npm run fitness:governance-scorecard
npm run ci:validate-governance-policy-tooling
npm run ci:validate-woodpecker
```

Current evidence:

- Scorecard fixed path:
  `governance/toolchain/openssf-scorecard/bin/scorecard`;
- OPA fixed path: `governance/toolchain/opa/bin/opa`;
- dependency-cruiser still reports 16 report-only circular dependency findings;
- dependency-cruiser now records those 16 findings as a baseline and reports
  `newViolationCount=0`;
- OPA evaluates dependency-cruiser baseline stability through
  `dependency_cruiser.rego`;
- OPA now also reads
  `.tmp/governance/dependency-cruiser/config-fitness-report.json` as
  `reports.dependencyCruiserConfig`;
- `dependency_cruiser.rego` requires dependency-cruiser config mapping evidence
  to pass before `dependency_cruiser_allow` can pass;
- OPA reports now expose `policyDecision.dependencyCruiserConfigAllow`;
- dependency-cruiser governance is split into family-level catalog entries:
  `GOV-DEPGRAPH-CYCLE-001`, `GOV-DEPGRAPH-LAYER-001`,
  `GOV-DEPGRAPH-APPLICATION-ADAPTER-001`,
  `GOV-DEPGRAPH-PROD-TEST-001`, and `GOV-DEPGRAPH-INTERNAL-001`;
- governance scorecard now summarizes dependency-cruiser evidence per family
  rather than only as a single total report;
- `GOV-DEPGRAPH-LAYER-001` is promoted to `strict` because the
  `domain-layer-direction` dependency-cruiser family has 0 current findings and
  the dual-run layer parity report is `parity-clean`;
- `GOV-DEPGRAPH-APPLICATION-ADAPTER-001` is kept at `warning` so application to
  adapter implementation access is visible without becoming a strict blocker
  before composition/adapter wiring semantics are reviewed;
- `GOV-DEPGRAPH-PROD-TEST-001` is promoted to `strict` because
  `production-code-must-not-import-tests` has 0 current findings;
- strict dependency-cruiser families now create scorecard blocking violations
  and policy-tooling failures when their family has violations;
- OPA exposes strict dependency-cruiser violations via
  `dependency_cruiser_strict_violation`;
- added `fitness:dependency-cruiser:layer-parity`, which compares
  dependency-cruiser layer-family evidence with Node layer/composition fitness;
- layer parity is currently `parity-clean`, `dual-run`, and
  `strictPromotionCandidate=true`;
- OPA now reads
  `.tmp/governance/dependency-cruiser/layer-parity-report.json` and requires a
  clean parity report before allowing the strict layer rule;
- local OpenSSF remains `skipped-by-default`;
- OpenSSF governance is now split into the aggregate `GOV-SECURITY-001`
  report-only rule plus warning controls for `Branch-Protection >= 7`,
  `Code-Review >= 8`, and `Token-Permissions >= 8`;
- governance scorecard now exposes per-check OpenSSF summary fields:
  `scorecardCheck`, `scorecardThreshold`, `scorecardScore`, and
  `scorecardThresholdSatisfied`;
- OpenSSF Scorecard reports now include `normalizedPolicyInput` in the Slice 5
  shape:

  ```json
  {
    "score": null,
    "checks": {},
    "repo": "github.com/pociie/collab-mono",
    "runContext": "local",
    "status": "skipped-by-default",
    "failureCategory": null
  }
  ```

- OPA generated input copies that normalized OpenSSF policy input into
  `reports.openssfPolicyInput`;
- OPA allows OpenSSF policy only when the normalized input has
  `status=executed`, `runContext=woodpecker`, score `>= 7`, and the named check
  thresholds are satisfied;
- OPA tests now cover the private-repository rule that local live evidence must
  not satisfy the Woodpecker live-evidence policy;
- OPA catalog policy now blocks strict, blocking, or hard-gate security
  promotion without live Woodpecker OpenSSF evidence while leaving warning
  controls non-blocking;
- OPA reports now expose a compact `policyDecision` summary with
  `allowGovernanceConstraints`, `openssfAllow`, `cicdAllow`,
  `dependencyCruiserAllow`, `dependencyCruiserLayerParityAllow`, and violation
  counts;
- Woodpecker live validation now requires both Scorecard execution evidence and
  OPA policy acceptance: `policyDecision.openssfAllow=true`,
  `policyDecision.cicdAllow=true`, `policyDecision.allowGovernanceConstraints=true`,
  and zero OpenSSF threshold violations;
- `validate-governance-policy-tooling.mjs` now writes
  `.tmp/governance/policy-tooling-validation-report.json` for both passing local
  validation and failing Woodpecker live-mode validation;
- the validation report records mode flags, failures, warnings, OpenSSF
  evidence, OPA `policyDecision`, OPA local policy summaries, governance
  scorecard evidence, and metadata coverage;
- governance policy runner and Woodpecker governance workflow now run
  `npm run ci:github:scorecard-token:preflight` before OpenSSF Scorecard;
- `validate-governance-policy-tooling.mjs --woodpecker --require-live-openssf`
  now requires GitHub Scorecard token preflight pass evidence for token value,
  REST repository lookup, REST commit list lookup, and GraphQL default-branch
  commit history lookup;
- the validation report includes
  `.tmp/ci-woodpecker/github-scorecard-token-preflight.json` evidence so token
  scope failures are separated from failed OpenSSF security posture;
- `.woodpecker/ci-governance-policy.yml` now declares
  `GOVERNANCE_OPENSSF_RUN_CONTEXT=woodpecker`, and the Scorecard wrapper records
  that value in `normalizedPolicyInput.runContext`;
- OPA generated input now also summarizes the current governance run mode under
  `cicd.runMode`, including whether live OpenSSF evidence and strict policy CLI
  mode are required;
- OPA generated input now also summarizes
  `.tmp/ci-woodpecker/github-scorecard-token-preflight.json` under
  `cicd.githubScorecardTokenPreflight`;
- OPA CI/CD policy requires that the GitHub Scorecard token preflight report
  exists and resolves `repoFullName` in every mode;
- OPA CI/CD policy additionally requires token value, REST repository lookup,
  REST commit list lookup, and GraphQL commit history lookup to pass when
  `cicd.runMode.requireLiveOpenSsf=true`;
- local OPA evaluation therefore allows Vercel-runtime token sourcing without a
  local token value, but Woodpecker live OpenSSF mode cannot pass without the
  full private-repository token preflight evidence;
- OPA generated input now also summarizes `config/vercel/env.manifest.json`
  under `cicd.vercelEnvManifest`;
- OPA CI/CD policy requires the Vercel manifest to own gateway runtime values,
  Woodpecker repository secret source values, Woodpecker secret operator values,
  and Remote Cache secret source values while confirming Vercel does not own CI
  execution or OpenSSF execution;
- current generated Vercel policy input reports `project=collab`,
  `variableCount=10`, `gatewayRuntimeComplete=true`,
  `woodpeckerSecretSourceComplete=true`,
  `woodpeckerSecretOperatorComplete=true`,
  `remoteCacheSecretSourceComplete=true`, and
  `noVercelCiExecutionOwnership=true`;
- all catalog rules now explicitly declare `sourceOfTruth`,
  `failureHandling`, `constraintType`, `decisionLayer`, `controlStrength`, and
  `replacementCandidateFor`;
- catalog fitness now requires that source-of-truth metadata for every
  governance rule, not only external tool-backed rules;
- OPA catalog policy now rejects rules that omit source-of-truth metadata;
- governance scorecard now records `metadataCoverage`;
- governance policy runner and Woodpecker governance workflow now generate
  governance profile, waiver, and refactor-coupling reports before the
  governance scorecard;
- added
  `docs/plan/project-structure/governance-constraint-inventory.md` as the Slice
  1 inventory surface;
- added `GOV-INVENTORY-001` and
  `governance/catalog/governance-constraint-inventory-fitness.mjs` so catalog
  rule ids, source-of-truth decisions, and inventory rule count stay aligned;
- `ci:governance-policy:local` now runs
  `npm run fitness:governance-inventory` after catalog fitness;
- added `GOV-DEPGRAPH-CONFIG-001` and
  `governance/tools/dependency-cruiser/dependency-cruiser-config-fitness.mjs`
  so dependency-cruiser config rules, rule-family metadata, and catalog owners
  cannot drift silently;
- dependency-cruiser rule-family metadata now lives in
  `governance/tools/dependency-cruiser/dependency-cruiser-rule-families.mjs`
  and is shared by the report and config fitness;
- `ci:governance-policy:local` now runs
  `npm run fitness:dependency-cruiser:config` before dependency-cruiser report
  generation;
- `.woodpecker/ci-governance-policy.yml` now runs
  `npm run fitness:governance-inventory` and
  `npm run fitness:dependency-cruiser:config` in the same evidence sequence as
  the local governance policy runner;
- `validate-woodpecker-workflows.mjs` now requires those two commands in the
  Woodpecker governance policy step;
- OPA CI/CD input and `cicd.rego` now require the governance workflow to run
  inventory fitness and dependency-cruiser config fitness;
- `validate-governance-policy-tooling.mjs` now requires
  `.tmp/governance/dependency-cruiser/config-fitness-report.json` and records
  its config, mapped, and governance rule counts in the validation report;
- `validate-governance-policy-tooling.mjs` now also requires governance
  scorecard external-tool evidence for `GOV-DEPGRAPH-CONFIG-001` and
  `GOV-DEPGRAPH-LAYER-PARITY-001`, so dependency graph support reports cannot
  disappear from the scorecard unnoticed;
- added `GOV-COMPLETION-001` and
  `governance/report/governance-completion-report.mjs` so this plan's
  completion criteria produce machine-readable evidence instead of only prose
  status;
- governance policy runner and Woodpecker governance workflow now run
  `npm run fitness:governance-completion` before governance scorecard and final
  policy-tooling validation;
- `npm run ci:governance-policy:woodpecker` now injects
  `GOVERNANCE_OPENSSF_RUN_CONTEXT=woodpecker` so the npm runner and Woodpecker
  workflow use the same OpenSSF live evidence context;
- the Woodpecker live evidence recovery scripts and their catalog handoff rule
  were retired; the maintained governance policy tooling scripts are now limited
  to installation, fixed tool paths, validation, and execution;
- `governance-completion-report.mjs` now validates Woodpecker governance
  workflow wiring through the workflow file, OpenSSF/OPA reports, GitHub token
  preflight evidence, and policy-tooling validation rather than accepting a
  separate recovered CI-log bundle;
- OPA CI/CD workflow policy and `validate-woodpecker-workflows.mjs` now require
  the Woodpecker governance workflow to run OpenSSF, OPA, governance completion,
  governance scorecard, and final policy-tooling validation without a separate
  next-action or live evidence bundle step;
- `validate-woodpecker-workflows.mjs` now validates the governance policy
  evidence sequence order, including
  `completion -> scorecard -> validation`, so reports cannot be reordered into a
  stale evidence state;
- OPA CI/CD input now records the same governance evidence command sequence and
  `cicd.rego` requires `governanceEvidenceSequenceOrdered=true`, so the policy
  engine also rejects stale or reordered governance evidence workflows;
- OPA tests now include negative coverage for reordered governance evidence
  sequences, proving both `cicd_allow=false` and the specific
  `governance workflow must run evidence commands in required order` policy
  message;
- `validate-governance-policy-tooling.mjs` now records
  `.tmp/governance/governance-completion-report.json` and fails only when the
  completion report has internal missing criteria, not when it is waiting for
  external live evidence;
- `governance-completion-report.mjs` now exposes `criteriaStatusCounts`,
  `missingCriteria`, and `evidenceRequiredCriteria`, and policy-tooling
  validation checks those counts so completion audits can distinguish internal
  unfinished work from external execution requirements;
- `governance-completion-report.mjs` now writes both
  `.tmp/governance/governance-completion-report.json` and
  `.tmp/governance/governance-completion-report.md`, and policy-tooling
  validation checks the Markdown summary includes criteria, remaining evidence,
  and report locations;
- governance policy toolchain ownership moved into `governance/toolchain`,
  leaving the old resource-owned location unused while keeping ignored
  downloaded binaries out of tracked project structure;
- `governance-completion-report.mjs` now verifies the report-only pre-route
  workflow evidence in
  `docs/plan/project-structure/governance-light-strict-execution-note.md`;
- `npm run ci:cutover:verify` now writes
  `.tmp/ci-local-smoke/reports/cutover-readiness.json`, so
  `GOV-COMPLETION-001` can distinguish missing cutover evidence from a real
  cutover blocker;
- governance scorecard now reports metadata coverage `complete=true`,
  `coveredRuleCount=47`, `ruleCount=47`;
- refactor-coupling report/fitness still writes the legacy metrics and observer
  outputs, and also writes `.tmp/governance/refactor-coupling/report.json`;
- clean-style local governance policy execution now reports governance
  scorecard `healthy (100)` with no missing reports;
- Woodpecker is still the required live OpenSSF evidence source.
