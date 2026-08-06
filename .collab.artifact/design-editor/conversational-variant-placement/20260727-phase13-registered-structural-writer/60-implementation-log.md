# Phase 13 Registered Structural Writer Implementation

- added a full registered structural operation to component-recipe source
  candidates and work packets
- changed current mapped recipe candidates from blocked to approval-required
- exported mapped recipes as `propose-source-operation`
- recomputed mapping-operation hashes at mapper, candidate, export, and writer
  boundaries
- added `registered-source-operation-adapters.mjs`
- limited the writer to the runtime-correlation source-default target and
  marker-delimited block
- allowlisted scatter, bubble, heatmap, small-multiples, and table-hybrid with
  exact closed props
- added isolated apply/revert and negative injection/hash/marker tests
- added structural-aware source-operation merge helpers and tests
- connected registered operations to the authoritative apply/revert writer
- retained source approval and exact merge-approval packet integrity checks
- updated work-packet, merge-proposal, and merge-dry-run JSON Schemas plus their
  custom validators to accept the same closed CSS/registered-operation union
- aligned the Design Editor MCP work-packet type with per-packet
  `sourceApplyAllowed: false`
- updated Source Candidate UI to show separate source and merge approval
- extended placement smoke with an explicit approval-gated registered-source
  assertion
- updated the active implementation checkpoint and remaining work in the plan
