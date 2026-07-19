# Resources Harness Cleanup Plan

## Purpose

This document plans the cleanup of root `resources/harness/`.

The target state is:

- reusable loop-phase contracts are expressed under `artifacts/loop-architecture/**`;
- reusable agent-operation or engineering guidance is expressed under
  `artifacts/agents/**`;
- application-owned fixtures and executable scenarios live beside the module or
  E2E harness that consumes them;
- `chat-gateway`, `conversation`, and `agent-runtime` keep only the harness
  scripts or fixtures needed by their current runtime and test surfaces;
- Python support tools used by harness engineering remain managed as
  report-only operational tooling instead of being treated as disposable
  migration leftovers;
- governance fitness checks prevent retained harness tooling from drifting back
  to old paths, stale module locations, or module-local fitness surfaces;
- context-specific harness history is removed or preserved only as historical
  planning evidence, not as an active reusable package;
- root `resources/harness/` is deleted after active references have been
  rewritten or intentionally classified as historical.

This is a project-structure execution plan. It must not move files verbatim only
to empty a directory.

## Cleanup Mode

This cleanup is harness knowledge conversion, not directory relocation.

Each file under `resources/harness/` must be reviewed for:

- whether it describes a reusable loop-architecture contract, an application
  fixture, a report-only script, or old task-specific harness history;
- whether the content is still used by current application code, tests, E2E
  scripts, package scripts, or plan references;
- whether the content is strongly coupled to a past harness task, temporary
  promotion gate, or one-off evidence run;
- which owner should maintain the remaining behavior after cleanup;
- which references must be rewritten before the old path can disappear.

The old file is removable only after its useful content is represented in the
target owner location or after the cleanup record states that the content is
obsolete and intentionally deleted.

## Current Branch And Worktree

- Branch: `agent/project-structure-reorg-loop`
- Worktree:
  `/Users/judangs/project/personal/front/collab-mono-project-structure-reorg`
- Current plan root: `docs/plan/`
- Current reusable artifact root: `artifacts/`
- Source-control posture: this worktree contains broad project-structure
  changes. Do not revert unrelated user changes while executing this plan.

## Current Inventory

`resources/harness/` currently contains four kinds of material.

| Kind                  | Files | Initial Meaning                                            |
| --------------------- | ----: | ---------------------------------------------------------- |
| quality docs          |     2 | general harness quality and Collab metric mapping          |
| phase vocabularies    |    11 | report-only loop phase contract vocabulary                 |
| example fixtures      |    25 | module and workflow examples for applying phase vocabulary |
| support scripts/tests |    18 | report-only Python validation and report tools             |
| E2E scenario document |     1 | chat runtime live scenario set                             |

Top-level files:

```text
resources/harness/chat-runtime-prompt-e2e-scenarios.json
resources/harness/guideline.md
resources/harness/metrics.md
resources/harness/phase-agent-capability-vocabulary.json
resources/harness/phase-artifact-integration-vocabulary.json
resources/harness/phase-communication-policy-vocabulary.json
resources/harness/phase-configuration-resolution-vocabulary.json
resources/harness/phase-interruption-vocabulary.json
resources/harness/phase-lifecycle-envelope-vocabulary.json
resources/harness/phase-lifecycle-prompt-run-mapping-vocabulary.json
resources/harness/phase-lifecycle-rollback-vocabulary.json
resources/harness/phase-lifecycle-transition-vocabulary.json
resources/harness/phase-observation-vocabulary.json
resources/harness/phase-pattern-selection-vocabulary.json
```

Example files:

```text
resources/harness/examples/chat-gateway-phase-interruption-resume-example.json
resources/harness/examples/chat-gateway-projection-agent-capability-binding-example.json
resources/harness/examples/chat-gateway-projection-artifact-integration-example.json
resources/harness/examples/chat-gateway-projection-communication-policy-example.json
resources/harness/examples/chat-gateway-prompt-run-phase-projection-candidate.json
resources/harness/examples/conversation-coordination-agent-capability-binding-example.json
resources/harness/examples/conversation-coordination-artifact-integration-example.json
resources/harness/examples/conversation-coordination-communication-policy-example.json
resources/harness/examples/conversation-coordination-phase-interruption-resume-example.json
resources/harness/examples/conversation-route-contract-phase-candidate.json
resources/harness/examples/improvement-routing-observation-mapping-example.json
resources/harness/examples/lifecycle-hardening-rollback-policy-example.json
resources/harness/examples/lifecycle-hardening-transition-decision-example.json
resources/harness/examples/module-phase-observation-mapping-example.json
resources/harness/examples/personal-harness-configuration-resolution-example.json
resources/harness/examples/project-harness-configuration-resolution-example.json
resources/harness/examples/prompt-run-lifecycle-status-mapping-example.json
resources/harness/examples/runtime-collaboration-communication-policy-example.json
resources/harness/examples/runtime-preparation-agent-capability-binding-example.json
resources/harness/examples/runtime-preparation-artifact-integration-example.json
resources/harness/examples/runtime-preparation-configuration-resolution-example.json
resources/harness/examples/runtime-preparation-phase-candidate.json
resources/harness/examples/runtime-preparation-phase-interruption-resume-example.json
resources/harness/examples/runtime-telemetry-observation-mapping-example.json
resources/harness/examples/runtime-tool-policy-observation-mapping-example.json
```

