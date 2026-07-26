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
5. Select the smallest role set from the package `agents/` directory.
6. Load only the skills required by the selected roles.
7. Keep unresolved or experimental role assignments report-only.

## Reporting

Report:

- selected role profiles;
- role output contracts;
- source evidence inspected;
- skills loaded;
- roles rejected and why;
- unresolved risks or report-only findings.
