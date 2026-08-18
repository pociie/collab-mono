# Work-Area Agent Governance Structure

## Purpose

`artifacts/agents/work-area/` owns the reusable project profiles and loadable
capability assets for the `back`, `front`, `plan`, `test`, `data`, `design`, and
`devops` work-area agents.

These files replace `.collab.artifact/agents/personal`. They are reviewed source
configuration, not generated personal state and not evidence that a worker ran.

## Artifact Layout

```text
artifacts/agents/work-area/
  work-area-agent-governance-structure.md
  agents/<agent-id>.yaml
  runtime/
    manifest.json
    agents/<agent-id>/
      agent.json
      instructions.md
      mcps/manifest.json
      scripts/init.mjs
      skills/manifest.json
```

## Responsibility And Authority

| Agent    | Responsibility                     | Default authority        | Output contract                 |
| -------- | ---------------------------------- | ------------------------ | ------------------------------- |
| `back`   | bounded backend implementation     | `bounded_owner`          | `backend-source-change-report`  |
| `front`  | bounded frontend implementation    | `bounded_owner`          | `frontend-source-change-report` |
| `plan`   | bounded plan slicing               | `bounded_owner`          | `slice-plan-report`             |
| `test`   | independent validation             | `independent_validation` | `runtime-validation-report`     |
| `data`   | data evidence and design advice    | `advisory`               | `data-evidence-report`          |
| `design` | design direction and parity advice | `advisory`               | `design-direction-report`       |
| `devops` | delivery and infrastructure advice | `advisory`               | `delivery-operations-report`    |

The project authority map supplies these maximum defaults. A consuming loop
must still bind an outcome, exact decision scopes, non-authority, claims,
validator, commit boundary, delegation budget, and human gates. Work-area names
do not grant filesystem, shell, MCP, commit, deployment, or integration access.

Each work-area profile also declares a report-only lifecycle owner, review and
retirement triggers, and provider-neutral model/cost bounds. These fields make
the reusable responsibility reviewable; they do not select the Workflow, own
the Loop, or materialize a runtime assignment.

`back` and `front` may write only after a bounded runtime assignment grants an
exact claim. `test` cannot accept its own implementation. Advisory roles cannot
write source or create external effects without a separately accepted binding.

## Capability Resolution

- Instructions, skills, MCP manifests, and initialization scripts are loaded
  from `runtime/` only after package validation.
- Skill refs resolve to current packages under `artifacts/`.
- Every MCP manifest is intentionally empty. Missing MCP bindings fail closed.
- Initialization scripts only report package readiness; they do not install,
  authenticate, mutate, or contact external systems.
- Personal settings may filter work areas and append narrower instructions or
  model preferences. Mutable projections belong under
  `.collab/memory/configuration/agents/users/`.
- Team-defined runtime projections belong under
  `.collab/memory/configuration/agents/team/`; they do not overwrite this
  source package.

## Does Not Own

- user ids, credentials, authentication state, provider sessions or timestamps;
- active assignments, source claims, handoffs, decisions or validation facts;
- loop topology, coordinator mode, AI execution mode or human approval;
- implicit MCP commands or provider-native tool access;
- production deployment, schema migration or public-contract approval.

## Migration

The former personal bundle's two useful skill mappings are preserved through
current local packages:

- `incremental-implementation` resolves to
  `artifacts/agents/agent-operation/skill/incremental-implementation/`;
- `frontend-design` and `design-review` resolve to the current design-source
  and visual-parity loop skills.

The old active profile is not promoted because it contains mutable user and
provider observations. Empty MCP manifests remain explicit default-deny
declarations. Boilerplate scripts remain inert source assets.

## Validation

```sh
python3 artifacts/loop-architecture/package/agent-capability-package/scripts/check_agent_capability_package.py \
  --package artifacts/agents/work-area --strict
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
```

Changes require review of the common
[capability package contract](../../loop-architecture/package/agent-capability-package/README.md),
[agent configuration governance](../../loop-architecture/core/agent-configuration-governance.md),
and [tool integration governance](../../loop-architecture/core/tool-integration-governance.md).
