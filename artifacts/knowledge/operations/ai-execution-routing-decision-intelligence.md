# AI Execution Routing Decision Intelligence

## Knowledge Identity

- Knowledge ID: `knowledge:operation:ai-execution-routing-decision-intelligence`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `portable multi-dimensional routing of broad engineering work into the six AI execution modes and compatible agent architectures`
- Owners: `agent-operation and loop-governance owners`
- Tags: `execution-mode, routing, decision-intelligence, agent-architecture, metrics, context, lifecycle`
- Last reviewed: `2026-08-14`
- Review cadence: `90 days or on mode, pattern, capability, lifecycle, or routing-policy change`
- Content revision: `ai-execution-routing-decision-intelligence/v1`
- Reuse role: `portable routing fact model, decision procedure, and evaluation vocabulary`

## Summary

Classify engineering work with several non-compensatory facts instead of a
task-name heuristic or one composite score. First select the smallest complete
six-mode operating shape. Then select the simplest compatible agent
architecture whose dependency, independence, validation, contribution-
composition, capability, and lifecycle evidence is actually present. Indicators
explain uncertainty and improve later decisions; they do not grant authority or
override blockers.

## Scope And Applicability

Use this procedure for explanation, research, diagnosis, planning, design,
implementation, refactoring, validation, integration, monitoring, recovery,
and delivery. It applies before work and again after a material change in
objective, effects, phase shape, contribution graph, runtime capability, or
session action.

This procedure does not replace the six-mode structural predicates, project
owner documents, active plan, effect authority, tool capability evidence, or
runtime settlement. Work purpose is an intake lens, not a mode selector. A
current runtime may support fewer patterns than the portable catalog.

## Knowledge Claims

| Claim ID                                     | Epistemic kind | Reusable roles            | Statement                                                                                                                                                                                                 | Confidence | Source refs                                                         |
| -------------------------------------------- | -------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------- |
| `claim:routing:multi-dimensional`            | procedure      | classifier, planner       | Work purpose, effects, output, time, contributions, uncertainty, risk, reversibility, evidence, validation, context partitioning, capability, and lifecycle readiness must remain inspectable dimensions. | high       | `source:local:routing-policy`, `source:local:mode-operation`        |
| `claim:routing:purpose-nonselecting`         | constraint     | classifier                | A work-purpose label narrows questions but never selects a mode by itself; the same purpose can require investigation, one task, a loop, orchestration, or session control.                               | high       | `source:local:routing-policy`, `source:local:ai-execution`          |
| `claim:routing:mode-before-pattern`          | procedure      | classifier, architecture  | Select the complete structural mode before selecting an agent pattern, then require pattern-specific activation evidence and runtime compatibility.                                                       | high       | `source:local:routing-policy`, `source:knowledge:pattern-selection` |
| `claim:routing:blockers-non-compensatory`    | constraint     | safety, decision          | Unknown authority, ownership, material source conflict, required capability, lifecycle readiness, irreversible approval, or privacy/security boundary cannot be offset by a favorable aggregate score.    | high       | `source:local:routing-policy`, `source:local:mode-operation`        |
| `claim:routing:simplest-viable-architecture` | procedure      | architecture, efficiency  | Use the simplest compatible pattern that preserves dependency, independence, validation, contribution-composition, and recovery needs; orchestration or agent count does not imply fan-out/fan-in.        | high       | `source:local:routing-policy`, `source:knowledge:pattern-selection` |
| `claim:routing:indicators-non-authoritative` | constraint     | observability, evaluation | Component indicators support explanation, comparison, and calibration, but do not grant execution authority, prove runtime activation, or replace exact evidence.                                         | high       | `source:local:routing-policy`, `source:local:observability`         |
| `claim:routing:reassessment`                 | procedure      | coordinator, recovery     | Reassess mode and architecture when objective, effect, iteration, contribution, dependency, capability, lifecycle, source conflict, or session-action facts materially change.                            | high       | `source:local:routing-policy`, `source:local:objective-change`      |
| `claim:routing:feedback-with-components`     | procedure      | evaluation, optimization  | Improve routing from accepted outcomes, false routes, rework, residual risk, and routing churn while preserving component observations, uncertainty, and target revision.                                 | medium     | `source:local:routing-policy`, `source:local:observability`         |

## Sources And Provenance

