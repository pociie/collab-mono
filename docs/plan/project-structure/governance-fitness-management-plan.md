# Governance Fitness Management Plan

## Purpose

This plan defines how to manage `governance/**` as a structured project
governance fitness system for the current `collab-mono-project-structure-reorg`
worktree.

Governance Fitness Management means:

- selecting a governance strength that fits project complexity and risk;
- keeping decision rights, evidence, reporting, and validation explicit;
- preventing unnecessary bureaucracy while still protecting architectural,
  delivery, documentation, security, and operational boundaries;
- adjusting the control level as the repository, runtime, and risk profile
  change.

This plan is not a request to replace the current `.mjs` fitness scripts with a
new framework immediately. The first goal is to make the existing governance
surface understandable, classifiable, and adjustable.

## Loop Architecture Alignment

Operate this plan through the registered project-structure loop package:

- `artifacts/agents/project-structure/project-structure-governance-structure.md`
- `artifacts/agents/project-structure/skill/project-structure-reorg/SKILL.md`

Use common loop architecture for:

- slice execution and validation:
  `artifacts/loop-architecture/core/loop-execution-guardrails.md`
- report-only checks before hard gates:
  `artifacts/loop-architecture/package/loop-fitness-checks.md`
- reusable package boundaries:
  `artifacts/loop-architecture/package/loop-package-standard.md`
- registry updates when a reusable package is created:
  `artifacts/loop-architecture/registry/loop-artifact-index.md`

Repository-specific sizing, module names, package paths, current branch state,
and active governance command lists must stay in this plan or in
`governance/**`. Common loop architecture should only receive reusable
principles after they have been proven useful across more than one context.

## Reference Interpretation

Local references:

- `governance/governance-fitness.mjs`
- `governance/lib/boundary-governance.mjs`
- `governance/ddd/**`
- `governance/hexagonal-architecture/**`
- `governance/module-boundaries/**`
- `governance/public-surfaces/**`
- `governance/documentation/**`
- `governance/environment/**`
- `governance/harness/**`
- `config/project-structure/module-boundary-map.mjs`
- `docs/plan/project-structure/ddd-governance-fitness-hardening-plan.md`
- `docs/plan/project-structure/agent-context-documentation-governance-plan.md`
- `docs/plan/project-structure/resources-harness-cleanup-plan.md`

Provided material:

- The pasted governance fitness note frames fitness as a question of whether
  the current project has the right level of control for its scale and risk.
  It recommends T-shirt sizing, RACI, minimum reporting, periodic fit review,
  rule engines, scorecards, and optional tool integrations.

External references reviewed:

- PMI project governance:
  `https://www.pmi.org/learning/library/project-governance-critical-success-9945`
- IT governance framework summary:
  `https://seing.tistory.com/560`
- ISO/IEC 38500 governance of IT:
  `https://www.iso.org/standard/62816.html`
- ISACA COBIT:
  `https://www.isaca.org/resources/cobit`
- dependency-cruiser:
  `https://github.com/sverweij/dependency-cruiser`
- OpenSSF Scorecard:
  `https://github.com/ossf/scorecard`
- Open Policy Agent:
  `https://www.openpolicyagent.org/`
- Backstage Tech Insights:
  `https://github.com/backstage/community-plugins/blob/main/workspaces/tech-insights/plugins/tech-insights/README.md`

How to apply them here:

- PMI supports tailored governance: define the right amount of control from
  complexity, risk, stakeholder communication, assurance, and monitoring.
- ISO/IEC 38500 supports the cycle of evaluating current/future IT use,
  directing policy and responsibility, and monitoring conformance.
- COBIT supports value, risk, resource, and objective alignment. In this repo,
  that maps to architecture value, delivery safety, CI cost, and local
  developer speed.
- The IT governance framework summary reinforces strategy alignment, value
  delivery, risk management, resource management, and performance measurement.
- dependency-cruiser is appropriate to introduce now as a report-only import
  graph and architecture dependency evidence source. It should complement the
  current custom `governance/**` scripts rather than replace them immediately.
- OpenSSF Scorecard is appropriate to introduce now as a report-only security
  and supply-chain posture input. Its individual check results should feed the
  governance scorecard; its aggregate score must not become the only security
  gate.