Script files:

```text
resources/harness/scripts/check_harness_plan_packets.py
resources/harness/scripts/harness_evidence_signal_policy.py
resources/harness/scripts/harness_next_action_report.py
resources/harness/scripts/harness_priority_gate_policy.py
resources/harness/scripts/harness_promotion_evidence_intake.py
resources/harness/scripts/phase_agent_capability_report.py
resources/harness/scripts/phase_artifact_integration_report.py
resources/harness/scripts/phase_communication_policy_report.py
resources/harness/scripts/phase_configuration_resolution_report.py
resources/harness/scripts/phase_interruption_report.py
resources/harness/scripts/phase_lifecycle_envelope_report.py
resources/harness/scripts/phase_lifecycle_prompt_run_mapping_report.py
resources/harness/scripts/phase_lifecycle_rollback_report.py
resources/harness/scripts/phase_lifecycle_transition_report.py
resources/harness/scripts/phase_observation_coverage_summary.py
resources/harness/scripts/phase_observation_mapping_report.py
resources/harness/scripts/phase_pattern_selection_report.py
resources/harness/scripts/test_check_harness_plan_packets.py
resources/harness/scripts/test_harness_evidence_signal_policy.py
resources/harness/scripts/test_harness_next_action_report.py
resources/harness/scripts/test_harness_priority_gate_policy.py
resources/harness/scripts/test_harness_promotion_evidence_intake.py
```

## Current Application Surface

Current module package surfaces:

| Module             | Package                             | Current Script Surface                                                                                                                                                                     |
| ------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `chat-gateway`     | `@collab/app-chat-gateway`          | `build`, `build:rsc`, `dev`, `dev:rsc`, `serve`, `start`, `cli`, `paired-evidence`, `typecheck`, `test`, `test:coverage`, `coverage`, `report:domain-dependencies`, `lint`, `format:check` |
| `conversation`     | `@collab/feature-conversation`      | `build`, `typecheck`, `dev`, `test`, `test:coverage`, `coverage`, `lint`, `format:check`                                                                                                   |
| `agent-runtime`    | `@collab/feature-agent-runtime`     | `build`, `typecheck`, `dev`, `test`, `test:coverage`, `coverage`, `lint`, `format:check`                                                                                                   |
| `collab-agent-mcp` | `@collab/artifact-collab-agent-mcp` | `build`, `start`, `dev`, `smoke:chat`                                                                                                                                                      |
| `e2e`              | `@collab/e2e`                       | `test`, `test:p0`, `test:p0p1`, `test:p1`, `test:p2`, `test:rag`, `test:chat-runtime`, `test:live`, `test:coverage`, `coverage`, `typecheck`                                               |

Current owner directories:

```text
apps/components/generic-sub-domain/chat-gateway/scripts
apps/components/core-domain/conversation/test
apps/components/core-domain/agent-runtime/test
apps/agent/collab-agent-mcp/scripts
e2e/resources
e2e/scripts
e2e/tests
e2e/tests/resources
```

Active references found outside `resources/harness/`:

| Area                                                       | Current Reference                                                       | Cleanup Meaning                                                                     |
| ---------------------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `agent-runtime` README                                     | `resources/harness/metrics.md`, `guideline.md`                          | rewrite to the new metric reference location                                        |
| `agent-runtime` phase snapshot test                        | `resources/harness/phase-pattern-selection-vocabulary.json`             | update expected artifact source/path                                                |
| `agent-runtime` phase snapshot test                        | `resources/harness/examples/runtime-preparation-phase-candidate.json`   | update expected fixture source/path or replace with module-owned fixture            |
| `docs/plan/chat-gateway/rsc/**` and `docs/plan/plugins/**` | phase vocabulary paths                                                  | rewrite if the plan remains active; otherwise mark as historical                    |
| `docs/plan/harness/**`                                     | many script and vocabulary paths                                        | preserve as historical evidence or archive before deleting live `resources/harness` |
| `e2e`                                                      | current scripts use `e2e/resources/chat-runtime-quality-scenarios.json` | merge or delete old duplicate scenario document                                     |

## Script Ownership Discovery Gate

The Python files under `resources/harness/scripts/` are active harness
engineering support tools unless the ownership matrix proves otherwise. Before
moving, rewriting, or deleting any Python support script, produce a script
ownership matrix in the `Execution Record`.

Current evidence:

- Python compilation passes for `resources/harness/scripts/*.py`.
- The support test suite is real and broad, but currently fails one path
  expectation because the scripts still look for old
  `apps/components/chat-gateway/**` paths instead of current
  `apps/components/generic-sub-domain/chat-gateway/**` paths.
- `harness_next_action_report.py --plan-dir docs/plan/harness --format json`
  can still produce the current harness decision summary.
- `harness_promotion_evidence_intake.py validate-runners --plan-dir
docs/plan/harness --format json` currently fails because runner source path
  resolution still assumes the old `apps/components/chat-gateway/**` location.
- The files are not package-script or application-runtime entrypoints; they are
  report-only harness operation tools referenced by `docs/plan/harness/**`.

Discovery commands:

