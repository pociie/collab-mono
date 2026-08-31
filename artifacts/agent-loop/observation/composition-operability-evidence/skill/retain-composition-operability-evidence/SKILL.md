---
name: retain-composition-operability-evidence
description: Build or validate metadata-only evidence that an exact reusable Workflow, Agent Architecture, Agent Swarm, and Loop Architecture Composition operated and settled. Use when operation must remain attributable across sessions or worktrees without storing prompts or private reasoning.
---

# Retain Composition Operability Evidence

Read `../../governance.md`, the requirement, policy, schema, and selected
Workflow before operating.

## Procedure

1. Freeze the workspace, objective, source namespace, session, run, worktree,
   Workflow, Composition, Artifact-selection, and evaluator revisions and
   digests.
2. Bind the existing `working-memory-binding/v1`; do not read or copy memory
   content and do not create a second active memory root.
3. Partition memory, Workflow/topology, and evaluator/settlement observations
   into independent read-only contributions. Record one opaque Task and
   Dispatch ref plus role, profile, digest, packet state, and settlement state
   for every selected lane.
4. Preserve the exact Workflow-pattern, coordination-policy, Agent
   Architecture, and Agent Swarm tuple. Require evidence for Pattern
   qualification, Swarm extraction, topology selection, coordination plan,
   coordination closure, and Workflow frontier.
5. Fan in without averaging or dropping rejected, deferred, dissenting,
   missing, or unresolved packets. Keep the validator independent from all
   candidate authors.
6. Run `../../scripts/check_composition_operability_evidence.py`. Root reward is
   one only when every mandatory dimension passes and all resources settle.
7. Keep the mutable candidate and checkpoints under the source namespace in
   `.collab/memory/**`. Publish only the checker-approved metadata projection
   under `.collab/artifacts/**`.

Stop on scope or digest drift, missing attribution, an unclosed topology,
unsettled resources, a privacy violation, or any attempt to infer acceptance
from memory, worker, provider, Git, or file state. This Skill grants no
execution, authority, acceptance, integration, publication, promotion, or
settlement effect.
