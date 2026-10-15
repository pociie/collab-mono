---
name: workspace-agent-operations
version: 0.2.0
description: Discover qualified Orca-managed workspace and Codex agent-session capabilities without confusing provider state with authority, Git settlement, or work acceptance.
status: pilot
category: tooling
work-kinds:
  - workspace-observation
  - managed-workspace-operation
  - agent-session-operation
  - agent-orchestration
skills:
  - operate-workspace-agent-tools
  - orca-orchestration-execution
tools:
  - observe-workspace-agent-runtime
  - control-managed-workspace
  - operate-agent-session
  - coordinate-agent-work
required-capabilities:
  - skill:operate-workspace-agent-tools
  - tool:observe-workspace-agent-runtime
conditional-capabilities:
  - skill:orca-orchestration-execution
  - tool:control-managed-workspace
  - tool:operate-agent-session
  - tool:coordinate-agent-work
use-when:
  - A task needs current Orca workspace, worktree, terminal, task, or orchestration state.
  - A task needs a Codex session or bounded agent execution capability.
  - Provider capabilities must be selected without collapsing workspace, repository, worktree, task, or session identities.
  - Worker placement must compose provider state with native scoped source claims and serialized shared effects.
do-not-use-when:
  - Plain Git inspection or hosted source collaboration is the only concern.
  - Provider state is being used as proof of approval, acceptance, phase completion, or Git settlement.
  - An internal repository checker already satisfies the requirement without an external surface.
progressive-disclosure:
  - plugin_frontmatter
  - plugin_descriptor
  - selected_capability
  - provider_profile_section
  - runtime_context
---

# Workspace Agent Operations

Selection makes this package a candidate only. Read the descriptor and the
smallest relevant provider-profile section next; Tool and effect admission
remain separate decisions owned by the execution-preparation loops.