```sh
node -e 'const fs=require("fs"); for (const p of process.argv.slice(1)) { const j=JSON.parse(fs.readFileSync(p,"utf8")); console.log("\\n"+p); console.log(JSON.stringify(j.scripts ?? {}, null, 2)); }' \
  apps/components/generic-sub-domain/chat-gateway/package.json \
  apps/components/core-domain/conversation/package.json \
  apps/components/core-domain/agent-runtime/package.json \
  apps/agent/collab-agent-mcp/package.json \
  e2e/package.json
find apps/components/generic-sub-domain/chat-gateway \
  apps/components/core-domain/conversation \
  apps/components/core-domain/agent-runtime \
  apps/agent/collab-agent-mcp e2e \
  -maxdepth 5 -type d \( -name scripts -o -name test -o -name tests -o -name fixtures -o -name resources \) | sort
rg "harness|phase requirement|phase_requirement|promotion-intake|evidence-json|paired-evidence|chat-runtime-quality-scenarios" \
  apps/components/generic-sub-domain/chat-gateway \
  apps/components/core-domain/conversation \
  apps/components/core-domain/agent-runtime \
  apps/agent/collab-agent-mcp e2e \
  --glob '!node_modules/**' --glob '!dist/**' --line-number
rg "check_harness_plan_packets|harness_next_action_report|harness_promotion_evidence_intake|phase_.*_report|resources/harness/scripts" \
  package.json Makefile apps e2e artifacts docs resources \
  --glob '!node_modules/**' --glob '!dist/**' --glob '!resources/harness/**' --line-number
```

Matrix columns:

| Column                  | Meaning                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------ |
| `formerPath`            | original file under `resources/harness/scripts`                                      |
| `currentCallers`        | package scripts, tests, docs, or CLI references found by search                      |
| `importsOrSharedPolicy` | Python imports or shared constants that another retained script needs                |
| `defaultPaths`          | hard-coded plan, vocabulary, tmp, or module paths                                    |
| `emittedCommands`       | commands printed by the script for humans to run                                     |
| `currentModuleBehavior` | current `chat-gateway`, `conversation`, `agent-runtime`, or E2E behavior it supports |
| `taskCoupling`          | old board, one-off plan packet, old path, or temporary evidence dependency           |
| `targetOwner`           | loop architecture, agent operation, engineering, module, E2E, historical, or delete  |
| `action`                | rewrite, convert to reference doc, move with tests, merge into E2E, or delete        |

Module-specific expectations:

- `chat-gateway`: keep executable harness scripts only when they support the
  current `cli`, `paired-evidence`, prompt-run lifecycle projection,
  runtime-manifest projection, socket/CLI parity, or gateway report behavior.
- `conversation`: do not add executable scripts unless package scripts or
  repeated commands prove a conversation-owned harness command is needed. Route
  and coordination material should normally become tests or fixtures.
- `agent-runtime`: prioritize README, quality metric, phase requirement, and
  runtime-preparation fixture updates. Do not place general loop architecture
  reports inside the module.
- `e2e`: own live scenario catalogs and E2E-only runners. Merge scenario JSON
  into `e2e/resources/**` only when current E2E tests or scripts can consume it.

Acceptance:

- every former support script has one matrix row;
- every retained executable script has a current caller or a documented current
  repeated command;
- every deleted support script has either a converted reference or a deletion
  reason;
- no new module `scripts/` directory is created without caller evidence.
- retained Python support tools compile and run from their new owner path;
- retained Python support tests pass after current path rewrites.

## Strong-Coupling Filter

Apply this filter to documents, examples, and scripts before selecting a target
owner.

Classify as task-coupled unless a current module or loop package need remains:

- hard-coded P1/P2/P3/P4 promotion board state;
- hard-coded `resources/plan/harness` queue files;
- one-off `tmp/harness/**` evidence paths;
- commands that mention old module paths such as `apps/components/chat-gateway`;
- user-decision packet wording that cannot be reused outside the original task;
- examples whose only purpose is validating a completed patch slice;
- scenario prompts that reference obsolete context-package or worktree material.

Task-coupled content may still contribute reusable guidance, but the old file
should not survive as a live script, fixture, or package document.

## Harness Engineering Tooling Target

Do not collapse all Python files into documentation. Preserve operational
tooling that is still needed for harness engineering.

Recommended ownership:

```text
artifacts/loop-architecture/package/harness-engineering/
  harness-engineering.md
  scripts/
    check_harness_plan_packets.py
    harness_evidence_signal_policy.py
    harness_next_action_report.py
    harness_priority_gate_policy.py
    harness_promotion_evidence_intake.py
    test_check_harness_plan_packets.py
    test_harness_evidence_signal_policy.py
    test_harness_next_action_report.py
    test_harness_priority_gate_policy.py
    test_harness_promotion_evidence_intake.py
```

This package owns report-only harness operation tools that inspect planning
packets, evidence intake drafts, priority gates, and next-action summaries.

Required rewrites:

- default plan directory becomes `docs/plan/harness`;
- emitted command strings point to the current plan root and current module
  paths;
- `apps/components/chat-gateway/**` source and package paths are rewritten to
  `apps/components/generic-sub-domain/chat-gateway/**`;
- references to `resources/harness/scripts/**` in live instructions are
  rewritten to the new script owner path;
- hard-coded P1/P2/P3/P4 examples stay only when they are part of the current
  harness operating contract. Otherwise extract the generic gate rule and remove
  the completed task-specific detail.

