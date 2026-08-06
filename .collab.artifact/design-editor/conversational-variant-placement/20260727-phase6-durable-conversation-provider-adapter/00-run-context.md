# Phase 6 Durable Conversation And Provider Adapter Context

## objective

Close the largest remaining provider-independent safety gaps:

- reserve and finalize chat turns durably around provider dispatch
- pin the conversation turn that caused a concept set
- prevent recipe/source proposal and approval drift
- implement a production-capable, default-disabled image HTTP adapter and safe
  binary materialization boundary

## read_only_parallel_audits

- `editor_placement_model`: durable conversation and chat-gateway replay audit
- `placement_protocol`: component recipe pin, candidate plan, merge approval,
  and writer audit
- `observer_drop_zones`: production image-provider and artifact materialization
  audit

## coordinator_write_scope

- collab-agent-mcp Design Editor contracts, stores, adapters, tools, and tests
- Design Editor bridge, browser projection, gallery smoke, and source transport
  types
- agent-runtime-observer merge writer integrity verifier
- selected plan and generated validation evidence

## safety

- no paid image API request was executed
- image provider remains unavailable unless explicitly configured
- base64 provider data is never returned in an artifact receipt or UI DTO
- recipe candidates remain blocked until an app-owned exact source mapping exists
- no application source or source-apply work packet was mutated
