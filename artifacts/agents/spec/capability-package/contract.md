# Source-Managed Agent Capability Package Contract

## Purpose

This contract defines how reusable agent instructions, skills, MCP bindings,
and initialization scripts are stored as source-managed project artifacts.
It replaces generated personal-agent definitions under
`.collab.artifact/agents/personal`.

The package describes available capability. It does not select a live worker,
grant authority, store credentials, or record current execution state.

## Ownership Boundary

| Location                        | Owns                                                                                       | Must not own                                                     |
| ------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| `artifacts/loop-architecture/`  | package contract, responsibility and authority rules, validation                           | project roles or live selections                                 |
| `artifacts/agents/<context>/`   | reusable profiles, instructions, skill refs, MCP adapter refs, inert initialization assets | credentials, user ids, current provider state, assignment claims |
| user/team settings              | concrete selection and narrower preferences                                                | wider authority or unreviewed capability                         |
| `.collab/memory/configuration/` | mutable runtime projections of settings                                                    | reusable source configuration                                    |
| `.collab/memory/sessions/`      | assignments, claims, decisions, evidence and handoffs                                      | project profile definitions                                      |

## Standard Shape

```text
artifacts/agents/<context>/
  <context>-governance-structure.md
  agents/
    <agent-id>.yaml
  runtime/
    manifest.json
    agents/
      <agent-id>/
        agent.json
        instructions.md
        mcps/manifest.json
        scripts/init.mjs
        skills/manifest.json
```

`runtime/manifest.json` is a source projection for runtime consumers. Every
entry must point to a profile registered in the project authority map. The
profile supplies the maximum responsibility and authority envelope; the
runtime files supply loadable instructions and capability references.

## Capability Rules

- Skill entries must resolve to source-managed `artifacts/**/SKILL.md` files.
- MCP entries identify a reviewed tool-adapter manifest and requested
  capability ids. They must not contain commands, credentials, tokens, or
  provider sessions.
- An empty MCP manifest means default deny, not implicit provider-native tools.
- Initialization scripts are inert package assets until composition binds an
  execution capability. They must not contain credentials or hidden provider
  setup and must remain inside their package.
- User and team settings may select or remove skills, MCPs, models, and tool
  access only after the profile authority envelope is frozen. They may never
  widen it.

Use [Tool Capability Resolution Governance](../../../agent-loop/execution-preparation/tool-capability-resolution/governance.md)
and the [Tool Adapter Contract](../../../agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md) before
adding an MCP or another external effect.

## Runtime Resolution

1. Validate the source package and project authority-map entry.
2. Load the requested project profile and its source-managed assets.
3. Load the exact user or team projection from
   `.collab/memory/configuration/agents/`.
4. Filter and narrow the package with that projection.
5. Bind the result through a loop `agentComposition` contract.
6. Materialize live authority only as a revision-bound assignment and claim in
   `.collab/memory/sessions/`.

Missing profiles, invalid paths, unknown MCP adapter refs, or a requested
authority widening fail closed. A runtime projection may be absent; in that
case the source package remains discoverable but does not prove a provider or
worker is selected.

## Migration And Compatibility

The legacy `.collab.artifact/agents/personal` tree is not a compatibility
source. Migrate reusable assets into `artifacts/agents/`, and regenerate only
mutable selection projections under `.collab/memory/configuration/`.

Other legacy `.collab.artifact` producers are outside this package contract.
They must not be used as a reason to restore personal agent definitions there.

## Validation

```sh
python3 artifacts/agents/spec/capability-package/scripts/check_agent_capability_package.py \
  --package artifacts/agents/work-area --strict
python3 artifacts/agents/spec/capability-package/scripts/test_check_agent_capability_package.py
```

The checker validates references, authority-map membership, default-deny MCP
shape, mutable-field exclusion, package containment, and retirement of the
legacy personal-agent tree. It does not activate an agent, execute a script, or
grant a tool capability.