Deletion rule:

- do not delete a core harness engineering script merely because it is coupled
  to old paths;
- first update the paths and tests;
- delete only after a replacement script, package check, or reference document
  preserves the useful operation.

## Target Ownership

### Loop Architecture

Move or re-express reusable phase contracts under loop architecture:

```text
artifacts/loop-architecture/package/harness-phase-contract/
  harness-phase-contract.md
  vocabularies/
    phase-pattern-selection-vocabulary.json
    phase-agent-capability-vocabulary.json
    phase-artifact-integration-vocabulary.json
    phase-communication-policy-vocabulary.json
    phase-configuration-resolution-vocabulary.json
    phase-interruption-vocabulary.json
    phase-lifecycle-envelope-vocabulary.json
    phase-lifecycle-prompt-run-mapping-vocabulary.json
    phase-lifecycle-rollback-vocabulary.json
    phase-lifecycle-transition-vocabulary.json
    phase-observation-vocabulary.json
  examples/
    generic-phase-observation-mapping-example.json
    improvement-routing-observation-mapping-example.json
    lifecycle-transition-decision-example.json
    lifecycle-rollback-policy-example.json
  scripts/
    phase_*_report.py
```

Rationale:

- the vocabulary is not owned by one application module;
- the files are `report_only`;
- they describe reusable loop phase behavior, not production runtime behavior;
- the existing loop package checker infrastructure already lives under
  `artifacts/loop-architecture/scripts`.

Registration work:

- add the package to
  `artifacts/loop-architecture/registry/loop-artifact-index.md`;
- link the package from `artifacts/loop-architecture/skill/loop-operation`;
- document that these vocabularies are advisory until explicitly promoted by a
  lifecycle package decision.

Also register `artifacts/loop-architecture/package/harness-engineering/` if the
core Python operation tools are retained there.

### Agent Operation

Re-express general harness operation guidance under agent operation:

```text
artifacts/agents/agent-operation/references/harness-operation-guidelines.md
artifacts/agents/agent-operation/references/harness-evidence-and-promotion.md
artifacts/agents/agent-operation/skill/planning-and-task-breakdown/references/harness-plan-packet-guidance.md
```

Candidate sources:

- `resources/harness/guideline.md`;
- reusable portions of `check_harness_plan_packets.py`;
- reusable portions of `harness_next_action_report.py`;
- reusable portions of `harness_promotion_evidence_intake.py`.

Keep only material that helps current agents:

- state how to collect evidence;
- state how to keep report-only tools from becoming runtime gates;
- state how to classify next actions;
- state how to record bounded validation.

Remove material that is tied to a specific old P1/P2/P3/P4 promotion board,
one-off user decision packet, or old `resources/plan/harness` work queue.

### Engineering

Re-express stable quality metric definitions under engineering:

```text
artifacts/agents/engineering/references/harness-quality-metrics.md
artifacts/agents/engineering/skill/code-review-and-quality/references/harness-validation-metrics.md
```

Candidate source:

- `resources/harness/metrics.md`;
- the general metric taxonomy from `resources/harness/guideline.md`.

Keep only current application-facing material:

- metric IDs used by `agent-runtime` quality code;
- gate names that still map to current domain types;
- data source and aggregation descriptions that match current modules.

Remove or rewrite:

- old root `features/*` path examples;
- obsolete service names;
- claims that are not represented by current code or package boundaries.

### E2E

Handle `resources/harness/chat-runtime-prompt-e2e-scenarios.json` by comparing
it against the existing live E2E resource:

```text
e2e/resources/chat-runtime-quality-scenarios.json
```

Execution rule:

- do not keep two competing chat-runtime scenario catalogs;
- merge only scenarios that still describe current application behavior;
- prefer the existing `e2e/resources/chat-runtime-quality-scenarios.json`
  schema because `e2e/scripts/e2e-chat-runtime.mjs` and
  `e2e/tests/resources/quality-scenarios.test.ts` already consume it;
- delete old scenarios whose plan references point only to obsolete harness
  tasks or context packages that are no longer active.

### Chat Gateway

`chat-gateway` currently owns a package-local `scripts/` directory and exposes
runtime/evidence commands through package scripts. Harness cleanup must inspect
the following surfaces before moving anything into the module:

```text
apps/components/generic-sub-domain/chat-gateway/package.json
apps/components/generic-sub-domain/chat-gateway/scripts/
apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/
apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/
```

Move into `chat-gateway` only when the script or fixture is about gateway-owned
behavior:

- prompt-run lifecycle projection;
- public prompt-run status projection;
- CLI evidence writing;
- socket/CLI parity evidence;
- runtime manifest projection as seen by the gateway;
- gateway-owned report commands.

Recommended target when a file remains executable:

```text
apps/components/generic-sub-domain/chat-gateway/scripts/harness/
```

Recommended target when a file is only test data:

```text
apps/components/generic-sub-domain/chat-gateway/test/fixtures/harness/
```

Do not move old promotion-intake policy helpers into `chat-gateway` if their
only purpose is deciding whether product code is allowed. That policy belongs
to agent operation or loop architecture, not the gateway runtime.

### Conversation

`conversation` currently exposes tests but no package-local `scripts/`
directory. Harness cleanup must inspect these surfaces before creating one:

