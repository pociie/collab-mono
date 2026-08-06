# Phase 27 Validation Report

## Checked paths

- `apps/web/react/`
- `apps/components/supporting-domain/tool-runtime/`
- `apps/components/generic-sub-domain/admin/`
- `apps/components/generic-sub-domain/chat-gateway/`
- `apps/tools/design-editor/`
- `apps/agent/collab-agent-mcp/`
- `docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md`

## Passed evidence

- React model/tool-policy tests: 4
- Tool Runtime tests: 23
- Admin targeted launch tests: 11
- Admin full tests: 26
- Chat Gateway full tests: 653
- Design Editor full tests: 227
- collab-agent-mcp full tests: 194
- Infra development-webhook tests: 9
- Design Editor typecheck and build
- collab-agent-mcp build
- root typecheck and architecture fitness
- focused placement/history smoke:
  `resources/artifacts/design-editor/runs/20260805-edit-history-focused-final/`
- full lineage/placement smoke:
  `resources/artifacts/design-editor/runs/20260805-full-lineage-history-final-2/`
- responsive shell smoke:
  `resources/artifacts/design-editor/runs/20260805-responsive-shell/`

The development text E2E also proved account-catalog selection, broker issue,
Design Editor provisioning, conversation SSE completion, and structured
direction prompting through one authenticated tool session without exposing the
credential in public responses.

## Limitations and residual risk

- No paid Images HTTP request was made in this phase.
- A real provider receipt and a non-placeholder gallery `<img>` remain unproven.
- Production durable credential-store and launcher adapters remain deferred;
  the current credential vault and launch lease are development process-local.
- True browsing-context isolation needs a dedicated origin; the current binding
  selector isolates launches but a copied launch URL represents the same launch.
- Durable multi-process cancellation and settlement-uncertain convergence remain
  a later operational slice.

Issue count for the local launch contract: 0.
Blocked operational evidence items: 1 metered generator/gallery smoke.