- OPA is appropriate to introduce now as a small policy-as-code pilot for
  governance decisions that are easier to express as policy data than as
  scattered Node conditionals. It should begin with local governance inputs,
  not runtime authorization or deployment enforcement.
- Backstage Tech Insights is useful after multiple services or repositories
  need aggregated scorecards. Start with JSON or markdown reports in this repo.

## Current Governance Surface

Current root entrypoint:

```text
governance/governance-fitness.mjs
```

Current governance categories:

| Category               | Current Files                                                | Current Meaning                                                 |
| ---------------------- | ------------------------------------------------------------ | --------------------------------------------------------------- |
| module boundaries      | `governance/module-boundaries/**`                            | workspace, package, import path, generated artifact boundaries  |
| DDD                    | `governance/ddd/**`                                          | module responsibility and context-map dependency constraints    |
| hexagonal architecture | `governance/hexagonal-architecture/**`                       | module shape, layer dependency, composition, chat gateway ports |
| public surfaces        | `governance/public-surfaces/**`                              | package exports, public imports, root facades, composition API  |
| documentation          | `governance/documentation/module-documentation-fitness.mjs`  | module README and documentation drift                           |
| environment            | `governance/environment/**`                                  | env secret and Vercel ownership boundaries                      |
| harness                | `governance/harness/harness-engineering-fitness.mjs`         | harness tooling path and ownership drift                        |
| TypeScript and ESLint  | `governance/typescript/typescript-eslint-config-fitness.mjs` | shared TypeScript and ESLint config drift                       |
| web                    | `governance/web/web-fitness.mjs`                             | React/web contract drift                                        |
| refactor coupling      | `governance/refactor-coupling/**`                            | refactor coupling report and root governance integration        |
| shared helper          | `governance/lib/boundary-governance.mjs`                     | boundary-map derived scope and helper predicates                |

Current npm surface:

```text
npm run fitness
npm run fitness:ddd-audit
npm run fitness:context-map
npm run fitness:module-docs
npm run fitness:hexagonal-shape-audit
npm run fitness:layer-dependency-audit
npm run fitness:composition-boundary-audit
npm run fitness:generated-artifacts-audit
npm run fitness:import-path
npm run fitness:package-export-surface
npm run fitness:public-import-audit
npm run fitness:root-facade
npm run fitness:ts-eslint-config
npm run fitness:workspace-boundary
```

Current strengths:

- central root fitness exists;
- most checks are source-backed and run without external services;
- boundary-aware checks already derive much of their scope from
  `config/project-structure/module-boundary-map.mjs`;
- report-only versus `--strict` behavior already exists in several scripts;
- module-local fitness files are already discouraged by root governance.

Current gaps:

- governance rules are not cataloged with owner, scope, severity, lifecycle
  state, evidence, and promotion criteria;
- `governance/governance-fitness.mjs` is a command runner, not yet a
  governance profile resolver;
- project complexity is implicit in the branch and module shape, not recorded
  as an explicit S/M/L/XL profile;
- there is no RACI-style ownership map for governance rule changes;
- there is no scorecard or history format that explains trends, waived rules,
  or why a rule is report-only versus strict;
- dependency-cruiser, OpenSSF Scorecard, and OPA are ready for report-only
  introduction, but are not yet cataloged, owned, or connected to the local
  scorecard.
- Backstage is still a later visualization layer because this worktree can use
  local JSON and markdown scorecards before adopting a service catalog portal.

## Governance Fitness Model

### 1. Project Profile

Represent the repository or slice being governed.

Initial profile dimensions:

| Dimension             | Source Evidence                                                           | Notes                                                 |
| --------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------- |
| module count          | `config/project-structure/module-boundary-map.mjs`, package files         | affects boundary and documentation control level      |
| runtime criticality   | `chat-gateway`, `agent-runtime`, `conversation`, E2E scripts              | raises validation expectations                        |
| data sensitivity      | env governance, secret ownership, storage status flows                    | raises environment and security checks                |
| dependency complexity | package manifests, workspace graph, import graph                          | raises import and public surface checks               |
| delivery complexity   | Turbo tasks, CI scripts, local smoke profiles, E2E runners                | raises reporting and evidence requirements            |
| architecture churn    | active project-structure plans, dirty worktree, module movement           | keeps new rules report-only until drift is classified |
| external exposure     | web, gateway, deploy targets, Vercel env ownership                        | raises release and configuration control              |
| agent-loop dependence | `artifacts/loop-architecture/**`, `artifacts/agents/**`, harness packages | requires loop package and registry consistency        |