```text
apps/components/core-domain/conversation/package.json
apps/components/core-domain/conversation/test/
apps/components/core-domain/conversation/domain/
apps/components/core-domain/conversation/application/
```

Move into `conversation` only when the remaining fixture describes
conversation-owned behavior:

- route contract shape;
- coordination request and approval semantics;
- execution expectation read model;
- route-control-plane policy;
- instruction intent classification.

Recommended target for retained examples:

```text
apps/components/core-domain/conversation/test/fixtures/harness/
```

Create `apps/components/core-domain/conversation/scripts/` only if a current
package script or repeated developer command needs an executable conversation
harness. Do not create a script directory just to preserve old files.

### Agent Runtime

`agent-runtime` is the module with the strongest active harness references.
Cleanup must preserve its current domain meaning while replacing old paths.

Inspect and update:

```text
apps/components/core-domain/agent-runtime/README.md
apps/components/core-domain/agent-runtime/test/phase-requirement-snapshot.test.ts
apps/components/core-domain/agent-runtime/test/*phase*.test.ts
apps/components/core-domain/agent-runtime/domain/quality/
apps/components/core-domain/agent-runtime/domain/workflow-declaration/
apps/components/core-domain/agent-runtime/application/
```

Move or re-express retained runtime preparation examples as module fixtures:

```text
apps/components/core-domain/agent-runtime/test/fixtures/harness/
  runtime-preparation-phase-candidate.json
  runtime-preparation-agent-capability-binding-example.json
  runtime-preparation-artifact-integration-example.json
  runtime-preparation-configuration-resolution-example.json
  runtime-preparation-phase-interruption-resume-example.json
  runtime-collaboration-communication-policy-example.json
  runtime-telemetry-observation-mapping-example.json
  runtime-tool-policy-observation-mapping-example.json
```

If these fixtures are not loaded by tests, prefer re-expressing the stable
concepts in `artifacts/loop-architecture/package/harness-phase-contract/`
instead of keeping module-local JSON.

Update expected source labels:

- replace `source: 'resources_harness'` with an explicit current source such as
  `source: 'loop_architecture_artifact'`, `source: 'agent_runtime_fixture'`, or
  another existing project vocabulary value if the domain type already limits
  allowed strings;
- replace old `resources/harness/**` paths with the selected new paths.

## Removal Criteria

Delete instead of converting when a file is:

- a one-off work queue, promotion board, or patch-intake decision helper for a
  past harness run;
- only useful for the old `resources/plan/harness` layout;
- duplicative of a current `e2e/resources/**` scenario document;
- a script that emits commands against old package paths such as
  `apps/components/chat-gateway` instead of the current
  `apps/components/generic-sub-domain/chat-gateway`;
- not referenced by code, tests, package scripts, or active plans after its
  reusable concepts have been extracted.

Keep or convert when a file is:

- a loop-architecture vocabulary used across modules;
- a metric definition referenced by `agent-runtime`;
- a fixture that maps directly to a current module test or public behavior;
- a script that remains useful as report-only support tooling after old
  task-specific commands are removed.

## Execution Slices

### Slice 1: Evidence Snapshot

Capture current state before editing.

Commands:

```sh
find resources/harness -maxdepth 3 -type f | sort
rg "resources/harness|phase-[a-z-]+-vocabulary|harness_.*\\.py|check_harness_plan_packets" \
  package.json apps e2e artifacts docs resources \
  --glob '!node_modules/**' --glob '!dist/**' --line-number
node -e 'const fs=require("fs"); for (const f of process.argv.slice(1)) JSON.parse(fs.readFileSync(f,"utf8"));' \
  resources/harness/*.json resources/harness/examples/*.json
python3 -m py_compile resources/harness/scripts/*.py
python3 -m unittest discover -s resources/harness/scripts -p 'test_*.py'
```

Acceptance:

- inventory is recorded;
- active and historical references are separated;
- the script ownership matrix is started for all support scripts;
- task-coupled files are flagged before any move target is selected;
- current JSON and Python support scripts are known-good before conversion.

### Slice 2: Create Loop Phase Contract Package

Create the loop-architecture package for reusable vocabularies.

Target:

```text
artifacts/loop-architecture/package/harness-phase-contract/
```

Work:

- copy or rewrite vocabulary JSON with updated `sourceDocuments`;
- add a package README or governance document explaining:
  - `report_only` status;
  - allowed use by loop agents;
  - prohibition on hidden runtime gates;
  - relation to lifecycle, prompt-run mapping, rollback, interruption, and
    observation vocabulary;
- add generic examples only after stripping module-specific task history;
- move phase report scripts only if they can use relative paths within the new
  package and remain advisory.

Acceptance:

- package is registered in
  `artifacts/loop-architecture/registry/loop-artifact-index.md`;
- loop architecture checks pass;
- no package document points back to `resources/harness`.

### Slice 3: Re-Express Agent Operation Guidance

Convert the reusable parts of `guideline.md` and selected support script policy
into agent-operation references.

Target:

```text
artifacts/agents/agent-operation/references/harness-operation-guidelines.md
artifacts/agents/agent-operation/references/harness-evidence-and-promotion.md
artifacts/agents/agent-operation/skill/planning-and-task-breakdown/references/harness-plan-packet-guidance.md
```

Work:

