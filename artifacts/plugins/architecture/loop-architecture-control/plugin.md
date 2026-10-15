---
name: loop-architecture-control
version: 0.3.0
description: Discover and route repository-owned Loop Architecture requirement, reusable-Artifact, work-pattern rubric, and Tool-resolution capabilities without absorbing independently packaged assurance.
status: pilot
category: architecture
work-kinds:
  - loop-architecture-routing
  - reusable-capability-assessment
  - work-pattern-assessment
  - tool-capability-resolution
skills:
  - route-loop-architecture-requirement
  - resolve-reusable-coverage
  - apply-domain-work-pattern-rubric
  - resolve-tool-capability
tools:
  - check-reusable-artifact-selection
required-capabilities:
  - skill:route-loop-architecture-requirement
  - skill:resolve-reusable-coverage
  - tool:check-reusable-artifact-selection
conditional-capabilities:
  - skill:apply-domain-work-pattern-rubric
  - skill:resolve-tool-capability
use-when:
  - A request must be routed to an exact Loop Architecture semantic owner before component or composition work.
  - Reusable Artifact or Plugin coverage must be assessed before creating a dynamic or new source artifact.
  - A domain/work-pattern rubric or least-sufficient Tool capability must be resolved before execution.
do-not-use-when:
  - The request is specifically a Harbor Workset simulation or Harbor evidence-improvement operation.
  - The request needs Loop conformance, governance-baseline, operation-modeling, Component, Composition, or algorithm assurance.
  - The request expects Plugin selection to grant Tool invocation, runtime effects, authority, acceptance, or settlement.
  - The task needs one native Skill directly and no packaging or discovery decision is material.
progressive-disclosure:
  - plugin_frontmatter
  - plugin_descriptor
  - selected_capability
  - native_artifact
  - runtime_context
---

# Loop Architecture Control

This front matter is the discovery surface. A cue match makes the package a
candidate only. Read `artifact-plugin.json` next, select the smallest relevant
capability, and load its native contract at the last responsible moment.

Required members define package cohesion. Conditional members remain available
for task-relative discovery and must not become ambient dependencies.
