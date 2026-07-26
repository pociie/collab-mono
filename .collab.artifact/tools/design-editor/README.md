# Design Editor Runtime Artifacts

This directory stores local runtime evidence for the design-editor tool.

Reusable loop guidance lives in:

```text
resources/artifacts/agent-loop/design/design-editor/
```

## Contents

| Path                         | Role                                                                                                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `run-index.json`             | Machine-readable index of available design editor runs, active run, gate status, evidence links, missing artifacts, stale manifest inputs, and compatible run comparison policy |
| `run-comparison-report.json` | Machine-readable run comparison result or blocker                                                                                                                               |
| `run-comparison-report.md`   | Human-readable run comparison or blocker summary                                                                                                                                |
| `runs/`                      | Concrete design-editor run outputs, validation reports, smoke results, source apply reports, and screenshots                                                                    |
| `component-analysis/`        | Component-level evidence used by design-editor runs                                                                                                                             |

## Runtime Evidence Rule

Files in this directory are discovered source evidence for the design-editor
loop. They are not reusable loop governance.

Workers should read this directory when the active request needs run evidence,
preview validation, source apply status, editable model readiness, or component
analysis output.

## Loop Governance

Use the design-editor loop package when interpreting or operating this evidence:

```text
resources/artifacts/agent-loop/design/design-editor/design-editor-governance-structure.md
```

That package decides how evidence is selected, classified, validated, and handed
off to frontend design source or visual parity remediation loops.