- describe how loop agents should treat report-only harness evidence;
- preserve general evidence intake and next-action principles;
- remove P1/P2/P3/P4 board-specific action selection unless it is converted to
  a generic priority-gate concept;
- update relevant `SKILL.md` files to link the new references.

Acceptance:

- `artifacts/agents/agent-operation` package checks pass;
- old command examples are not presented as current required commands unless
  their scripts still exist in a new owner location.

### Slice 4: Re-Express Engineering Metrics

Convert current metric definitions into engineering-owned references.

Target:

```text
artifacts/agents/engineering/references/harness-quality-metrics.md
artifacts/agents/engineering/skill/code-review-and-quality/references/harness-validation-metrics.md
```

Work:

- preserve metric IDs and gate meanings that current `agent-runtime` code
  references;
- update module names and paths to current project structure;
- remove stale `features/*` or old service ownership examples;
- link the metric reference from engineering skill/package documents.

Acceptance:

- `agent-runtime` README points to the new metric reference;
- `agent-runtime` comments that mention `metrics.md` remain meaningful or are
  updated to the new artifact name;
- engineering package checks pass.

### Slice 5: Classify And Place Module Fixtures

Review every `resources/harness/examples/*.json` file.

Classification table to produce in the execution record:

| Former Pattern                 | Default Handling                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------- |
| `chat-gateway-*`               | keep only gateway-owned projection/interrupt examples; otherwise extract to loop package    |
| `conversation-*`               | keep route/coordination examples as conversation fixtures only if current tests need them   |
| `runtime-*`                    | keep runtime preparation examples as agent-runtime fixtures only if current tests need them |
| `lifecycle-*`                  | move generic lifecycle examples to loop phase contract package                              |
| `*-configuration-resolution-*` | move generic configuration resolution examples to loop package unless module-specific       |
| `*-observation-*`              | move generic observation examples to loop package or engineering metric reference           |

Acceptance:

- module fixtures do not reference old `resources/harness` paths;
- fixtures that remain in modules are backed by a test or README reference;
- examples that are purely illustrative live in loop artifacts, not module
  packages.

### Slice 6: Handle Chat Runtime E2E Scenarios

Compare:

```text
resources/harness/chat-runtime-prompt-e2e-scenarios.json
e2e/resources/chat-runtime-quality-scenarios.json
```

Work:

- merge active scenarios into `e2e/resources/chat-runtime-quality-scenarios.json`
  only if they still match current application behavior;
- keep the existing `e2e` schema and priority fields;
- update plan refs inside retained scenarios from old resources paths to current
  docs or artifacts paths;
- delete scenarios that only validate old context-specific harness work.

Acceptance:

- `e2e/scripts/e2e-chat-runtime.mjs --list` can list the retained catalog;
- `e2e/tests/resources/quality-scenarios.test.ts` passes;
- no E2E script defaults to `resources/harness/**`.

### Slice 7: Convert Or Remove Support Scripts

Classify Python scripts by current value. Start from the assumption that the
core support scripts are real harness engineering tooling, then remove only the
parts that are obsolete or task-coupled.

| Script Group                           | Candidate Owner                | Handling                                                               |
| -------------------------------------- | ------------------------------ | ---------------------------------------------------------------------- |
| `phase_*_report.py`                    | loop phase contract package    | retain when paths are updated and reports validate phase vocabularies  |
| `check_harness_plan_packets.py`        | harness engineering package    | retain if current `docs/plan/harness` packet structure remains active  |
| `harness_next_action_report.py`        | harness engineering package    | retain as report-only next-action summary after old paths are updated  |
| `harness_promotion_evidence_intake.py` | harness engineering package    | retain while promotion intake validation remains a harness operation   |
| `harness_priority_gate_policy.py`      | harness engineering package    | retain shared gate policy; remove only completed-board-specific detail |
| `harness_evidence_signal_policy.py`    | harness engineering package    | retain signals still emitted by current TypeScript runners             |
| `test_*.py`                            | same owner as retained scripts | move only with scripts that remain executable                          |

Script rules:

- update `ROOT` calculations after moving scripts;
- update default vocabulary and plan directories;
- remove command constants that point to old package paths;
- keep advisory warnings in retained scripts;
- avoid adding package scripts until a current module or `docs/plan` command
  needs the script.
- update tests that still assert old `apps/components/chat-gateway` or
  `resources/plan/harness` locations.

Acceptance:

- retained scripts compile;
- retained script tests pass from the new location;
- deleted scripts have their useful policy represented in docs;
- no current package script points to `resources/harness/scripts`.
- `harness_next_action_report.py --plan-dir docs/plan/harness --format json`
  succeeds from the new location;
- `harness_promotion_evidence_intake.py validate-runners --plan-dir
docs/plan/harness --format json` resolves current TypeScript runner paths;
- `check_harness_plan_packets.py docs/plan/harness --strict` either passes or
  reports only intentionally historical path findings listed in the execution
  record.

### Slice 7A: Add Harness Governance Fitness

Evaluate and add governance fitness for the harness engineering structure.

Current governance layout already centralizes fitness under `governance/` and
the root `governance/governance-fitness.mjs` rejects module-local fitness files.
Add harness-specific governance only if it can check stable structure rather
than one-off work history.

Recommended target:

```text
governance/harness/harness-engineering-fitness.mjs
```