### 2. T-Shirt Sizing

Use sizing to select governance strength. The size is not a vanity score; it is
the answer to how much control is appropriate.

| Size | Use When                                                                 | Governance Strength                                      |
| ---- | ------------------------------------------------------------------------ | -------------------------------------------------------- |
| S    | docs-only, isolated script cleanup, no public surface impact             | one local validation, no new central hard gate           |
| M    | one module boundary, package exports, README, or import path slice       | report-only plus targeted strict validation              |
| L    | cross-module runtime, DDD, hexagonal shape, CI, harness, or E2E behavior | central fitness integration after evidence is stable     |
| XL   | security-sensitive release, multiple repos, external policy reuse, infra | formal profile, waiver record, external policy candidate |

Baseline classification for this branch:

| Scope                                 | Proposed Size | Reason                                                                                   |
| ------------------------------------- | ------------- | ---------------------------------------------------------------------------------------- |
| project-structure reorganization      | L             | broad module movement, public surfaces, TypeScript references, validation drift          |
| `governance/**` management            | L             | root fitness affects many packages and can block work                                    |
| docs-only governance plan updates     | S             | no executable behavior unless promoted                                                   |
| one fitness rule in report-only mode  | M             | visible project impact but no hard gate                                                  |
| promotion of a fitness rule to strict | L             | can block contributors and CI                                                            |
| report-only dependency-cruiser pilot  | L             | adds architecture graph evidence but should not block until duplicate rules are resolved |
| report-only OpenSSF Scorecard pilot   | L             | adds supply-chain/security evidence without turning aggregate score into a release gate  |
| report-only OPA governance pilot      | L             | adds policy-as-code evidence for local governance decisions before broader enforcement   |
| Backstage scorecard visualization     | XL candidate  | should wait for multi-repo, release, or service catalog need                             |

### 3. Governance Profiles

Each size resolves to a control profile.

| Control Area         | S                      | M                                      | L                                             | XL                                                 |
| -------------------- | ---------------------- | -------------------------------------- | --------------------------------------------- | -------------------------------------------------- |
| approval             | implementer self-check | module or plan owner review            | sponsor/user approval before hard gate        | steering/portfolio approval before policy rollout  |
| reporting            | final summary          | plan execution record                  | scorecard plus changed rule catalog           | trend report plus exception register               |
| validation           | targeted command       | targeted command plus report-only scan | central fitness plus affected package checks  | CI policy, security, and release evidence          |
| documentation        | update owning plan     | update plan and rule catalog           | update plan, catalog, and loop package if any | update reusable package and registry               |
| exception handling   | note in plan           | temporary waiver with owner            | expiry-bound waiver with next action          | formal exception with risk acceptance              |
| promotion discipline | no central gate        | report-only first                      | strict only after drift is classified         | staged rollout across environments or repositories |

## Rule Catalog Target

Create a governance rule catalog before changing central behavior.

Recommended path:

```text
governance/catalog/governance-rule-catalog.json
```

Initial schema:

```json
{
  "rules": [
    {
      "id": "GOV-MODULE-BOUNDARY-001",
      "name": "Workspace boundary",
      "category": "module-boundaries",
      "owner": "project-structure",
      "script": "governance/module-boundaries/workspace-boundary-fitness.mjs",
      "scopeSource": "config/project-structure/module-boundary-map.mjs",
      "defaultMode": "strict",
      "currentMode": "strict",
      "blocking": true,
      "evidence": ["package.json", "turbo.json", "module-boundary-map.mjs"],
      "promotionCriteria": "Stable boundary-map scope and zero known drift",
      "waiverPolicy": "Expiry-bound plan record only"
    }
  ]
}
```

Do not add `zod` or `yaml` in the first slice. The repository already uses
plain Node `.mjs` scripts and JSON. Add schema tooling only after the catalog
has at least one consumer that benefits from stronger validation.

## RACI For Governance Changes

Use this lightweight responsibility model:

