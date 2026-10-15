# Plugin Capability Resolution Round

This report-only Workflow runs only when a work requirement makes Plugin
packaging or discovery material:

```text
context projection -> Working Memory -----------\
                                                  +-> Plugin Capability Resolution
Plugin resolution request ----------------------/
```

Working Memory owns mutable runtime context. Plugin Capability Resolution owns
the exact-package, discovery, or direct-native decision and applies package-
local rubrics. The Workflow owns only input binding, the metadata-only join,
terminal output, and convergence.

If an already-selected native Skill or Tool is sufficient, the Loop returns
`native_capability_direct` without loading Plugin descriptors. If a package is
selected, the result can be normalized into Artifact Reuse Resolution evidence;
any Tool still goes through Tool Capability Resolution. This Workflow never
manages Plugin lifecycle, invokes a capability, grants effects, or writes a
catalog or generated state under `artifacts/plugins/**`.

The canonical composition is [workflow.json](workflow.json).
