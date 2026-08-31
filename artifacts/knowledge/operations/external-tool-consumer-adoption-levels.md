# External Tool Consumer Adoption Levels

## Knowledge Identity

- Knowledge ID: `knowledge:operation:external-tool-consumer-adoption-levels`
- Knowledge type: `decision-context`
- Status: `current`
- Scope: `progressive adoption of external CLI, MCP, API, runtime, and provider integrations from checked manual use through stronger project- or product-owned guarantees`
- Owners: `tool integration, runtime reliability, knowledge context, and external-effect governance owners`
- Tags: `external-tool, adoption, automation, context-composer, private-envelope, hard-gate, receipt, outbox, atomicity`
- Last reviewed: `2026-08-13`
- Review cadence: `90 days or on tool-context, runtime, storage, effect, or provider-contract change`
- Content revision: `external-tool-consumer-adoption-levels/v1`

## Summary

External-tool integration should progress only as observed failure cost and
repetition justify stronger machinery. A checked portable context is useful
before automation; automatic composition is safer in shadow mode before it
blocks work; runtime-private target storage precedes hard enforcement; effect
receipts and reconciliation precede durable retry; true atomic worker start or
durable acknowledgement requires a project-owned transaction boundary or an
external product guarantee. Not every task needs every level.

## Scope And Applicability

Use these levels when deciding whether to retain manual checked use, automate
knowledge/context composition, add private runtime state, enforce pre-effect
admission, reconcile external effects, add an outbox, build an atomic wrapper,
or request/change external product functionality. The levels are a decision
aid, not a mandatory maturity ladder and not effect authority.

## Knowledge Claims

| Claim ID                                          | Kind             | Statement                                                                                                                                                                                         | Confidence | Source refs                                                                 |
| ------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------- |
| `claim:tool-adoption:risk-proportional`           | decision-context | Select the smallest adoption level that contains the observed failure mode; low-frequency read-only work does not justify a production transaction system.                                        | high       | `source:local:tool-governance`, `source:local:acquisition-procedure`        |
| `claim:tool-adoption:shadow-before-enforcement`   | procedure        | Automatic composition and admission should first run in shadow/report-only mode with mismatch telemetry, explicit fallback, rollback, and owner review before becoming a hard gate.               | high       | `source:local:tool-governance`, `source:local:observability-governance`     |
| `claim:tool-adoption:private-before-runtime-bind` | procedure        | Credentials, exact local paths, mutable handles, provider revisions, idempotency material, and raw receipts require a retention-scoped private envelope before automated runtime binding.         | high       | `source:local:acquisition-procedure`, `source:local:evidence-policy`        |
| `claim:tool-adoption:receipt-before-retry`        | procedure        | External mutation automation needs target-bound pre/post rereads, normalized outcome receipts, unknown-outcome reconciliation, and duplicate strategy before automatic retry.                     | high       | `source:local:tool-governance`, `source:local:reconciliation`               |
| `claim:tool-adoption:outbox-conditional`          | decision-context | A durable outbox is warranted only when loss across process restart is unacceptable and the provider effect can be applied idempotently or reconciled; it is not a generic requirement for reads. | high       | `source:local:reconciliation`, `source:local:runtime-lifecycle-plan`        |
| `claim:tool-adoption:atomicity-owner`             | fact             | A verify-act-reread sequence reduces risk but is not atomic; atomic compare-and-start or durable acknowledgement needs a project-owned transaction/lease boundary or an external owner guarantee. | high       | `source:local:acquisition-procedure`, `source:local:runtime-lifecycle-plan` |
| `claim:tool-adoption:product-last`                | decision-context | Product source selection is appropriate only when the required outcome changes product behavior or no public/project-owned boundary can supply the required guarantee safely.                     | high       | `source:local:acquisition-procedure`, `source:local:tool-governance`        |

## Sources And Provenance

| Source ID                               | Authority      | Locator                                                                                                                                                        | Revision or observation                     | Supports                                                                                                                                                                 | Limitations                                                             |
| --------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `source:local:tool-governance`          | owner-document | [Tool Capability Resolution Governance](../../agent-loop/execution-preparation/tool-capability-resolution/governance.md)                                       | current branch revision                     | `claim:tool-adoption:risk-proportional`, `claim:tool-adoption:shadow-before-enforcement`, `claim:tool-adoption:receipt-before-retry`, `claim:tool-adoption:product-last` | Provider-neutral policy, not a deployed runtime.                        |
| `source:local:acquisition-procedure`    | owner-document | [External tool context acquisition](external-tool-context-acquisition-and-gap-resolution.md)                                                                   | `external-tool-context-acquisition/v1`      | `claim:tool-adoption:risk-proportional`, `claim:tool-adoption:private-before-runtime-bind`, `claim:tool-adoption:atomicity-owner`, `claim:tool-adoption:product-last`    | Consumer procedure; stronger guarantees remain separately owned.        |
| `source:local:observability-governance` | owner-document | [Operational Observability Governance](../../agent-loop/observation/execution-supervision/operational-observability/operational-observability-governance.md)                                                   | current branch revision                     | `claim:tool-adoption:shadow-before-enforcement`                                                                                                                          | Metrics inform but do not decide promotion.                             |
| `source:local:evidence-policy`          | owner-document | [Phase runtime evidence policy](../../agent-loop/work/issue-worktree-orchestration/harness-phase/references/phase-runtime-evidence-policy.md)                            | current branch revision                     | `claim:tool-adoption:private-before-runtime-bind`                                                                                                                        | Storage implementations and retention periods remain project decisions. |
| `source:local:reconciliation`           | owner-document | [Post-completion reconciliation](post-completion-reconciliation.md)                                                                                            | current branch revision                     | `claim:tool-adoption:receipt-before-retry`, `claim:tool-adoption:outbox-conditional`                                                                                     | Does not implement a provider outbox.                                   |
| `source:local:runtime-lifecycle-plan`   | owner-document | [Runtime context and lifecycle Phase 3 plans](../../../docs/plan/agent-operation/runtime-context-lifecycle-convergence/phases/34-durable-completion-outbox.md) | inactive product track, reviewed 2026-08-13 | `claim:tool-adoption:outbox-conditional`, `claim:tool-adoption:atomicity-owner`                                                                                          | Historical/inactive for current consumer scope.                         |