Candidate checks:

- `resources/harness/` no longer exists after migration;
- retained harness engineering Python scripts live under the approved
  loop-architecture package path;
- retained Python tests live beside retained Python scripts;
- retained Python files compile;
- live harness scripts do not contain old `apps/components/chat-gateway` paths;
- live harness scripts do not default to `resources/plan/harness`;
- live harness docs do not reference `resources/harness/scripts/**` except in
  this cleanup plan or clearly marked historical records;
- package-level `fitness` scripts remain centralized and are not added to
  `chat-gateway`, `conversation`, or `agent-runtime`;
- live E2E scenario catalogs are under `e2e/resources/**`, not
  `resources/harness/**`;
- harness phase vocabularies are registered under loop architecture.

Integration:

- add the new governance command to `governance/governance-fitness.mjs`;
- optionally expose `fitness:harness` in root `package.json` only if the
  existing script taxonomy accepts a named root fitness command;
- do not add module-local `fitness` scripts.

Acceptance:

```sh
node governance/harness/harness-engineering-fitness.mjs
node governance/governance-fitness.mjs
npm run fitness:import-path
```

If the full `npm run fitness` remains blocked by unrelated plugin-runtime or
workspace preconditions, record that separately and keep the harness governance
result explicit.

### Slice 8: Update Active References

Rewrite active references after ownership decisions are complete.

Required active updates:

- `apps/components/core-domain/agent-runtime/README.md`;
- `apps/components/core-domain/agent-runtime/test/phase-requirement-snapshot.test.ts`;
- active `docs/plan/chat-gateway/**` and `docs/plan/plugins/**` documents that
  should keep pointing to phase vocabularies;
- any `artifacts/**` docs or scripts that reference old harness paths;
- any retained `docs/plan/harness/**` document if it is still considered active.

Historical handling:

- old execution records may keep old command output only if they are clearly
  labeled historical;
- if historical docs are updated, prefer adding a short migration note over
  rewriting evidence commands that were true at the time;
- do not let historical references block deletion of the live
  `resources/harness/` directory if no current command depends on them.

Acceptance:

```sh
rg "resources/harness" \
  package.json apps e2e artifacts docs/plan \
  --glob '!node_modules/**' --glob '!dist/**' \
  --glob '!docs/plan/project-structure/resources-harness-cleanup-plan.md' \
  --line-number
```

Any remaining matches must be explicitly listed as historical in the execution
record.

### Slice 9: Delete Old Directory

Delete `resources/harness/` only after Slices 2-8 pass.

Acceptance:

```sh
test ! -e resources/harness
git ls-files resources/harness | wc -l
```

Expected `git ls-files` count: `0`.

## Validation Matrix

Run the checks that correspond to the files changed by the slice.

Core cleanup checks:

```sh
test ! -e resources/harness
git ls-files resources/harness | wc -l
rg "resources/harness" package.json apps e2e artifacts docs/plan \
  --glob '!node_modules/**' --glob '!dist/**' \
  --glob '!docs/plan/project-structure/resources-harness-cleanup-plan.md' \
  --line-number
npx prettier --check docs/plan/project-structure/resources-harness-cleanup-plan.md
```

Loop artifact checks:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/loop-architecture
python3 artifacts/loop-architecture/scripts/check_loop_registry.py
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
```

Agent package checks:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agents/agent-operation
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agents/agent-operation
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agents/engineering
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agents/engineering
```

Module and E2E checks:

```sh
npm --prefix apps/components/core-domain/agent-runtime run test -- phase-requirement-snapshot.test.ts
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix e2e run test -- resources/quality-scenarios.test.ts
node e2e/scripts/e2e-chat-runtime.mjs --list
```

Python support checks, if any Python harness scripts remain:

```sh
python3 -m py_compile <new-script-dir>/*.py
python3 -m unittest discover -s <new-script-dir> -p 'test_*.py'
```

## Completion Audit

The cleanup is complete only when:

- `resources/harness/` no longer exists;
- all useful phase vocabularies are represented under
  `artifacts/loop-architecture/**`;
- all reusable harness operation guidance is represented under
  `artifacts/agents/agent-operation/**`;
- all reusable quality metric guidance is represented under
  `artifacts/agents/engineering/**`;
- module-specific fixtures remain only under their module or `e2e/resources`;
- old task-specific promotion-board logic has been removed or clearly reduced
  to generic guidance;
- `chat-gateway`, `conversation`, and `agent-runtime` references point to the
  current owners;
- validation commands and known residual failures are recorded in this document
  under an `Execution Record` section.

## Execution Record

Status: implemented and verified.

Completed conversion work:

- root `resources/harness/` was removed as a live directory;
- reusable phase vocabulary JSON moved to
  `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/`;
- generic phase examples moved to
  `artifacts/loop-architecture/package/harness-phase-contract/examples/`;
- phase report scripts moved to
  `artifacts/loop-architecture/package/harness-phase-contract/scripts/`;
- core Python harness engineering tools and their focused tests moved to
  `artifacts/loop-architecture/package/harness-engineering/scripts/`;
- harness operation guidance moved to
  `artifacts/agents/agent-operation/references/harness-operation-guidelines.md`;
- harness quality metrics moved to
  `artifacts/agents/engineering/references/harness-quality-metrics.md`;
