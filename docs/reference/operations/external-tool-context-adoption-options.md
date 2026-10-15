# External Tool Context Adoption Options

## Knowledge Identity

- Knowledge ID: `knowledge:decision:external-tool-context-adoption-options`
- Knowledge type: `decision-context`
- Status: `current`
- Scope: `Collab-mono choices for extending external-tool-context/v2 beyond checked portable evidence`
- Owners: `tool integration, runtime reliability, external-effect, knowledge-context, and delivery decision owners`
- Tags: `external-tool, automation, shadow-composer, runtime-envelope, hard-gate, receipt, outbox, atomicity, product-source`
- Last reviewed: `2026-08-13`
- Review cadence: `30 days or after two repeated gaps, an unsafe/unknown effect, a provider change, or a runtime ownership decision`
- Content revision: `external-tool-context-adoption-options/v1`

## Summary

Collab-mono currently implements adoption level L1: package-owned reusable
capability profiles, task-relative Plugin discovery, a project composition, a portable `external-tool-context/v2`
record, a semantic checker, workflow routing, and a bounded read-only pilot.
This is enough to make consumer work reconstructable and to reject malformed
portable evidence. It is deliberately not a production runtime gate.

Stronger behavior is split into seven separately selectable options. The
options are not an automatically active sequence. Each adds a different owner,
state, failure mode, and rollback obligation. The default after accepting the
current candidate is to remain at L1, collect real usage evidence, and select
only the smallest option that contains an observed failure or repeated cost.

## Scope And Applicability

Use this page when deciding whether the project should automate capability
discovery, retain a private execution envelope, block effects at runtime,
record/reconcile external mutations, persist pending intent, build a
project-owned atomic wrapper, or request a change in an external product.

It does not activate an option, select a source module, authorize storage or an
external effect, or prove that a provider offers atomicity, idempotency, or
durable acknowledgement.

## Projection Binding

- Projection profile ref:
  `knowledge-projection:collab-mono:external-tool-context-adoption:<target-revision>`.
- Current selected level: `L1 checked portable context`.
- Current decision: `hold at L1 after candidate acceptance; observe before promotion`.
- Intended consumers: plan selector, runtime/tool integration owner, security
  and data owner, external-effect owner, reviewer, and product liaison.
- Reusable inputs:
  `knowledge:operation:external-tool-consumer-adoption-levels`,
  `knowledge:operation:external-tool-context-acquisition`, and
  `knowledge:operation:post-completion-reconciliation`.
- Authority: decision support only, `authorityEffect=none`.

## Knowledge Claims

| Claim ID                                         | Origin  | Kind             | Statement                                                                                                                                                    | Confidence | Source/input refs                                        |
| ------------------------------------------------ | ------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | -------------------------------------------------------- |
| `claim:adoption-options:l1-current`              | source  | observation      | The current candidate implements checked portable context and a bounded read-only pilot, but no production runtime gate or durable store.                    | high       | `source:current-report`, `source:pilot`                  |
| `claim:adoption-options:not-a-ladder`            | source  | decision-context | Higher levels are conditional choices per effect class; they are not mandatory sequential maturity phases.                                                   | high       | `source:adoption-levels`, `source:tool-governance`       |
| `claim:adoption-options:shadow-first`            | derived | procedure        | Automatic discovery/composition should start in shadow mode and measure disagreements before it can reject work.                                             | high       | `source:adoption-levels`, `source:observability`         |
| `claim:adoption-options:private-before-hardgate` | derived | procedure        | A hard pre-effect gate needs fresh exact targets and authority in a retention-scoped private envelope; portable evidence alone is insufficient.              | high       | `source:adoption-levels`, `source:evidence-policy`       |
| `claim:adoption-options:receipt-before-outbox`   | derived | procedure        | Effect receipts, unknown-outcome reconciliation, and duplicate policy must be defined per mutation family before durable retry is introduced.                | high       | `source:adoption-levels`, `source:reconciliation`        |
| `claim:adoption-options:atomic-owner`            | source  | decision-context | True compare-and-start or durable acknowledgement must be owned by a transaction/lease boundary or by the external product; a CLI sequence cannot imply it.  | high       | `source:adoption-levels`, `source:product-track`         |
| `claim:adoption-options:product-last`            | derived | decision-context | Product-source work is selected only when changing product behavior is the desired outcome or public/project boundaries cannot safely provide the guarantee. | high       | `source:adoption-levels`, `source:acquisition-procedure` |

## Sources And Provenance