## Adoption Levels

| Level | Name                                        | Adds                                                                                    | Select when                                                                                    | Do not claim                                             |
| ----- | ------------------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| L0    | documented manual use                       | owner docs, installed observation, human procedure                                      | infrequent low-risk read with reversible failure                                               | consistent context reuse or deterministic admission      |
| L1    | checked portable context                    | stable profiles, project composition, `external-tool-context/v1`, semantic checker      | repeated tasks need reconstructable selection, gaps, freshness, privacy and readiness          | live truth, authorization or runtime enforcement         |
| L2    | shadow discovery and composition            | automatic inventory/profile selection, context composition, mismatch telemetry          | manual composition repeats or capability/toolset drift causes avoidable failures               | blocking safety gate                                     |
| L3    | runtime-private execution envelope          | exact targets, auth/permission state, mutable handles, provider revision, retention     | automatic JIT binding or cross-process resumption needs private facts                          | portable publication or replayable approval              |
| L4    | pre-effect admission hard gate              | compare current context/envelope/authority/target immediately before effect             | unsafe starts or mutations must be prevented consistently and L2/L3 evidence is stable         | provider atomicity or effect completion                  |
| L5    | effect receipts and reconciliation          | normalized pre/post receipts, unknown outcome, duplicate detection, axis reconciliation | external writes/timeouts/retries occur and one-axis success must not imply total completion    | durable delivery across restart                          |
| L6    | durable intent, outbox and idempotent apply | persisted intent, retry after restart, acknowledgement, idempotent/duplicate-safe apply | losing a required completion/effect across process failure is unacceptable                     | atomic target selection/start unless separately provided |
| L7    | atomic project or product guarantee         | transaction/lease/CAS wrapper or product-owned API and receipt                          | correctness requires no race between verification and effect, or durable owner acknowledgement | that a CLI sequence alone supplies the guarantee         |

Levels can branch. Capability discovery may be adopted without a hard gate;
effect reconciliation may cover GitHub mutations while Orca remains read-only;
L7 may be implemented by a project wrapper without modifying the product, or
by the product owner when only the product can close the race.

## Selection Questions

1. What observed failure or repeated cost justifies the next level?
2. Is the operation read-only, local mutation, external mutation, or durable
   cross-process delivery?
3. Which owner system can prove target identity, capability, authority,
   outcome, acknowledgement and recovery?
4. Can a public surface plus project wrapper contain the risk, or is product
   behavior itself the outcome?
5. What private data must be retained, for how long, and under whose deletion
   and access policy?
6. What shadow mismatch, unsafe-start, duplicate, unknown-outcome, latency and
   rollback metrics determine promotion?
7. Can enforcement be disabled without losing pending intent or hiding an
   unknown effect?

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `external-tool adoption publication owner`
- Method: `tool-governance, privacy, observability, reconciliation, inactive outbox and atomicity contract synthesis`
- Residual uncertainty: `actual failure frequency, retention needs, provider idempotency, runtime ownership, product API availability, and promotion thresholds remain project-specific`

## Relationships

- `knowledge:operation:external-tool-context-acquisition`
- `knowledge:operation:post-completion-reconciliation`
- `knowledge:tool:orca-cli`
- `knowledge:tool:git`
- `knowledge:tool:github`
- [Tool Adapter Contract](../../agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md)

## Retrieval Cues

`external tool maturity`, `context composer`, `automatic capability discovery`,
`private execution envelope`, `pre-effect hard gate`, `provider reread`,
`effect receipt`, `outbox`, `idempotent apply`, `compare-and-start`, `atomic
wrapper`, `product source decision`, `promotion rollback`.

## Unknowns And Conflicts

The levels do not prescribe one storage engine, runtime module, provider API,
retention period, idempotency key, telemetry threshold or product repository.
Some providers may offer stronger native guarantees than others. A project may
remain at different levels per effect class. Higher automation can increase
blast radius when capability observation or authority binding is wrong.

## Invalidation And Refresh

Refresh when the portable context contract, evidence policy, provider surface,
runtime ownership, outbox/reconciliation contract, security classification,
or a production incident changes the selection tradeoff. Reassess after two
equivalent manual gaps or any unsafe/duplicate/unknown external effect.

## Non-Authority Boundary

This page does not select an adoption level, approve storage, activate a hard
gate, authorize external mutation, accept a product change, or permit access to
credentials/runtime-private state.

## Change History

- 2026-08-13: Established risk-proportional external-tool consumer adoption
  levels from checked portable context through project/product guarantees.