| Activity                                     | Responsible             | Accountable        | Consulted                                  | Informed              |
| -------------------------------------------- | ----------------------- | ------------------ | ------------------------------------------ | --------------------- |
| add report-only fitness rule                 | implementer             | governance steward | affected module owner                      | project owner         |
| promote rule to strict                       | governance steward      | project owner      | affected module owners                     | contributors          |
| add boundary-map governance metadata         | module owner            | project owner      | governance steward                         | contributors          |
| add external tool dependency                 | governance steward      | project owner      | CI/runtime owner, security owner if needed | contributors          |
| approve waiver                               | project owner           | project owner      | governance steward, affected owner         | contributors          |
| update reusable loop-architecture governance | loop package maintainer | project owner      | project-structure loop owner               | future loop operators |

For this worktree, the user acts as project owner and final approver. Codex or
another implementation agent may act as implementer and governance steward for a
bounded slice, but must leave evidence and validation in the plan record.

## Scorecard Target

Create a local scorecard after the rule catalog exists.

Recommended path:

```text
.tmp/governance/governance-scorecard.json
```

Durable reports may later live under:

```text
docs/plan/project-structure/governance-scorecard-history.md
```

Scorecard categories:

| Category           | Example Inputs                                                             |
| ------------------ | -------------------------------------------------------------------------- |
| architecture       | DDD, hexagonal, layer dependency, context map, public surfaces             |
| delivery           | root fitness, Turbo task fitness, CI smoke readiness, E2E readiness        |
| documentation      | module README fitness, stale path drift, plan evidence quality             |
| environment        | secret boundaries, Vercel ownership, deploy target validation              |
| harness            | harness engineering fitness, plan packet strict checks                     |
| security           | OpenSSF Scorecard input, OPA policy candidate, dependency risk input       |
| governance process | rule catalog completeness, waiver expiry, report-only promotion discipline |

Gate principle:

- score explains health;
- blocking rules decide whether work can proceed;
- a high average score must not hide one blocking failure.

## External Tool Introduction Rules

The current plan should introduce dependency-cruiser, OpenSSF Scorecard, and
OPA as report-only governance tools. They must be owned and cataloged before
they affect `npm run fitness`.

Shared rules:

- add each tool as a bounded slice with an owner, command, output path, and
  promotion criteria;
- store wrappers and integration scripts under `governance/tools/**` or
  `governance/policy/**`, not inside application modules;
- add rule catalog entries for tool-backed checks;
- emit machine-readable evidence under `.tmp/governance/**`;
- keep the first run non-blocking unless the user explicitly approves hard-gate
  promotion;
- compare each tool result with existing local scripts to avoid duplicate or
  contradictory enforcement;
- record tool installation and runtime requirements in the rule catalog.

### dependency-cruiser

Introduce dependency-cruiser for import graph evidence, circular dependency
inspection, orphan dependency review, and architecture dependency visualization.

Recommended locations:

```text
governance/tools/dependency-cruiser/dependency-cruiser.config.cjs
governance/tools/dependency-cruiser/dependency-cruiser-report.mjs
.tmp/governance/dependency-cruiser/report.json
.tmp/governance/dependency-cruiser/graph.svg
```

First slice:

- add `dependency-cruiser` as a dev dependency;
- add report-only command only, such as
  `fitness:dependency-cruiser:report`;
- include current component roots and shared/config roots;
- start with evidence rules for circular dependencies, unresolved imports,
  forbidden app-to-test imports, and dependency graph output;
- compare output with existing `governance/module-boundaries/**` and
  `governance/hexagonal-architecture/**`;
- do not make it a hard gate until duplicate or conflicting rules are resolved;
- do not replace boundary-map-driven rules that already encode repository
  policy better than path regexes.

### OpenSSF Scorecard

Introduce OpenSSF Scorecard as a security and supply-chain evidence source.

First slice:

- decide whether the first execution uses the Scorecard GitHub Action, the
  Scorecard CLI, or both;
- add a local wrapper only if it can run without leaking tokens or requiring
  interactive authentication;
- store raw or normalized output under
  `.tmp/governance/openssf-scorecard/scorecard.json`;
- capture individual check results, not only aggregate score;
- map individual checks into governance scorecard categories such as branch
  protection, review posture, dependency update posture, pinned dependencies,
  token permissions, and dangerous workflow patterns;
- do not block local architecture reorg work on a public aggregate score;
- promote specific checks only after their false-positive behavior is
  understood in this repository.

### Open Policy Agent

Introduce OPA as a small governance policy pilot for decisions that are easier
to express as data plus policy than as hand-coded script branches.

