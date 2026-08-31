---
name: observe-subject-topology-operation
description: Validate and project one content-bound Subject topology operation receipt without creating Subject actors, packets, runtime attestations, or acceptance authority.
---

# Observe Subject Topology Operation

Read `../../governance.md`, the requirement, policy, receipt checker, and
observation schema before operating.

## Procedure

1. Freeze the exact operation request, receipt, selected Workflow Pattern,
   Agent Architecture, optional Agent Swarm, coordination policy, Agent
   Profiles, Workflow execution record, and their content digests.
2. Run `../../scripts/check_subject_topology_operation.py` against the receipt.
   Do not repair missing evidence or replace content identity with a
   provider-supplied label.
3. Project only validation, activation, operation, event-family, exclusion,
   settlement, and limitation states allowed by the observation schema.
4. Preserve `not_operated`, `partial`, dissenting, unavailable, rejected, and
   unsettled states. A benchmark score or Controller claim cannot promote any
   of them to `operated`.
5. Have the independent validator compare the observation with the exact
   receipt and retain disagreement as a limitation.

Stop when any Subject packet was authored by a Controller, provider adapter,
or benchmark verifier; when an Agent Profile or runtime attestation is absent;
when content digests do not bind; or when validation and settlement are not
independently attributable. This Skill grants no Subject direction, execution,
acceptance, source-change, provider, or settlement effect.
