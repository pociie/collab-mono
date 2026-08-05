# Plan Review Fan-In Decision Report

## scope

Synthesize the independently materialized loop-governance and
product-architecture reviews for the Design Editor conversational variant
placement execution roadmap. This report governs the planning document only; it
does not authorize feature implementation or source promotion.

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: root coordinator
- task_or_agent_ref: coordinator fan-in of
  `task_cc4263e1c813` / `ctx_2e212d55d865` and
  `task_b2542fbd193f` / `ctx_75cbe3b8137e`
- completed_at: `2026-07-27`
- files_written:
  - `.collab.artifact/plan-review/design-editor-conversational-variant-placement/50-fan-in-decision-report.md`
  - `.collab.artifact/plan-review/design-editor-conversational-variant-placement/80-validation-report.md`
  - `docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md`
  - `docs/plan/design/README.md`
- provenance_check:
  `orca orchestration dispatch-show --task <task-id> --json` reported both
  dispatches as `completed` with zero failures

## execution_matrix

| Role                          | Expected artifact                           | Execution mode       | Task or agent ref                        | Status                 | Synthesis decision                                                                                                                    |
| ----------------------------- | ------------------------------------------- | -------------------- | ---------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| loop-governance reviewer      | `10-loop-governance-finding-packet.md`      | `orca_orchestration` | `task_cc4263e1c813` / `ctx_2e212d55d865` | `completed`            | Adopt Roadmap role, report-only provenance, wave and fan-in contracts, serial source-promotion gate                                   |
| product-architecture reviewer | `20-product-architecture-finding-packet.md` | `orca_orchestration` | `task_b2542fbd193f` / `ctx_75cbe3b8137e` | `completed`            | Adopt provider safety gate, additive durable contracts, transactional modal, proposal-only structural placement, stale-approval rules |
| coordinator                   | plan synthesis and validation               | `orca_orchestration` | root coordinator                         | `coordinator_executed` | Apply accepted decisions to the roadmap and run documentation checks                                                                  |

## accepted_findings

1. Keep one `Roadmap` document and link the existing feature plans instead of
   creating separate chat, modal, placement, and approval plans.
2. Make provider target/control/value allowlisting a mandatory first gate.
3. Add versioned conversation/variant-set state with revisions, idempotency,
   causal references, and a legacy v1 projection.
4. Treat modal comparison as one frozen-baseline preview transaction with group
   rollback and deterministic close behavior.
5. Represent drag results as typed placement intent. Label current transform
   movement as `visual-offset-preview`.
6. Keep structural recipes proposal-only until capability negotiation,
   deterministic compilation, transactional reset, and host evidence exist.
7. Keep variant selection, accepted preview, merge approval, and confirmed
   source apply as distinct states.
8. Serialize public protocol, shared artifact, integration, approval, and source
   write scopes while parallelizing only disjoint leaf work and independent
   validation.

## rejected_findings

1. Do not split the roadmap into additional feature plans.
2. Do not import chat-gateway or web-chat private source into Design Editor.
3. Do not trust model-authored selectors, properties, values, recipes, or source
   bindings as executable operations.
4. Do not use multiple live iframes for the first modal implementation.
5. Do not describe transform drag as source-safe flex/grid/table placement.
6. Do not add generic structural DOM mutation or source apply to the first
   implementation slice.

## deferred_findings

- multi-iframe comparison;
- generic structural DOM transactions;
- component creation and repeated-group reorder;
- reusable conversation-domain extraction;
- repository-wide hardening of report-only agent packet checks.

## unresolved_decisions

The implementation run must freeze these in Wave 0:

- concrete `DesignConversationPort` transport composition after authentication,
  session, streaming, reconnect, and URL-source-of-truth evidence;
- authoritative validators for each provider-editable control value;
- whether structural preview needs a new v2 protocol or an explicitly
  negotiated compatible extension;
- exact source-approval authority and stale-approval artifact owner.

Any unresolved item that changes a public contract or source-approval boundary
is a decision gate, not an implementation-agent assumption.

## validation_refs

- both role packets exist and include the required provenance and finding
  sections;
- both dispatch records report `completed` and `failure_count: 0`;
- the source roadmap contains adopted safety gates, execution waves, output
  artifacts, stop conditions, and validation mapping;
- documentation formatting and loop-link checks are recorded separately after
  this fan-in.

## residual_risk

- Current implementation evidence suggests provider-authored selectors and CSS
  controls are more trusted than the target capability contract should allow.
- Existing artifact writes may lose updates under concurrent turns.
- Current preview reset is not yet a general transaction across partial
  failures, rerenders, or structural operations.
- “Graph recipe” remains a product model to freeze before implementation.