Recommended locations:

```text
governance/policy/opa/governance.rego
governance/policy/opa/test/governance_test.rego
governance/policy/opa/input/governance-sample-input.json
governance/policy/opa/opa-governance-report.mjs
.tmp/governance/opa/governance-policy-report.json
```

First policy candidates:

- a strict fitness rule cannot be promoted without rule catalog ownership;
- an expired waiver cannot convert a blocking failure into a pass;
- an L or XL profile requires explicit report evidence before hard-gate
  promotion;
- external tool results are advisory unless the catalog marks the rule as
  blocking.

First slice:

- use OPA CLI locally if available, or document installation/runtime
  prerequisites before adding a package script;
- keep policy inputs generated from local JSON catalog/profile/waiver data;
- do not connect OPA to runtime authorization, Kubernetes, deployment, or
  GitHub enforcement in this branch;
- keep the pilot report-only until the project owner accepts policy promotion.

### Backstage Tech Insights

Defer until governance scorecards need to be shown across multiple cataloged
services or repositories. A local JSON or markdown report is enough for the
current worktree.

## Execution Slices

### Slice 1: Governance Inventory And Catalog

Goal:

- make the current governance system visible before changing control strength.

Tasks:

1. Inventory every `governance/**/*.mjs` script.
2. Classify each script by category, owner, scope source, default mode, strict
   support, blocking behavior, evidence inputs, and current npm command.
3. Add `governance/catalog/governance-rule-catalog.json`.
4. Add a report-only catalog checker:
   `governance/catalog/governance-rule-catalog-fitness.mjs`.
5. Add planned `report-only` catalog entries for dependency-cruiser,
   OpenSSF Scorecard, and OPA so their later integration has an owner,
   category, output path, and promotion criteria before tool files are added.
6. Wire the checker as report-only first through a new npm script, not root
   `npm run fitness`.

Validation:

```sh
node governance/governance-fitness.mjs
node governance/catalog/governance-rule-catalog-fitness.mjs
npm run fitness:module-docs -- --report .tmp/project-structure/module-doc-inventory.md
```

Acceptance:

- every active root governance script has one catalog entry;
- every planned external tool check has owner, intended command, output path,
  and promotion criteria;
- every strict rule has a stated promotion reason;
- every report-only rule has a stated promotion or retirement condition.

### Slice 2: Complexity Profile And Control Matrix

Goal:

- make S/M/L/XL control selection explicit.

Tasks:

1. Add repository profile data under `governance/profiles/`.
2. Add profiles for S/M/L/XL control levels.
3. Add a small report-only resolver script:
   `governance/profiles/governance-profile-report.mjs`.
4. Keep profile data JSON at first. Add YAML only if human editing becomes
   painful.
5. Record the current branch baseline as `L`.

Validation:

```sh
node governance/profiles/governance-profile-report.mjs
node governance/governance-fitness.mjs
```

Acceptance:

- profile report explains why the current branch is L;
- profile report lists required validation commands for S, M, L, and XL;
- no central gate changes without project owner approval.

### Slice 3: RACI, Waiver, And Reporting Protocol

Goal:

- make exceptions and promotions auditable without adding heavy process.

Tasks:

1. Add `governance/process/governance-raci.md`.
2. Add `governance/process/governance-waiver-register.md`.
3. Add `governance/process/governance-report-template.md`.
4. Define waiver fields: rule id, owner, reason, risk, expiry, next action,
   evidence, approval.
5. Add a report-only check for expired waiver entries.

Validation:

```sh
node governance/process/governance-waiver-fitness.mjs
node governance/governance-fitness.mjs
```

Acceptance:

- no waiver can exist without owner, expiry, and rule id;
- waived rules stay visible in reports;
- waivers do not silently convert failures into passes.

### Slice 4: Scorecard Report

Goal:

- summarize governance health without hiding blocking failures.

Tasks:

1. Add `governance/report/governance-scorecard-report.mjs`.
2. Read the rule catalog and selected command outputs.
3. Emit `.tmp/governance/governance-scorecard.json`.
4. Summarize category score, blocking status, warnings, waived rules, and next
   actions.
5. Keep report generation separate from root hard gates.

Validation:

```sh
node governance/report/governance-scorecard-report.mjs
node governance/governance-fitness.mjs
```

