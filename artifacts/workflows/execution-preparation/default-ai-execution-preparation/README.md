# Default AI Execution Preparation Workflow

This report-only Workflow composes four package-independent Agent Loops into a
default preparation graph:

```text
objective request -> context resolution
                        |-> working memory -|
                        |-> tool resolution-|-> prompt assistance
                        `--------------------|
selected mode --------------------------------> prompt assistance
```

Context fans out to working-memory and tool preparation. Prompt assistance is
the fan-in owner and cannot start until context, memory, tool, and selected-mode
inputs are classified. Each Loop retains its own requirements, roles, Gates,
local iteration, validation, and settlement. This Workflow owns only the graph,
port handoffs, join, terminal output, and convergence policy.

The canonical record is [workflow.json](workflow.json).
