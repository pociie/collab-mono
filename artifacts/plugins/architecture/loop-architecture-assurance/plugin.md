---
name: loop-architecture-assurance
version: 0.2.0
description: Discover qualified Loop conformance, governance-baseline, operation-modeling, Component, Composition, and algorithm assurance capabilities without moving native ownership.
status: pilot
category: architecture
work-kinds:
  - loop-conformance-inspection
  - loop-governance-baseline
  - loop-operation-modeling
  - loop-architecture-validation
skills:
  - inspect-loop-conformance
  - manage-loop-governance
  - loop-operation-modeling-cli
tools:
  - inspect-loop-conformance
  - check-loop-governance-baseline
  - check-engineering-ubiquitous-language
  - check-loop-architecture-components
  - check-loop-architecture-compositions
  - evaluate-loop-architecture-algorithms
  - model-loop-operation
required-capabilities:
  - skill:inspect-loop-conformance
  - skill:manage-loop-governance
  - tool:inspect-loop-conformance
  - tool:check-loop-governance-baseline
conditional-capabilities:
  - skill:loop-operation-modeling-cli
  - tool:check-engineering-ubiquitous-language
  - tool:check-loop-architecture-components
  - tool:check-loop-architecture-compositions
  - tool:evaluate-loop-architecture-algorithms
  - tool:model-loop-operation
use-when:
  - An exact Loop revision needs read-only conformance diagnosis or an applicability-aware governance baseline.
  - An explicit .loopop document or pure phase candidate needs report-only modeling.
  - A Loop Architecture Component, Composition, or algorithm needs native deterministic validation.
do-not-use-when:
  - The requirement still needs semantic-owner routing or reusable-capability selection.
  - A clean assurance result is being treated as approval, repair, acceptance, promotion, or settlement.
  - One already selected native Checker is sufficient and package discovery adds no value.
progressive-disclosure:
  - plugin_frontmatter
  - plugin_descriptor
  - selected_capability
  - native_artifact
  - runtime_context
---

# Loop Architecture Assurance

This discovery surface selects only a candidate assurance package. Load one
matching Skill or reference-only Tool, then preserve validation, acceptance,
promotion, and settlement as separate decisions.
