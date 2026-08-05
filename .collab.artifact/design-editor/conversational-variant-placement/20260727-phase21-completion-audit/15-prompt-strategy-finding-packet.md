# Prompt Strategy Finding Packet

## role

`prompt-strategy-agent`

## scope

Structured direction planning, adaptive allocation, image prompting,
pixel-conditioned follow-up, critic and provider governance.

## execution_provenance

- execution_mode: `orca_orchestration_review_synthesis`
- executor: `term_00aa0f6c-b41c-4c77-ad72-19e7c8dcb84d`
- task_or_agent_ref: `task_5bfb785c606d / ctx_af3b16218cc5`
- started_at: `2026-07-27T13:29:20Z`
- completed_at: `2026-07-27T13:37:04Z`
- files_written:
  - `30-provider-and-operational-audit.md`
  - coordinator-synthesized `15-prompt-strategy-finding-packet.md`
- provenance_check: task and dispatch completed; matching `worker_done` received

## evidence_inspected

- structured direction-planning port and integration tests
- image generation, image edit, critic, orchestration, and governance adapters
- Phase 19–20 tests and reports

## accepted_findings

- Request-aware 4–12 allocation, strict provider validation, deterministic
  fallback, and selected-image pixel conditioning are locally closed.
- Restart recovery did not converge the transactional ledger.
- Actual candidate consumption and vision-critic cost remain outside exact
  combined accounting.
- Production image and visual-quality evidence remains separately authorized.

## rejected_findings

- Rejected fixed three-variant generation.
- Rejected treating mock HTTP/critic tests as real-provider quality evidence.

## unresolved_decisions

- Operator-provided critic cost unit and combined quota envelope.
- Credentialed smoke budget and provider account.

## validation_refs

- `design-direction-planning-port.test.ts`
- `openai-images-http-adapter.test.ts`
- `design-image-generation-orchestrator.test.ts`
- `file-image-generation-governance.test.ts`

## residual_risk

Consumption overstatement, ungoverned critic calls, and externally unproven
provider behavior.
