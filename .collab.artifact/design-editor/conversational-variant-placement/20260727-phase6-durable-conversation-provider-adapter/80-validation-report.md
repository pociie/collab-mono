# Phase 6 Validation Report

## status

`pass-for-durable-conversation-provider-adapter-slice`

## package_checks

| Package                          | Typecheck/Build | Tests          |
| -------------------------------- | --------------- | -------------- |
| collab-agent-mcp                 | pass            | 17 files / 96  |
| Design Editor                    | pass            | 34 files / 141 |
| agent-runtime-observer           | pass            | 19 files / 69  |
| supporting-domain/design-preview | pass            | 13 files / 41  |

## behavioral_evidence

- provider dispatch occurs only after durable conversation begin: tested
- queued replay performs zero provider sends: tested
- terminal replay and exactly-once finalize: tested
- stale revision, idempotency conflict, late terminal transition: tested
- completed conversation turn causality pin: tested
- missing/detached recipe approval pin: rejected
- work packet, proposal operation, and approval hash tampering: rejected
- image adapter default-off and incomplete configuration: unavailable
- 429 retry followed by validated PNG staging: tested
- non-transient 400 response: no retry and no fabricated receipt
- contained materialization, dimension/hash extraction, staging cleanup: tested
- path escape receipt: rejected
- no paid provider request: confirmed

## browser_smokes

- conversation/gallery desktop and mobile: pass on isolated port 5280
- durable conversation hydration and style/recipe placement: pass against
  observer port 5276

Reports:

- `resources/artifacts/design-editor/runs/20260727-phase6-durable-conversation-provider-adapter/tools-design-editor-conversation-gallery-smoke.json`
- `resources/artifacts/design-editor/runs/20260727-phase6-durable-conversation-provider-adapter/tools-design-editor-variant-placement-smoke.json`

## repository_checks

- `npm run typecheck`: pass
- `npm run fitness`: pass
- `git diff --check`: pass

## residual_risk

1. Runtime image dispatch is intentionally not composed until an operation
   reservation prevents duplicate paid calls.
2. Recipe source candidates remain blocked until an app-owned mapper produces
   exact source operations and a mapping hash.
3. A queued conversation interrupted by process loss needs an explicit recovery
   command; automatic redispatch remains prohibited.
