# Phase 16 Cumulative Follow-Up Causality Implementation

- added the `DesignConceptFollowUpContext` contract to tool, transport, and MCP
  schemas
- added selected image artifact/hash/prompt provenance and child-set follow-up
  storage
- added exact server-side parent, lineage, direction, exclusion, and selected
  concept validation
- froze queue brief and generation plan under a canonical request fingerprint
- separated enqueue, generate, and recipe idempotency keys under one action ID
- compiled follow-up and reference artifact metadata into the versioned image
  prompt input-as-data section
- stated explicitly in the prompt that reference metadata is semantic lineage,
  not evidence that the text-only provider inspected pixels
- added same-direction bounded derivation and prior-direction exclusion to the
  adaptive planner
- expanded graph strategies with uncertainty, relationship topology, temporal
  evolution, and narrative sequence
- added lineage projection and follow-up-context builders with unit tests
- changed generation and refresh UI paths to accumulate the full concept-set
  lineage
- added visible error boundaries when legacy gallery data cannot be pinned
- extended the placement browser smoke with 10 parent and 4 child provider
  image records, exact causal assertions, 16-result pagination, and refresh
  restoration
