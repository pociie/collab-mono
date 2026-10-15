---
name: harbor-artifact-improvement
version: 0.11.0
description: Discover and route repository-owned Harbor simulation, engineering evaluation, and bounded improvement capabilities while preserving native ownership and report-only authority.
status: pilot
category: engineering
work-kinds:
  - artifact-evaluation
  - harbor-workset-simulation
  - engineering-improvement
skills:
  - operate-engineering-workset-simulation
  - assess-simulation-evidence
  - evaluate-workset-terminal-reward
  - evaluate-artifact-improvement-reward
  - propose-evaluation-guided-improvement
tools:
  - materialize-harbor-artifact-workset
  - check-simulation-evidence
  - check-engineering-evaluation
  - check-engineering-rubric-operation
  - check-artifact-architecture-domain-research
  - check-engineering-optimization
required-capabilities:
  - skill:operate-engineering-workset-simulation
  - skill:assess-simulation-evidence
  - tool:materialize-harbor-artifact-workset
  - tool:check-simulation-evidence
conditional-capabilities:
  - skill:evaluate-workset-terminal-reward
  - skill:evaluate-artifact-improvement-reward
  - skill:propose-evaluation-guided-improvement
  - tool:check-engineering-evaluation
  - tool:check-engineering-rubric-operation
  - tool:check-artifact-architecture-domain-research
  - tool:check-engineering-optimization
use-when:
  - A task needs one or more listed artifact evaluation or improvement capabilities and can preserve their native contracts.
  - A Harbor simulation result needs repository-native evidence or rubric validation in the same bounded evaluation flow.
  - Settled evidence must be reduced into a report-only improvement or reuse decision.
do-not-use-when:
  - The request needs authority, approval, acceptance, promotion, provider credentials, or an undeclared external effect.
  - A task-specific helper has no credible reusable capability boundary.
  - The requested Tool is assumed callable only because it is listed by this Plugin.
progressive-disclosure:
  - plugin_frontmatter
  - plugin_descriptor
  - selected_capability
  - native_artifact
  - runtime_context
---

# Harbor Artifact Improvement

This file is the package's discovery surface. A matching cue makes the Plugin
a candidate, not an admitted dependency or executable Tool binding.

After discovery, read `artifact-plugin.json` and choose the smallest Skill or
Tool that covers the current responsibility. Read the selected capability's
native contract only when it is needed. Do not preload every referenced
Artifact.

The package-local rubric and operation policy cover selection quality,
observation, improvement, update, rollback, and retirement. Runtime state is
owned by the active work loop and must never be written into this package.