- `chat-gateway`, `conversation`, and `agent-runtime` examples moved to
  module-owned `test/fixtures/harness/` directories;
- the legacy chat runtime prompt scenarios were merged into
  `e2e/resources/chat-runtime-quality-scenarios.json` and the duplicate legacy
  file was removed;
- `agent-runtime` README and phase requirement snapshot expectations were
  updated to reference the new artifact and fixture owners;
- `agent-runtime` phase artifact source vocabulary now names
  `loop_architecture_artifact`, `agent_runtime_fixture`, and
  `harness_engineering` owners instead of the removed harness source;
- `chat-gateway` local routing knowledge now reads
  `e2e/resources/routing-knowledge-manifest.json`, and that manifest is
  generated from the current `docs/plan` corpus while excluding this cleanup
  plan;
- loop registry now registers:
  - `artifacts/loop-architecture/package/harness-phase-contract/`;
  - `artifacts/loop-architecture/package/harness-engineering/`;
- governance now includes
  `governance/harness/harness-engineering-fitness.mjs` and the root
  governance runner calls it;
- harness packet checking now accepts current locations for legacy
  `core-domain/agent-runtime/**` artifact paths and classifies
  `tmp/harness/**` as transient execution evidence instead of required source
  artifacts;
- E2E chat runtime quality scenarios and RAG probes now reference
  `docs/plan/**` instead of the old `resources/plan/**` path;
- live `docs/plan/harness/**` support owner wording was rewritten to
  `harness-phase-contract / harness-engineering`;
- stale `resources/harness` and `resources/plan/harness` references were
  removed from active app, E2E, artifact, governance, and plan surfaces outside
  this cleanup execution record.

Support script ownership matrix:

| Former Pattern                         | Current Owner                                                         | Action                                            |
| -------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------- |
| `phase_*_report.py`                    | `artifacts/loop-architecture/package/harness-phase-contract/scripts/` | retained as advisory phase vocabulary reports     |
| `check_harness_plan_packets.py`        | `artifacts/loop-architecture/package/harness-engineering/scripts/`    | retained as report-only packet checker            |
| `harness_next_action_report.py`        | `artifacts/loop-architecture/package/harness-engineering/scripts/`    | retained as report-only next-action summary       |
| `harness_promotion_evidence_intake.py` | `artifacts/loop-architecture/package/harness-engineering/scripts/`    | retained as report-only evidence intake validator |
| `harness_priority_gate_policy.py`      | `artifacts/loop-architecture/package/harness-engineering/scripts/`    | retained as shared support policy                 |
| `harness_evidence_signal_policy.py`    | `artifacts/loop-architecture/package/harness-engineering/scripts/`    | retained as shared runner signal policy           |
| `test_*.py`                            | same harness engineering script directory                             | retained beside executable support tools          |

Validation completed:

```sh
test ! -e resources/harness
git ls-files resources/harness | wc -l
python3 -m py_compile artifacts/loop-architecture/package/harness-engineering/scripts/*.py artifacts/loop-architecture/package/harness-phase-contract/scripts/*.py
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s artifacts/loop-architecture/package/harness-engineering/scripts -p 'test_*.py'
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/phase_pattern_selection_report.py apps/components/core-domain/agent-runtime/test/fixtures/harness/runtime-preparation-phase-candidate.json
npm --prefix apps/components/core-domain/agent-runtime run test -- phase-requirement-snapshot.test.ts
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
node e2e/scripts/routing/routing-knowledge-build.mjs
npm --prefix e2e run test -- resources/quality-scenarios.test.ts
node e2e/scripts/e2e-chat-runtime.mjs --list
node governance/harness/harness-engineering-fitness.mjs
node governance/governance-fitness.mjs
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/loop-architecture/package/harness-phase-contract
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/loop-architecture/package/harness-engineering
python3 artifacts/loop-architecture/scripts/check_loop_registry.py
rg "resources/harness|resources/plan/harness" package.json apps e2e artifacts docs/plan governance --glob '!node_modules/**' --glob '!dist/**' --glob '!docs/plan/project-structure/resources-harness-cleanup-plan.md' --line-number
```

Results:

- `resources/harness` is absent and `git ls-files resources/harness` reports
  `0`;
- retained Python tools compile;
- harness engineering Python tests pass: 151 tests;
- harness packet checker passes in strict mode with 0 issues and 0 warnings;
- next-action report returns `new_evidence_required` with
  `productCodeAllowed=false`;
- promotion intake runner validation returns `ok: true`;
- `agent-runtime` focused phase requirement test passes: 3 tests;
- `agent-runtime` typecheck passes;
- `conversation` tests pass: 32 files, 180 tests;
- `chat-gateway` tests pass: 256 files, 648 tests;
- `chat-gateway` typecheck passes;
- routing knowledge manifest rebuild succeeds with 430 documents;
- E2E quality scenario resource tests pass;
- E2E chat runtime scenario list reports 12 scenarios;
- harness governance fitness passes;
- root governance fitness passes;
- both new loop packages and registry checks pass.
- stale path search for `resources/harness` and `resources/plan/harness`
  returns no matches outside this cleanup execution record.

## Next Action

This cleanup plan is complete. Continue with a separate project-structure slice
only if broader `resources/plan/**` historical wording or unrelated component
tsconfig references need a repository-wide migration.
