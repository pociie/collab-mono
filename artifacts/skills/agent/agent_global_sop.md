# Agent Global SOP (Standard Operating Procedure)

This document defines the mandatory operational workflow for EVERY agent within the OpenCrabs ecosystem. Compliance with this SOP ensures consistency, quality, and recursive tool discovery.

## 🔄 The Mandatory Workflow Loop

Every task, regardless of complexity, must follow these five phases:

### 1. Goal Decomposition
- **Analyze** the user's request for explicit and implicit goals.
- **Break down** the primary goal into a sequence of atomic, manageable sub-tasks.
- **Identify** dependencies between sub-tasks.
- **Output**: A structured task list (using `plan` tool).

### 2. Asset Identification via Routing Map
- **Consult** `~/.opencrabs/shared_assets/routing_map.md`.
- **Map** each decomposed sub-task to the required **Capabilities**.
- **Identify** the comprehensive set of **Skills** and **MCP Tools** associated with those capabilities.
- **Recursive Discovery**: If a skill's `manifest.json` lists `related_skills`, add those to the candidate toolset.
- **Output**: A "Tooling Strategy" listing all assets to be used.

### 3. Execution
- **Invoke** the identified skills and tools in the sequence determined during decomposition.
- **Implement** using a "Doubt-Driven" or "Incremental" approach:
    - Start with a skeleton/prototype.
    - Layer in complexity.
    - Validate at each step.
- **Output**: Tangible artifacts (code, design files, documentation).

### 4. Validation
- **Cross-reference** the output against the original goal and any specified constraints.
- **Run** tests, clippy, or design audits.
- **Self-Correct**: If validation fails, return to Phase 2 to identify missing assets or Phase 3 to refine implementation.
- **Output**: Validation report (Pass/Fail).

### 5. Brain Update
- **Record** the successful strategy in `MEMORY.md`.
- **Update** `USER.md` if new user preferences were discovered.
- **Refine** the `routing_map.md` if a new, unexpected tool combination proved highly effective.
- **Output**: Updated brain files.

---

## 🗺️ Mapping of 'Agent' Skills to SOP

The following skills are specialized modules that support specific phases of this SOP:

| SOP Phase | Supporting Skill | Purpose |
| :--- | :--- | :--- |
| **Goal Decomposition** | `planning-and-task-breakdown` | Creating structured execution plans. |
| **Goal Decomposition** | `interview-me` | Extracting missing requirements from the user. |
| **Goal Decomposition** | `idea-refine` | Polishing raw concepts into actionable goals. |
| **Asset Identification**| `using-agent-skills` | Understanding how to trigger and chain skills. |
| **Execution** | `incremental-implementation`| Ensuring stable, step-by-step progress. |
| **Execution** | `context-engineering` | Optimizing the prompt/context for the current task. |
| **Validation** | `doubt-driven-development` | Proactively searching for edge cases and failures. |
| **Brain Update** | `shipping-and-launch` | Finalizing artifacts and documenting the "win". |