| Source ID                      | Authority      | Locator                                                                                                                                                                   | Revision/observation              | Supports                                    | Limitations                                          |
| ------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------- | ---------------------------------------------------- |
| `source:adoption-levels`       | reusable       | [External tool consumer adoption levels](../../../artifacts/knowledge/operations/external-tool-consumer-adoption-levels.md)                                               | v1, reviewed 2026-08-13           | all option ordering and boundary claims     | Decision aid, not activation.                        |
| `source:acquisition-procedure` | reusable       | [External tool context acquisition](../../../artifacts/knowledge/operations/external-tool-context-acquisition-and-gap-resolution.md)                                      | v1                                | consumer/product and gap boundaries         | Does not implement a runtime.                        |
| `source:tool-governance`       | owner-document | [Tool Capability Resolution Governance](../../../artifacts/agent-loop/execution-preparation/tool-capability-resolution/governance.md)                                     | current candidate                 | authority, exact target, reread             | Provider-neutral.                                    |
| `source:observability`         | owner-document | [Operational Observability Governance](../../../artifacts/agent-loop/observation/execution-supervision/operational-observability/operational-observability-governance.md) | current candidate                 | shadow telemetry and promotion evidence     | Thresholds remain option-specific.                   |
| `source:evidence-policy`       | owner-document | [Phase runtime evidence policy](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/references/phase-runtime-evidence-policy.md)                | current candidate                 | private/runtime evidence boundary           | Storage engine and retention owner are not selected. |
| `source:reconciliation`        | reusable       | [Post-completion reconciliation](../../../artifacts/knowledge/operations/post-completion-reconciliation.md)                                                               | current candidate                 | receipt and axis reconciliation             | Does not provide an outbox.                          |
| `source:current-report`        | project-report | [Current solution ledger](../../report/external-tool-context-operation/solution.md)                                                                                       | candidate, reviewed 2026-08-13    | current implementation and residual limits  | Independent acceptance remains PR-owned.             |
| `source:pilot`                 | project-report | [Read-only owner-axis pilot](../../report/external-tool-context-operation/pilot-2026-08-13.md)                                                                            | observed 2026-08-13               | L1 bounded verification                     | Read-only; cannot prove mutation behavior.           |
| `source:product-track`         | plan-history   | [Runtime context and lifecycle convergence plans](../../plan/agent-operation/runtime-context-lifecycle-convergence/phases/31-runtime-target-selection.md)                 | inactive historical product track | product entry gates and stronger guarantees | Not selected for consumer work.                      |

## Reusable Knowledge Inputs

The reusable adoption-level page supplies the provider-neutral L0-L7 model.
The external-tool acquisition procedure supplies capability, source,
freshness, gap, privacy, and consumer/product boundaries. Reconciliation
supplies owner-axis outcome semantics. This reference page adds only the
Collab-mono choice set, present decision, dependencies, and selection gates.

## Option Matrix

| Option | Target level | Outcome                                                       | Select only when                                                                                       | Required owner decisions                                                         | Principal risk                                                    | Current state                                   |
| ------ | ------------ | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------- |
| O1     | L2           | automatic capability discovery and shadow context composition | manual composition repeats or installed/provider capability drift causes measurable mismatch           | inventory source, composer owner, metric and review thresholds                   | silently selecting the wrong capability/profile                   | `available; not selected`                       |
| O2     | L3           | retention-scoped runtime-private execution envelope           | exact targets/auth/provider revisions must survive a process boundary or support automatic JIT binding | data classification, storage, access, retention, deletion, recovery              | secret or mutable locator leakage/staleness                       | `blocked on owner choices`                      |
| O3     | L4           | pre-effect admission hard gate                                | a defined unsafe-start/mutation class must be prevented consistently                                   | enforcement location, authority source, fail-open/closed, feature flag, rollback | false rejection or falsely safe admission                         | `blocked on O1/O2 evidence and runtime owner`   |
| O4     | L5           | normalized effect receipts and reconciliation                 | a selected external mutation family has timeout, duplicate, or partial-completion risk                 | canonical target/effect schema, reread source, unknown outcome owner             | treating one-axis success as total completion                     | `available for per-effect design; not selected` |
| O5     | L6           | durable intent/outbox and idempotent apply                    | losing a required effect across restart is unacceptable                                                | durable store, idempotency/duplicate strategy, acknowledgement, recovery SLO     | duplicated effect or permanently stuck intent                     | `blocked on O4 and durability requirement`      |
| O6     | L7 project   | project-owned lease/CAS/transaction wrapper                   | public surfaces expose enough primitives to close the required race without product modification       | module/service owner, lease authority, failure recovery, telemetry               | wrapper appears atomic but provider operation is not              | `feasibility unknown`                           |
| O7     | L7 product   | external product API/runtime change                           | product behavior itself must change or O6 cannot safely supply the guarantee                           | product repo/commit, API owner, tests/build/deploy/rollback, delivery target     | modifying the wrong product/revision or adding parallel contracts | `inactive; external entry data absent`          |

