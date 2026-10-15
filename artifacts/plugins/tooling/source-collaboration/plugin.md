---
name: source-collaboration
version: 0.2.0
description: Discover qualified Git and GitHub capabilities while preserving local and hosted identity, authority, effect, and settlement boundaries.
status: pilot
category: tooling
work-kinds:
  - repository-observation
  - linked-worktree-management
  - source-contribution
  - source-integration
  - hosted-source-collaboration
skills:
  - operate-source-collaboration-tools
tools:
  - observe-repository-state
  - manage-linked-worktree
  - record-source-contribution
  - integrate-source-contribution
  - operate-hosted-collaboration
required-capabilities:
  - skill:operate-source-collaboration-tools
  - tool:observe-repository-state
conditional-capabilities:
  - tool:manage-linked-worktree
  - tool:record-source-contribution
  - tool:integrate-source-contribution
  - tool:operate-hosted-collaboration
use-when:
  - Current Git repository, worktree, branch, index, commit, or remote state is required.
  - A GitHub issue, pull request, review, check, role, or branch flow must be observed or changed.
  - Cross-worktree contribution or integration needs explicit settlement evidence.
  - Same-worktree source operations need path, domain, resource, output, and Tool-effect conflict classification.
do-not-use-when:
  - Only Orca workspace or Codex session control is needed.
  - Only Docker image construction or publication is needed.
  - A provider name or Orca lineage is being treated as proof of Git base, remote, PR target, or ownership.
progressive-disclosure:
  - plugin_frontmatter
  - plugin_descriptor
  - selected_capability
  - provider_profile_section
  - runtime_context
---

# Source Collaboration

This front matter is the cheap discovery surface. Selection grants no command,
effect, integration, acceptance, or settlement authority.