Acceptance:

- scorecard separates `score`, `status`, and `blockingViolations`;
- failed blocking rules produce `blocked`;
- non-blocking warnings produce `at-risk` or `healthy` according to profile
  thresholds.

### Slice 5: Central Runner Refactor

Goal:

- make `governance/governance-fitness.mjs` easier to maintain without changing
  which rules block.

Tasks:

1. Move command definitions into a structured array with ids matching the rule
   catalog.
2. Keep existing command behavior stable.
3. Add labels for `strict`, `report-only`, and `advisory`.
4. Ensure failures still include command output.
5. Do not promote new checks in the same slice.

Validation:

```sh
node governance/governance-fitness.mjs
npm run fitness
```

Acceptance:

- root fitness output remains understandable;
- existing hard gates remain hard gates;
- new runner can be compared against the rule catalog.

### Slice 6: External Tool Report-Only Introduction

Goal:

- introduce dependency-cruiser, OpenSSF Scorecard, and OPA as report-only
  governance evidence sources.

Tasks:

1. Add dependency-cruiser configuration and a report wrapper under
   `governance/tools/dependency-cruiser/`.
2. Add OpenSSF Scorecard report integration under
   `governance/tools/openssf-scorecard/`.
3. Add OPA governance policy pilot under `governance/policy/opa/`.
4. Add catalog entries for each tool-backed rule.
5. Add npm scripts for report-only execution.
6. Emit tool reports under `.tmp/governance/**`.
7. Compare each tool result with existing `governance/**` scripts and record
   overlap or conflict.
8. Keep Backstage as a later scorecard visualization decision.

Validation:

```sh
node governance/catalog/governance-rule-catalog-fitness.mjs
node governance/tools/dependency-cruiser/dependency-cruiser-report.mjs
node governance/tools/openssf-scorecard/openssf-scorecard-report.mjs
node governance/policy/opa/opa-governance-report.mjs
node governance/governance-fitness.mjs
npm run fitness
```

Acceptance:

- dependency-cruiser reports circular dependency and import graph evidence;
- OpenSSF Scorecard produces a normalized security posture input or records why
  local execution requires CI/GitHub credentials;
- OPA evaluates at least one local governance policy using catalog/profile or
  waiver input;
- all three integrations are cataloged as report-only;
- no external tool blocks `npm run fitness` until separately promoted.

### Slice 7: External Tool Promotion Review

Goal:

- decide which report-only tool results should become warnings or hard gates.

Tasks:

1. Review dependency-cruiser findings against existing module-boundary and
   hexagonal checks.
2. Review OpenSSF Scorecard checks for repository applicability and
   false-positive risk.
3. Review OPA policy pilot for readability, maintainability, and overlap with
   Node scripts.
4. Mark each tool-backed rule as `retire`, `keep-report-only`, `warning`, or
   `strict-candidate` in the rule catalog.
5. Promote only one rule family per slice.

Validation:

```sh
node governance/catalog/governance-rule-catalog-fitness.mjs
node governance/report/governance-scorecard-report.mjs
node governance/governance-fitness.mjs
```

Acceptance:

- no tool result is promoted solely because the tool exists;
- every promoted rule has owner, evidence, waiver policy, and rollback path;
- scorecard output shows external tool results separately from existing local
  checks.

## Governance Loop Hooks

Use this fit review cadence:

| Event                           | Required Action                                                            |
| ------------------------------- | -------------------------------------------------------------------------- |
| new module boundary             | update boundary map, module docs, and rule catalog if a rule applies       |
| moved package path              | run module-boundary, import-path, public-surface, and documentation checks |
| new strict fitness rule         | record promotion reason and owner                                          |
| repeated report-only warning    | decide promote, fix, or retire                                             |
| failed blocking rule            | record next action before continuing broad refactor work                   |
| expired waiver                  | fail waiver fitness until renewed or resolved                              |
| new reusable governance pattern | consider loop-architecture package or package update                       |
| external tool proposal          | use report-only tool introduction before promotion                         |

## Common Architecture Promotion Criteria

Move content from this repository plan into `artifacts/loop-architecture/**`
only when all are true:

1. It describes reusable loop behavior, not this repository's module list.
2. It has been used in at least two different work contexts or packages.
3. It does not encode branch status, current violations, or one-off decisions.
4. It can be checked by a generic loop package checker or simple checklist.
5. The registry can point to a stable entry document.