## Selection And Dependency Rules

1. Accept or revise the current L1 candidate independently before promotion.
2. Record the concrete failure fingerprint, frequency, consequence, and
   affected effect class. “More automation” is not a sufficient trigger.
3. Prefer O1 as the first optional step when the problem is repetitive context
   assembly or capability drift. Run it in shadow mode.
4. Select O2 before O3 whenever enforcement needs private mutable facts.
5. Select O4 per external mutation family before O5; a generic receipt that
   cannot identify target, request, effect, post-read, duplicate, and unknown
   outcome is insufficient.
6. Select O5 only for restart-surviving delivery requirements and only when
   apply can be idempotent or reconciled.
7. Compare O6 and O7 only after writing the exact atomicity property. If the
   public surface cannot expose a lease/CAS/transaction boundary, O6 must not
   simulate atomicity with sequential CLI calls.
8. Each selected option becomes a new active plan with digest-bound mutable
   state outside `docs/plan/**`; unselected options remain planning history.

## Verification And Promotion Evidence

Every selected option must define fixtures and telemetry for its own failure
mode. Minimum promotion evidence includes exact candidate digest, independent
review, settled worktree/resources, negative/adversarial cases, a feature flag
or bounded rollback, and evidence that the option does not widen effect
authority. Runtime enforcement additionally needs shadow mismatch rates and a
false-allow/false-block review. Durable delivery needs restart, duplicate,
unknown-outcome, poison-item, and recovery tests.

## Verification Record

- Decision: `revise`
- Verified by: `author migration pre-review; independent consumer-operation and privacy review pending`
- Method: `option/source correlation, promotion-evidence review, execution-context privacy review, and structural publication fitness`
- Residual uncertainty: `no option is selected and no runtime guarantee or independent acceptance is established by this compatibility migration`

## Execution-context Boundary

The portable choice record may contain an option ID, observed failure class,
knowledge/profile revisions, desired guarantee, owner roles, acceptance
criteria, dependencies, unknowns, and selection decision. Exact paths,
credentials, mutable handles, current provider revisions, lease tokens,
idempotency secrets, raw receipts, and replayable approval remain in a private
execution envelope with explicit retention and access policy.

## Relationships

- `knowledge:operation:external-tool-consumer-adoption-levels`
- `knowledge:operation:external-tool-context-acquisition`
- `knowledge:operation:external-tool-context-runtime`
- `knowledge:operation:post-completion-reconciliation-runtime`
- [Conditional adoption roadmap](../../plan/agent-operation/external-tool-context-future-adoption/00-roadmap.md)
- [Current external-tool context roadmap](../../plan/agent-operation/external-tool-context-operation/00-roadmap.md)

## Retrieval Cues

`외부 도구 후속 계획`, `L2 L3 L4 L5 L6 L7`, `shadow composer`, `runtime
private envelope`, `hard gate`, `effect receipt`, `durable outbox`, `atomic
worker start`, `Orca product source`, `선택 가능한 계획`, `promotion trigger`.

## Unknowns And Conflicts

- Real task volume, mismatch frequency, unsafe-start frequency, unknown-effect
  rate, and restart-loss cost have not yet justified promotion.
- Runtime-private storage, retention, deletion, encryption, and access owners
  are not selected.
- No production composition/admission module or lifecycle UI projection owner
  has been selected.
- Provider-specific idempotency and acknowledgement guarantees vary by effect
  and must not be generalized from one tool.
- Orca public consumer surfaces observed in the pilot do not prove an atomic
  compare-and-start or durable completion acknowledgement.
- The external product repository, exact build commit, API owner, deployment
  and rollback owner, and PR target are intentionally not inferred.

## Invalidation And Refresh

Refresh this page when the L1 candidate is revised, a real incident supplies a
promotion trigger, runtime/storage/effect owners are assigned, a provider adds
or removes relevant guarantees, or an option is selected/rejected. Retire an
option only with a replacement link and preserved decision evidence.

## Non-Authority Boundary

This page does not activate runtime code, approve data retention, authorize an
external mutation, select a Git base/remote/PR target, grant product-source
access, or advance mutable phase state. A decision owner must select one option
through its own plan and transition record.

## Change History

- 2026-08-13: Published the current L1 position and seven conditional adoption
  options with dependencies, selection triggers, evidence, and non-authority
  boundaries.
