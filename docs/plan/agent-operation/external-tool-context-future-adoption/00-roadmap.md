# External Tool Context Conditional Adoption Roadmap

## Purpose

Describe the separately selectable work that could extend the accepted
`external-tool-context/v1` consumer baseline. This is a decision catalog, not
an active multi-phase execution plan. None of the options is selected merely
because this document exists or because a previous option completed.

## Baseline And Current Decision

- Baseline: L1 checked portable context, semantic validation, project routing,
  and one sanitized read-only pilot.
- Current decision: remain at L1 after independent candidate acceptance and
  collect usage feedback.
- Promotion rule: select the smallest option that contains a concrete repeated
  cost or failure mode.
- Mutable state: belongs in a digest-bound transition/decision record outside
  `docs/plan/**` after an owner explicitly selects one option.
- Authority: every option starts with `authorityEffect=none`; effect authority
  is acquired only from its existing owner gate.

## Conditional Options

| Option | Plan                                                                                                 | Adds                                                                | Earliest selection trigger                              | Current readiness                         |
| ------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------- |
| O1     | [Capability discovery and shadow composer](options/10-capability-discovery-and-shadow-composer.md)   | automatic inventory, composition, mismatch telemetry                | repeated manual composition or capability drift         | ready for decision after L1 review        |
| O2     | [Runtime-private execution envelope](options/20-runtime-private-envelope-store.md)                   | retained exact targets, auth state, provider revision, raw receipts | automatic JIT binding or cross-process resumption       | owner decisions required                  |
| O3     | [Pre-effect admission hard gate](options/30-pre-effect-admission-hard-gate.md)                       | runtime compare and allow/block decision                            | a defined unsafe action must be prevented consistently  | O1/O2 evidence and runtime owner required |
| O4     | [Effect receipts and reconciliation](options/40-external-effect-receipts-and-reconciliation.md)      | normalized pre/post evidence, unknown/duplicate handling            | one selected mutation family has uncertain outcomes     | effect-specific design required           |
| O5     | [Durable completion outbox](options/50-durable-completion-outbox.md)                                 | restart-safe intent, idempotent apply and acknowledgement           | loss across process restart is unacceptable             | O4 and durable store owner required       |
| O6     | [Project-owned atomic worker-start wrapper](options/60-project-owned-atomic-worker-start-wrapper.md) | project lease/CAS boundary around target and dispatch               | correctness requires compare-and-start atomicity        | public-surface feasibility unknown        |
| O7     | [External product implementation](options/70-external-product-implementation.md)                     | product-owned API/runtime guarantee                                 | product behavior itself must change or O6 is impossible | source/API/delivery owners absent         |

Options are not strictly linear. O1 may be used without a hard gate. O4 can be
selected for GitHub publication while Orca worktree reads remain at L1. O6 and
O7 are alternatives for one explicitly stated atomicity property. O2 precedes
O3 when the gate requires private mutable facts, and O4 precedes O5 for the
same mutation family.

## Selection Record Requirements

Before activating an option, record:

1. exact failure fingerprint, frequency, affected tool/effect and consequence;
2. desired guarantee and claims explicitly not made;
3. selected owner modules/services and external provider surface;
4. knowledge/profile revisions and fresh installed/provider observations;
5. portable versus runtime-private data and retention boundary;
6. authority source, exact target binding and reread policy;
7. adversarial acceptance cases, telemetry, promotion thresholds and reviewer;
8. feature flag or bounded rollback, pending-state treatment and settlement;
9. exact Git base, delivery remote and PR target if source change is selected.

## Global Acceptance And Replan Rules

- Start new enforcement in shadow/report-only mode unless the option exists
  solely to recover an already durable owner-approved intent.
- Do not promote on raw success counts; review false-allow, false-block,
  mismatch, duplicate, unknown-outcome, retry and recovery evidence.
- One correction may follow a novel rejection fingerprint. Repeated unchanged
  blocker or fingerprint stops equivalent tasks and returns to the decision
  owner.
- Independent acceptance binds the exact candidate tree and settled resources.
- Rollback must preserve evidence and never discard unknown external outcomes
  or pending durable intent merely to make state appear complete.

## Completion Boundary

This roadmap is complete as a decision aid when every option is reconstructable
and linked from reusable knowledge and project reference. It does not become
an active plan and it does not complete any option. A selected option copies or
promotes its contract into a dedicated active plan with current owners and
exact target revisions.

## Related Context

- [Project adoption decision reference](../../../reference/operations/external-tool-context-adoption-options.md)
- [Reusable adoption levels](../../../../artifacts/knowledge/operations/external-tool-consumer-adoption-levels.md)
- [Current L1 roadmap](../external-tool-context-operation/00-roadmap.md)
- [Current solution ledger](../../../report/external-tool-context-operation/solution.md)
