# Agent Composition Hook

## Purpose

Use this hook when a loop run needs to select agent roles, supporting skills, or
workflow architecture before executing a slice.

## Hook Timing

Run after context selection and before slice execution:

```text
context selection
  -> pre-route workflow resolution
  -> agent composition
  -> slice execution
  -> validation
```

## Procedure

1. Identify the active loop package and work boundary.
2. Read the package governance document.
3. Load [Agent Composition Governance](../core/agent-composition-governance.md).
4. Use [Pre-Route Workflow Resolution](../core/pre-route-workflow-resolution.md)
   to determine whether distinct roles are warranted.
5. Select the smallest role set from framework defaults, registered
   `artifacts/agents/` project profiles and the loop package's local `agents/`.
6. Resolve the loop's `agentComposition` under
   [Agent Configuration Governance](../core/agent-configuration-governance.md).
7. Apply user runtime agent preferences only after the authority envelope is
   frozen and reject any widening.
8. Load only the skills required by the selected bindings.
9. Materialize selected bindings as `.collab/memory` assignments before
   dispatch; keep unresolved or experimental assignments report-only.

## Reporting

Report:

- selected role profiles;
- composition and binding refs, source layers and narrowed runtime fields;
- responsibility, coordinator mode, authority, delegation, validators,
  integration owner and human gates;
- role output contracts;
- source evidence inspected;
- skills loaded;
- roles rejected and why;
- unresolved risks or report-only findings.
