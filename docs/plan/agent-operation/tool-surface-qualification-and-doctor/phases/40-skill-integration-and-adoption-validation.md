# Phase 40: Skill Integration And Adoption Validation

## Objective

Make qualification repeatable for agents without copying volatile provider
manuals into the common architecture or allowing a skill to become authority.

## Work

1. Add a thin generic `tool-surface-doctor` skill that routes to the private
   CLI and the durable qualification convention.
2. Update the Orca orchestration execution skill to require qualification
   evaluation before a worker-backed activation decision.
3. Correct the Orca pilot documentation so the failed Phase 3 record names
   stage evidence, coordinator stop provenance, unproven root cause, and the
   release/archive distinction.
4. Register the tool workspace and module boundary explicitly.
5. Run focused contract, package, skill, documentation, typecheck, and fitness
   validation.

## Acceptance Checks

- Skills contain routing and procedure, while reusable policy stays in the
  contract/tool.
- Provider commands are resolved from the installed owner guide at point of
  use; Codex MCP meaning is sourced from official documentation.
- No skill, report, or CLI output grants phase, authority, approval,
  acceptance, integration, promotion, or settlement effect.
- The previous smoke remains unsuccessful and is not rewritten as a provider
  defect.
- Repository structure checks recognize the private tool surface.

## Delivery Boundary

Local validation and a reviewable repository candidate complete this phase.
Runtime probing and adapter promotion remain future, separately admitted work.
External PR update follows branch/integration governance and does not follow
from this phase automatically.
