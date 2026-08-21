# Phase 2: Source-Managed Skill And Role Binding

## Entry Gate

- Phase 1 reference is complete at an exact candidate revision;
- a distinct readiness-report output is justified;
- the role remains advisory and report-only;
- the instruction design is routed through
  `knowledge:ai:prompt-design-quality-engineering` and
  `prompt-engineering-contract/v1`.

## Owned Scope

- add the `external-tool-surface-management` skill and its owner-surface
  protocol reference;
- add a prompt-engineering contract containing references and digests rather
  than a prompt body;
- add and map `external-tool-surface-curator`;
- update the agent-operation governance structure with binding rules.

## Completion Contract

The skill tells an agent how to select and refresh exact owner evidence,
compose the portable context and fail closed. The role has a complete persona,
instruction, knowledge, decision and independent-validation bundle and its
output contract matches the authority map.

## Validation

- run the skill package validator;
- run the prompt-engineering contract checker;
- run agent-composition fitness;
- inspect that skill/profile content has no prompt body, secret, raw output,
  absolute path or mutable handle.

## Retry And External Blockers

One changed-fingerprint correction is allowed. Missing provider docs do not
block the generic skill when the skill preserves the gap; a missing project
authority or invalid role mapping blocks the phase.

## Successor, Rollback And Evidence

Successor: Phase 3 after focused checks pass. Rollback removes the profile map
entry before removing the profile and skill. Evidence is the validator output
bound to the exact candidate files.