Candidate reusable content after hardening:

- governance fitness profile vocabulary;
- report-only to strict promotion protocol;
- waiver record shape;
- scorecard result shape;
- external tool report-only integration protocol;
- fit review hook list.

## Non-Goals

- Do not promote OPA, dependency-cruiser, or OpenSSF Scorecard to hard gates in
  their first implementation slice.
- Do not introduce Backstage until local scorecard reports prove that portal
  visualization is needed.
- Do not convert all governance scripts to TypeScript before there is a clear
  maintenance benefit.
- Do not make every report-only finding a blocking failure.
- Do not move repository-specific module lists into common loop architecture.
- Do not treat score average as release approval.
- Do not add module-local `fitness` scripts unless root governance explicitly
  delegates a bounded module-owned check.

## Validation For This Plan Document

After editing this plan, run:

```sh
npx prettier --check docs/plan/project-structure/governance-fitness-management-plan.md
node governance/governance-fitness.mjs
```

When implementation slices begin, also run the specific commands listed in each
slice.

## Initial Next Action

Start with Slice 1.

The first implementation should inventory current governance scripts and create
a rule catalog. This gives the project a governance repository, sizing evidence,
rule ownership, and promotion criteria before changing any hard gate.

For dependency-cruiser, OpenSSF Scorecard, and OPA, Slice 1 should create
planned report-only catalog entries first. Slice 6 should then add the actual
tool wrappers, output paths, and report commands. This keeps tool adoption
current and intentional without making a new external tool silently block the
project-structure reorganization.

## Current Implementation Status

Status: implemented as report-only governance management infrastructure.

Completed slices:

- Slice 1: added `governance/catalog/governance-rule-catalog.json` and
  `governance/catalog/governance-rule-catalog-fitness.mjs`.
- Slice 2: added `governance/profiles/project-profile.json`,
  `governance/profiles/control-profiles.json`, and
  `governance/profiles/governance-profile-report.mjs`.
- Slice 3: added `governance/process/governance-raci.md`,
  `governance/process/governance-waiver-register.md`,
  `governance/process/governance-report-template.md`, and
  `governance/process/governance-waiver-fitness.mjs`.
- Slice 4: added `governance/report/governance-scorecard-report.mjs`.
- Slice 5: refactored `governance/governance-fitness.mjs` to run catalog-id
  labeled command entries while preserving existing hard-gate behavior.
- Slice 6: introduced dependency-cruiser, OpenSSF Scorecard, and OPA as
  report-only evidence sources under `governance/tools/**` and
  `governance/policy/**`.
- Slice 7: recorded external tool promotion review as `keep-report-only` in the
  rule catalog and exposed external tool results separately in the scorecard.

Current report-only outputs:

```text
.tmp/governance/catalog-report.json
.tmp/governance/governance-profile-report.json
.tmp/governance/governance-waiver-report.json
.tmp/governance/governance-scorecard.json
.tmp/governance/dependency-cruiser/report.json
.tmp/governance/openssf-scorecard/scorecard.json
.tmp/governance/opa/governance-policy-input.json
.tmp/governance/opa/governance-policy-report.json
```

Current tool posture:

- dependency-cruiser is installed as a dev dependency and reports import graph
  evidence in report-only mode.
- OpenSSF Scorecard wrapper records that the local `scorecard` CLI is currently
  unavailable and explains how to collect live evidence.
- OPA wrapper records that the local `opa` CLI is currently unavailable,
  preserves the Rego policy, and evaluates the same governance policy input
  locally so the report surface remains useful until the CLI is available.

Current validation:

```sh
node governance/catalog/governance-rule-catalog-fitness.mjs
node governance/profiles/governance-profile-report.mjs
node governance/process/governance-waiver-fitness.mjs
node governance/tools/dependency-cruiser/dependency-cruiser-report.mjs
node governance/tools/openssf-scorecard/openssf-scorecard-report.mjs
node governance/policy/opa/opa-governance-report.mjs
node governance/report/governance-scorecard-report.mjs
node governance/governance-fitness.mjs
```

All external tool integrations remain report-only. No dependency-cruiser,
OpenSSF Scorecard, or OPA result blocks `npm run fitness` until a later slice
explicitly promotes a specific rule.