| Source ID                            | Authority      | Locator                                                                                                                                                         | Revision or observation  | Supports                                                                                             | Limitations                                                   |
| ------------------------------------ | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `source:local:routing-policy`        | owner-document | [AI execution routing policy](../../loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-routing.policy.json) | policy v1                | all claims                                                                                           | report-only vocabulary, not an admission or runtime authority |
| `source:local:mode-operation`        | owner-document | [AI Execution Mode Operation Governance](../../agent-loop/meta/mode-aware-prompt-assistance/ai-execution-mode-operation-governance.md)                          | current branch revision  | structural mode, envelope, reassessment, and authority boundaries                                    | portable common governance                                    |
| `source:local:ai-execution`          | owner-document | [AI Execution Governance](../../agent-loop/execution-preparation/ai-execution-governance.md)                                                                    | current branch revision  | purpose/mode separation and provider-neutral mode semantics                                          | does not select a project workflow                            |
| `source:knowledge:pattern-selection` | owner-document | [Agent workflow pattern selection and evaluation](agent-workflow-pattern-selection-and-evaluation.md)                                                           | current content revision | architecture signals, activation evidence, efficiency, and validation                                | does not prove current adapter support                        |
| `source:local:observability`         | owner-document | [Operational Observability Governance](../../agent-loop/observation/execution-supervision/operational-observability/operational-observability-governance.md)    | current branch revision  | typed observations, derivation, uncertainty, and non-authority                                       | metrics remain report-only unless separately adopted          |
| `source:local:objective-change`      | owner-document | [Work Objective Change Contract](../../agent-loop/work/active-work-change-impact/contract.md)                                                                   | current branch revision  | material-change impact, successor revision, dependency propagation, and checkpoint/recovery boundary | applies after an accepted objective revision                  |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `routing-contract author with machine-readable catalog and architecture-boundary checks`
- Method: `six-mode and six-pattern parity, purpose coverage, blocker review, source-link validation, and negative mutation tests`
- Residual uncertainty: `runtime adapters must still prove capability and lifecycle parity; indicator thresholds require outcome history before calibration`

## Routing Fact Model

Preserve the raw value, source, observed revision, uncertainty, and conflicts
for every material dimension. Required dimensions are:

- work purpose and requested effects;
- output and temporal shape;
- contribution and dependency shape;
- uncertainty, novelty, risk, and reversibility;
- validation separability and context partitionability;
- capability and lifecycle readiness.

Add evidence diversity, source conflict, urgency, and cost sensitivity when
they can change the route. A missing required fact is `require_context`, not an
invitation to infer the easiest route.

### Broad Work-Purpose Questions

| Purpose     | Questions that distinguish the route                                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| explain     | Is a direct answer sufficient, or do claims require current source/workspace evidence?                                                                       |
| research    | How many source families and domains are needed, can they be partitioned, and how will contradictions be synthesized?                                        |
| diagnose    | Is the boundary read-only, and does the request also authorize a bounded repair?                                                                             |
| plan/design | Is one durable artifact enough, or are iteration, independent review, multiple owners, or phase contracts required?                                          |
| implement   | Is there one owner and output, or several dependent, independent, dynamic, or multi-level contributions requiring architecture selection?                    |
| refactor    | What behavior must remain invariant, how many migration steps exist, and where can semantic write conflicts occur?                                           |
| validate    | Is this one bounded criteria result, bounded repeated evaluation, or several material validation contributions requiring architecture-governed coordination? |
| integrate   | How many accepted contributions exist, what is their dependency order, and who owns semantic resolution and the target?                                      |
| monitor     | Is this one observation, a bounded recurring loop, several resources, or control of one selected session?                                                    |
| recover     | Which checkpoint and revision apply, how many paths/resources are affected, and which effects are irreversible or externally held?                           |
| deliver     | Is this one bounded effect, a phased promotion, or an aggregation of separately accepted contributions?                                                      |

## Mode Decision Procedure

1. Normalize the routing facts and retain unknowns and contradictions.
2. Apply non-compensatory blockers before comparing candidates.
3. Evaluate the six structural profiles in precedence order. A signaled but
   incomplete higher mode returns `require_context`.
4. Select the smallest complete mode whose disqualifiers are absent.
5. Bind the mode-specific context, plan, capability, validation, completion,
   stop, and recovery envelope.
6. Record eligible, selected, rejected, and incomplete modes with reasons.
7. Reassess from the facts when a trigger changes; never preserve a mode label
   merely because execution already started.

The primary ladder is communication → investigation → single task → loop →
orchestration. Session control is a separate branch keyed by an explicit
session and expected revision. Moving upward does not grant authority; it adds
required structure and evidence.

## Agent Architecture Decision Procedure

Choose after the mode:

| Pattern                   | Select when                                                                                         | Reject or simplify when                                                                    |
| ------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `pipeline`                | at least two ordered stages have an explicit output-to-input edge                                   | independent lanes are serialized without a dependency                                      |
| `fan_out_fan_in`          | at least two independent lanes share bounded input and have an aggregation rule                     | writes conflict, fan-in is ownerless, or coordination exceeds expected benefit             |
| `expert_pool`             | candidate routes differ by real capability or policy and rejected routes are recorded               | only role names differ or duplicate work is presented as expertise                         |
| `generator_validator`     | exact criteria, independent validator, bounded revision, and stop policy exist                      | validator materially authored the candidate or criteria drift inside revision              |
| `supervisor`              | work is discovered dynamically and needs bounded adaptive assignment, interruption, and aggregation | lanes are static or lifecycle convergence cannot be verified                               |
| `hierarchical_delegation` | multi-level non-overlapping ownership requires local synthesis before global fan-in                 | hierarchy is inferred only from lineage or nesting lacks an escalation/settlement boundary |

