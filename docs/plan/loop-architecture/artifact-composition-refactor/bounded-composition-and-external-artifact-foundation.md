# Loop Architecture Composition And External Artifact Foundation

## Selection

This is the single executable phase selected for the bounded Loop Architecture
artifact-composition refactor. It realizes the user's requested high-level
Workflow model, reusable Gate identity, external-provider artifact boundary,
and Skill/Tool/MCP fallback without deleting the current compatibility
surfaces.

The six-mode decision is `single_task`: this phase performs one bounded,
multi-file architecture change with deterministic validation. The execution
surface is `local_coordinator_only`; no parallel writer or child worktree is
selected.

## Goal

Make Loop Architecture able to provide a reusable high-level Workflow that
composes reusable Loops, while keeping Agent Architecture, Agent profiles,
Gate bindings, contracts, runtime evidence, and external capabilities as
separate referenced responsibilities.

Provider and external-domain facts must be representable under
`artifacts/external/**`. When a functional requirement cannot be realized by a
declarative Loop artifact alone, the Workflow must be able to bind a Skill,
Tool, MCP surface, or external capability through an explicit application-port
and qualification boundary.

## Owner And Scope

- Owner module: Loop Architecture framework artifacts.
- Supporting owner: Agent Runtime model-provider adapter for the OpenAI catalog
  consumer.
- Write scope:
  - `docs/architecture/loop-architecture-artifact-composition.md`;
  - `docs/architecture/project-structure.md` for the new source-root boundary;
  - this plan document;
  - `artifacts/loop-architecture/{README.md,workflow/**,package/**,registry/**}`
    only where required by the new contracts and generated inventory;
  - `artifacts/external/**`;
  - exact OpenAI provider-catalog consumers.
- Out of scope:
  - runtime Workflow activation;
  - tool or MCP installation;
  - provider calls or credential access;
  - broad Hook, lifecycle, governance, or plan-history deletion;
  - promotion from `report_only` to strict or hard-gate control.

## Entry Gate

- the architecture composition guidance exists and is attributable to this
  request;
- the current Workflow pattern, tool-adapter, artifact inventory, and Agent
  Runtime provider-catalog consumers have been inspected;
- the only pre-existing working-tree change is the untracked composition
  guidance produced for the same user objective;
- no parallel writer is selected for the touched paths.

If an overlapping writer, unknown owner, generated-output conflict, or runtime
activation requirement appears, stop and route to worktree settlement or a
separate phase.

## Owned Outputs

1. expanded composition guidance defining Workflow-over-Loop composition and
   external capability fallback;
2. a provider-neutral `workflow-composition/v1` contract with schema, example,
   checker, and negative tests;
3. one reusable high-level functional-requirement-realization Workflow under
   `artifacts/loop-architecture/workflow/**`;
4. a provider-neutral `external-artifact/v1` contract and
   `artifacts/external/**` source layout;
5. the OpenAI GPT-5.6 provider catalog relocated to its external owner with all
   active consumers updated;
6. reusable-artifact classification extended so Gate and external capability
   artifacts are not collapsed into generic contract-checker identities;
7. regenerated reusable-artifact inventory projections.

## Compatibility Impact

- `workflow-pattern-registry-contract` continues to own canonical intra-Loop
  execution kernels. The new Workflow contract owns inter-Loop composition and
  does not add a seventh kernel.
- Existing `harness-loop/v1` manifests remain valid reusable Loop definitions.
- Existing Agent Runtime domain and adapter APIs remain unchanged; only the
  source catalog path changes.
- The prior provider-catalog path is removed only after repository consumers
  are migrated and targeted tests pass.
- Existing Hook and lifecycle documents remain in place for later bounded
  migration.

## Completion Contract

- a Workflow contains at least two unique Loop nodes and an acyclic edge graph;
- every entry and terminal node exists, every edge endpoint resolves, and every
  produced requirement has one declared producer;
- every requirement has one realization binding from its primary Loop through
  the Loop-local Workflow, Agent Architecture, Agent profiles or dynamic-Agent
  contract, Gate binding, Contract/Checker, and runtime-evidence contract;
- Gate definitions and exact edge bindings remain distinct;
- Skill, Tool, MCP, and external-capability bindings require an application
  port, qualification evidence, effect class, fallback, and failure policy;
- no binding embeds commands, credentials, prompts, private reasoning,
  mutable runtime handles, or absolute local paths;
- external facts have an owner, source evidence, observation time, refresh
  triggers, adapter boundary, limitations, and no authority effect;
- Gate is a first-class reusable responsibility in the catalogs, schemas,
  deterministic checkers, and evaluation fixtures;
- the relocated OpenAI catalog is consumed from `artifacts/external/**`;
- targeted contract tests, reusable inventory parity, Loop Architecture
  checks, Agent Runtime focused tests, formatting, and relevant repository
  fitness pass.

## Validation

```sh
python3 artifacts/loop-architecture/package/workflow-composition-contract/scripts/test_workflow_composition.py
python3 artifacts/loop-architecture/package/external-artifact-contract/scripts/test_external_artifact.py
node --test artifacts/loop-architecture/package/engineering-decision-rubric-contract/scripts/test_check_engineering_decision_rubric.cjs
python3 -m unittest artifacts/loop-architecture/package/reusable-artifact-assessment-contract/scripts/test_reusable_artifact_inventory.py
python3 artifacts/loop-architecture/package/reusable-artifact-assessment-contract/scripts/check_reusable_artifact_inventory.py artifacts/loop-architecture/registry/reusable-artifact-inventory.json --record-kind inventory
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
npm --prefix apps/components/core-domain/agent-runtime test -- --run openai-gpt-5-6-provider-catalog-adapter.test.ts
npx prettier --check docs/architecture/loop-architecture-artifact-composition.md docs/plan/loop-architecture/artifact-composition-refactor/bounded-composition-and-external-artifact-foundation.md artifacts/external/README.md artifacts/loop-architecture/package/workflow-composition-contract/README.md artifacts/loop-architecture/package/external-artifact-contract/README.md
```

Run `npm run fitness` if the focused checks reveal cross-boundary drift or if
the final changed surface crosses a governed source-module boundary.

## Retry, Replan, And Stop

- Correct contract or fixture failures at most twice for the same candidate
  fingerprint.
- Do not weaken acyclicity, authority, privacy, exact-target, qualification,
  Gate separation, or provider-neutrality rules to make an example pass.
- A repeated identical failure, an unknown live consumer of the old provider
  path, an overlapping writer, or required runtime effect stops this phase and
  routes to a separate migration or owner decision.

## Rollback And Successor

Rollback restores the old provider-catalog path and removes only the additive
Workflow/external contracts, example Workflow, catalog additions, and related
documentation changes. No runtime or external effect needs reversal.

Later separately selected phases may reclassify Hooks, split the mixed
lifecycle document, replace `loop-phase-workflow-candidate`, relocate
phase-specific contracts, and reduce duplicated governance prose. Those are
not implicit completion conditions for this phase.