Record compatible mode, positive signals, minimum activation evidence,
disqualifiers, expected benefit, coordination cost, validation independence,
fallback, and lifecycle settlement. A selected pattern remains report-only
until the execution surface proves activation.

## Decision Indicators And Derived Information

Never collapse the following into an authoritative score:

- `mode_evidence_coverage`: required, present, contradictory, and unknown facts;
- `mode_escalation_pressure`: effect, iteration, contribution, dependency, and
  session signals near an adjacent boundary;
- `context_sufficiency`: owner-source coverage, freshness, exclusions, and
  budget omissions;
- `parallelization_readiness`: independence, partitionability, aggregation,
  conflicts, and lifecycle readiness;
- `coordination_overhead`: handoffs, fan-in, duplicated context, wait, and
  settlement work;
- `evidence_independence` and `validation_independence`: source/framing and
  author/validator correlation;
- `lifecycle_convergence_risk` and `recovery_complexity`: unresolved dispatch,
  delivery, release, checkpoint, effect, and ownership state;
- `routing_stability` and `routing_outcome_quality`: reclassification, churn,
  accepted result, false route, rework, and residual risk.

Useful derived views preserve their components:

1. A mode-candidate matrix explains why each mode is eligible, incomplete, or
   rejected.
2. An escalation-pressure view identifies the adjacent boundary needing more
   context without promoting automatically.
3. A pattern benefit/cost view exposes where parallelism saves critical-path
   time and where context duplication or settlement erases the gain.
4. A provenance-independence view separates many agents from genuinely
   independent evidence or validation.
5. A convergence-risk view fences completion until assignment, output,
   validation, dispatch, release, and resource settlement agree.
6. A routing-feedback view joins the original facts and decision revision to
   accepted outcome, rework, and residual risk for later calibration.

## Optimization And Failure Policy

- Gather discriminating facts before broad context; stop reading when required
  facts are sufficient and conflicts are bounded.
- Prefer one owner and pipeline until evidence justifies fan-out, a separate
  validator, adaptive supervision, or multiple ownership levels.
- Package shared immutable evidence once, then create role-specific capsules.
- Parallelize only when the selected architecture proves lane independence,
  its own completion and contribution-composition rule, and a settlement owner;
  require explicit fan-in only when `fan_out_fan_in` is the selected pattern.
- Rerun only invalidated validation after a bounded change, then perform full
  acceptance at the integration boundary.
- Close equivalent redispatch after the same rejected fingerprint or unchanged
  blocker; replan or change the adapter instead.
- Keep metrics diagnostic until thresholds, false-route costs, and rollback
  behavior are accepted by their owner.

Stop for context or human decision when a non-compensatory blocker is present,
the required mode is incomplete, pattern ownership or aggregation is missing,
the runtime cannot prove required capability/lifecycle behavior, or an
irreversible/destructive effect lacks approval.

## Transformation And Evaluation

A routing record is a lossy projection of task evidence. Bind its input refs,
target revisions, selected values, conflicts, exclusions, and catalog digest.
For evaluation, retain the decision revision, selected/rejected candidates,
indicator components, outcome acceptance, rework, residual risk, and validator
independence. Do not train or tune a threshold from unjoined successes or from
agent agreement alone.

## Relationships

- `knowledge:operation:ai-execution-mode-operation`
- `knowledge:operation:agent-workflow-pattern-selection-evaluation`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:evidence-cross-validation`
- `knowledge:operation:event-driven-orchestration`
- `knowledge:operation:post-completion-reconciliation`
- [AI Execution Mode Operation for Collab Engineering](../../../docs/reference/operations/ai-execution-mode-operation.md)

## Retrieval Cues

`route this work`, `which mode`, `broad work category`, `six modes`, `agent
architecture`, `parallelism`, `fan out`, `validator`, `supervisor`, `routing
metric`, `routing churn`, `context sufficiency`, `lifecycle readiness`,
`recovery complexity`, `mode mismatch`, `pattern mismatch`.

## Unknowns And Conflicts

No accepted project thresholds yet distinguish healthy from excessive routing
churn, coordination overhead, or recovery complexity. Runtime adapters may
also expose pattern names without complete activation or settlement evidence.
Preserve those as unknown or degraded capability, not portable equivalence.

## Invalidation And Refresh

Refresh when the six-mode catalog, routing-policy catalog, workflow-pattern
vocabulary, capability/evidence catalog, objective-change contract, recovery
contract, operational observability model, or a consumer adapter changes.
Re-evaluate indicator definitions when outcome joins reveal false routes or
systematic missing facts.

## Non-Authority Boundary

This page cannot authorize mutation, dispatch, session control, tool access,
commit, integration, publication, recovery, acceptance, or metric enforcement.
Its classifications and indicators are decision support only.

## Change History

- 2026-08-14: Established multi-dimensional six-mode and agent-architecture
  routing, non-compensatory blockers, component indicators, derived views, and
  optimization/feedback guidance.
