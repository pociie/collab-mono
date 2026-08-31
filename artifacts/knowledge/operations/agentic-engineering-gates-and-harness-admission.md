# Agentic Engineering Gates And Harness Admission

## Knowledge Identity

- Knowledge ID: `knowledge:operation:agentic-engineering-gates-harness-admission`
- Knowledge type: `decision-context`
- Status: `draft`
- Scope: `provider-neutral engineering gate patterns across workflow edges, loop transitions, gate sets, six execution modes, agent architectures, harness hooks, source control, artifact verification, effects, and human decisions`
- Owners: `loop-architecture, harness-engineering, source-control, and effect-admission owners`
- Tags: `gate, gate-set, workflow-edge, ordering, priority, composition-DAG, harness, admission, six-mode, agent-architecture, activation-fence, exception, break-glass, provenance, fail-open, fail-closed, HITL`
- Last reviewed: `2026-08-20`
- Review cadence: `90 days or on gate, hook, policy, workflow, source-control, provenance, or effect-admission change`
- Content revision: `agentic-engineering-gates-research/v5`
- Reuse role: `portable gate taxonomy, workflow-edge and gate-set composition model, ordering and priority semantics, activation-fence model, admission procedure, exception/failure policy, six-mode/agent-pattern mapping, and harness boundary`

## Summary

A gate is an explicit decision boundary controlling one named workflow edge,
successor, resource acquisition, or effect. A hook is a lifecycle
observation/invocation point. A rubric evaluates criteria. HITL is a decision
loop. A check produces evidence. An orchestrator schedules and reconciles
work. These components may be composed, but none is a synonym for another and
none inherits authority from its neighbors.

Every material gate binds an exact subject/candidate, lifecycle edge, policy
and rubric revision, evidence, eligible decision authority, allowed outcomes,
freshness, failure policy, successor/effect, receipt, and invalidation rules.
“The check ran,” “the hook returned,” “the reviewer commented,” and “the worker
completed” are not proof that a gate opened.

Multiple gates form a named `gateSet` with an explicit dependency graph,
composition rule, ordering semantics, conflict rule, and activation fence.
Mandatory controls compose conjunctively. `any_of` is allowed only for
policy-declared equivalent qualifications, and quorum is allowed only where the
owning assurance policy defines independence and dissent handling. A priority
number schedules evaluation or resolves an explicitly owned conflict; it never
lets a lower-cost or preferred gate override a mandatory denial.

Official pipeline and workflow systems demonstrate reusable patterns: category
ordering and all-resource checks, phase/wave precedence with health blocking,
environment protection before secret/effect access, graph edges with durable
checkpointed HITL, provenance verification against an exact artifact, and
durable wait/resume. This page composes those patterns for loop architecture;
it does not copy a provider's runtime or grant local authority.

## Scope And Applicability

Apply this decision context to pre-route, pre-dispatch, pre-execution,
pre-effect, post-execution, phase acceptance, merge/integration, artifact
verification, deployment/admission, recovery, and settlement boundaries. It
supports automated and human-backed gates and report-only calibration before
hard enforcement.

It does not replace the owning authority, phase, capability, effect,
instruction-admission, source-control, or acceptance decisions. A harness may
bind a gate only within the harness and adapter's admitted lifecycle and effect
envelope.

## Knowledge Claims

| Claim ID                                 | Epistemic kind | Reusable roles           | Statement                                                                                                                                                                                                    | Confidence | Source refs                                                                                              |
| ---------------------------------------- | -------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | -------------------------------------------------------------------------------------------------------- |
| `claim:gate:component-separation`        | inference      | interface, constraint    | Hook, check, rubric, gate, HITL loop, decision receipt, activation, and postcondition are separate lifecycle components; composition does not merge authority.                                               | high       | `source:local:harness-hooks`, `source:local:phase-acceptance`, `source:local:engineering-rubric`         |
| `claim:gate:edge-locality`               | inference      | interface, constraint    | A gate controls one declared edge, successor, resource, or effect; passing it cannot open later or sibling edges.                                                                                            | high       | `source:local:phase-acceptance`, `source:github:environments`, `source:maf:workflows`                    |
| `claim:gate:exact-binding`               | procedure      | constraint, interface    | A material result is reusable only for its exact subject/candidate digest, base, policy/rubric revision, evidence set, authority, environment, effect envelope, and freshness window.                        | high       | `source:local:phase-acceptance`, `source:slsa:verification`, `source:github:protected-branches`          |
| `claim:gate:gate-set-explicit`           | inference      | architecture, constraint | A loop gate set requires named membership, dependency edges, composition, applicability, order, failure behavior, direct successor, and receipt aggregation; an unordered Boolean bag is insufficient.       | high       | `source:azure:approvals-checks`, `source:argo:phases-waves`, `source:local:assurance-control-transition` |
| `claim:gate:order-types-separated`       | inference      | interface, optimization  | Semantic dependency order, evaluation order, scheduling priority, and conflict precedence are different fields; optimizing check order must not alter policy meaning.                                        | high       | `source:azure:approvals-checks`, `source:argo:phases-waves`                                              |
| `claim:gate:mandatory-deny-overrides`    | fact           | constraint, decision     | When all protected-resource checks are required, every applicable check must succeed and one final negative decision blocks the successor; mandatory denial is not compensable by other passes.              | high       | `source:azure:approvals-checks`, `source:github:environments`                                            |
| `claim:gate:health-before-next-wave`     | fact           | procedure, constraint    | Ordered rollout may stop at the first unhealthy or out-of-sync wave and must not advance merely because later work is ready.                                                                                 | high       | `source:argo:phases-waves`                                                                               |
| `claim:gate:resource-release-after-pass` | fact           | constraint, interface    | Protected resources such as environment secrets can remain inaccessible until protection rules pass, separating evaluation from resource/effect access.                                                      | high       | `source:github:environments`                                                                             |
| `claim:gate:durable-hold-resume`         | fact           | procedure, recovery      | Long-running or human-backed gates need durable pending requests/checkpoints and exact resume correlation so a process can wait without losing state or replaying a decision.                                | high       | `source:maf:hitl`, `source:temporal:durable-execution`                                                   |
| `claim:gate:provenance-verification`     | fact           | procedure, evidence      | Artifact admission should verify signature/root of trust, subject digest, builder identity, and expected provenance policy rather than trusting a detached success label.                                    | high       | `source:slsa:verification`                                                                               |
| `claim:gate:mutate-validate-order`       | fact           | procedure, constraint    | Admission systems distinguish mutation/defaulting from validation and require validation over the final admitted object; mutators should be idempotent.                                                      | high       | `source:kubernetes:admission`                                                                            |
| `claim:gate:explicit-failure-policy`     | fact           | constraint, risk         | Evaluation timeout or unavailability requires an explicit fail-closed, hold, or narrowly accepted fail-open-with-audit policy; absence of a result is not an allow.                                          | high       | `source:kubernetes:admission`, `source:azure:approvals-checks`                                           |
| `claim:gate:human-routing`               | inference      | procedure, interface     | Route to HITL only when an eligible human owns the unresolved decision or policy requires human judgment; map the typed response back to the original edge without broadening its effect.                    | high       | `source:local:six-mode-hitl`, `source:maf:hitl`, `source:nist:ai-rmf-core`                               |
| `claim:gate:report-before-enforcement`   | inference      | procedure, risk          | A new gate begins report-only unless an existing hard owner rule already requires enforcement; promotion follows representative false-allow/block, latency, bypass, recovery, and owner-acceptance evidence. | high       | `source:local:loop-governance`, `source:local:operational-observability`                                 |
| `claim:gate:activation-fence`            | inference      | procedure, constraint    | Immediately before activation, re-read candidate, base, policy/rubric, evidence, authority, environment, validity, dependencies, and settlement; drift invalidates an earlier open evaluation.               | high       | `source:github:rulesets`, `source:slsa:vsa`, `source:mit:stpa`                                           |
| `claim:gate:receipt-separation`          | procedure      | interface, evidence      | Evaluation, authority, activation, and postcondition are separate receipts; none may be inferred from another, and partial activation requires reconciliation.                                               | high       | `source:local:assurance-control-transition`, `source:local:harness-hooks`                                |
| `claim:gate:exception-envelope`          | inference      | constraint, risk         | Exceptions and break-glass paths are typed, bounded, expiring, separately authorized, auditable, and post-reviewed; evaluator failure never activates them automatically.                                    | high       | `source:github:environments`, `source:local:assurance-authority-transition`                              |

## Gate Taxonomy

Classify each gate along independent axes:

| Axis                | Examples                                                                                 |
| ------------------- | ---------------------------------------------------------------------------------------- |
| lifecycle placement | pre-route, stage-entry, workflow edge, phase-exit, pre-effect, postcondition, settlement |
| controlled target   | one edge, successor, protected resource, effect, promotion, integration, or settlement   |
| subject             | instruction, task, candidate, artifact, branch, deployment, exception, human decision    |
| evaluator           | deterministic check, policy evaluator, rubric, human decision, composite gate set        |
| authority owner     | policy, effect, acceptance, source-control, resource, or risk owner                      |
| applicability       | always, mode-bound, agent-pattern-bound, risk/effect-tier-bound, conditional             |
| composition         | `all_of`, `ordered`, qualifying `any_of`, policy-owned quorum, progressive wave          |
| failure behavior    | fail-closed, hold-and-escalate, fail-open-with-audit, not-applicable                     |
| enforcement mode    | observe/report, warn, soft-hold, hard-block                                              |
| lifetime            | one-shot, revision-bound, time-bound, continuously reconciled                            |

Suggested disposition states are `unresolved`, `open`, `closed`, `held`,
`routed_to_hitl`, `expired`, `unavailable`, and `not_applicable`. They describe
the controlled boundary, not reviewer opinion or task status. Outcomes such as
`allow`, `deny`, `narrow`, `request_correction`, and `abstain` remain defined by
the owning contract.

## Responsibilities

| Element             | Owns                                                                                              | Must not own                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| policy/rubric owner | criteria, scope, thresholds, precedence, failure and exception policy                             | evaluation transport, technical execution, or runtime status                 |
| check/evaluator     | evidence production or typed disposition for the exact request                                    | authority issuance, capability expansion, acceptance, or successor execution |
| gate                | one controlled boundary, evidence/authority composition, and direct-successor contract            | provider transport, broad orchestration, or unrelated effects                |
| gate-set owner      | member registry, dependency/composition semantics, applicability, order and aggregate disposition | silently rewriting member policy or treating a count as assurance            |
| orchestrator        | scheduling, waiting, cancellation, fan-out/fan-in, recovery, and settlement                       | treating delivery, gate-open, or worker completion as accepted completion    |
| harness hook        | lifecycle observation point and bounded invocation                                                | permission, approval, or gate resolution by hook success                     |
| adapter             | provider protocol, authentication, retry, pagination, and normalized result mapping               | common gate meaning or wider authority                                       |
| HITL loop           | a typed, eligible human-owned decision with pause/resume evidence                                 | assuming every response is approval or silence permits progress              |

Normal flow:

```text
workflow node output or lifecycle event
  -> exact subject/candidate freeze
    -> applicable gate-set resolution
      -> prerequisite and ordered gate evaluation
        -> optional typed HITL hold/resume
          -> aggregate evaluation + authority receipts
            -> fresh activation fence
              -> one direct edge/resource/effect activation
                -> postcondition receipt and reconciliation
```

## Workflow Placement Patterns

| Pattern                   | Placement and purpose                                                     | Required behavior                                                    | Main tradeoff or hazard                          |
| ------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------ |
| edge guard                | between producer and one consumer node                                    | bind producer output revision and open only that edge                | many guards can obscure graph readability        |
| stage-entry admission     | before a stage consumes protected inputs/resources                        | aggregate all applicable resource and policy checks                  | queueing and resource starvation                 |
| phase-exit acceptance     | after worker/integration settlement, before next phase                    | exact candidate, independent acceptance and direct successor         | late feedback and human wait                     |
| fan-out/fan-in assurance  | independent checks or reviewers followed by aggregation                   | freeze candidate, declare independence and `all_of`/quorum semantics | correlated evidence and stragglers               |
| resource fence            | before secret, tool, branch, environment, lock, or scarce resource access | withhold resource until the named gate set opens                     | contention, priority inversion, deadlock         |
| effect commit gate        | immediately before irreversible or external effect                        | fresh authority/capability/effect check and idempotency key          | critical-path latency and TOCTOU drift           |
| HITL hold/resume          | on an unresolved eligible human decision                                  | durable checkpoint, typed request/response, expiry and exact resume  | stale candidate, abandonment, duplicate response |
| progressive wave          | between ordered rollout groups                                            | stop on unhealthy wave; promote only frozen successful state         | slower rollout and blocking first-wave failure   |
| postcondition gate        | after uncertain effect or publication                                     | verify observed state before dependent successor                     | cannot retroactively prevent the effect          |
| continuous reconciliation | around mutable long-running resources or policy                           | re-evaluate on drift/revocation and contain dependents               | ongoing cost and oscillation                     |
| shadow/report-only        | beside an existing path during calibration                                | record would-open/block without changing the successor               | cohort and shadow/runtime parity bias            |

Placement is semantic, not merely where code is convenient. A pre-effect rule
implemented only as a post-hook is an observer, not a preventive gate. A gate
attached to a node completion controls no outgoing edge until the target edge
is named.

## Gate-Set Composition

Register every material gate with owner, subject type, lifecycle point,
controlled target, policy/rubric source, applicability, dependencies,
composition role, failure behavior, and direct successor. The resulting graph
must be acyclic. Reject missing members, cycles, ambiguous ownership, and a
successor not dominated by all mandatory prerequisites.

Use only declared composition forms:

- `all_of`: every applicable mandatory member must open;
- `ordered`: a later member consumes frozen output/evidence from an earlier
  member or lifecycle order is safety-relevant;
- qualifying `any_of`: alternatives are policy-declared equivalent, the
  selected qualification is recorded, and no mandatory member is bypassed;
- `quorum`: only an assurance owner can define eligible voters, independence,
  threshold, abstention, dissent, tie, and minority evidence retention; and
- `progressive`: wave `n+1` begins only after wave `n` is open and healthy.

One evidence item may support several members only when its subject,
provenance, freshness, method, and policy applicability match. Do not count the
same or correlated evidence as independent votes. A member that is
`not_applicable` requires an applicability reason; it is not a pass.

### Ordering, Priority, And Short-Circuiting

Keep four concepts separate:

| Field                | Meaning                                                                 | May change policy result?                                                                   |
| -------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `dependencyOrder`    | required semantic/topological predecessor relationship                  | yes, if violated; it is part of meaning                                                     |
| `evaluationOrder`    | safe sequence chosen for evidence dependencies or efficiency            | no; all required applicable members retain their meaning                                    |
| `schedulePriority`   | queue order among ready evaluations                                     | no; it affects latency only                                                                 |
| `conflictPrecedence` | explicit owner rule for overlapping policies or equivalent alternatives | only within the declared conflict scope; never overrides a higher-order mandatory invariant |

A useful default evaluation ladder is:

1. freeze/shape/identity and applicability checks;
2. cheap deterministic hard constraints and authority/capability/instruction
   admission;
3. base, provenance, freshness, and evidence-completeness checks;
4. dependent quality/rubric evaluations;
5. independent fan-out evaluation and aggregation;
6. HITL only for the remaining human-owned ambiguity or required judgment;
7. resource/exclusive-lock admission and final activation fence;
8. direct successor/effect; then postcondition and settlement.

The ladder is a candidate default, not a universal order. Dependencies and the
owner's policy override cost optimization. Safe short-circuiting may stop
expensive later evaluation after a terminal mandatory denial, but it records
which members were not evaluated and must not report full coverage.

Priority never means authority. `priority: 100` cannot convert deny to allow,
skip a mandatory predecessor, reopen an expired approval, or break a lock.
Resource scheduling additionally needs fairness, maximum wait, cancellation,
deadlock prevention, and priority-inversion handling.

## Six-Mode And Agent-Architecture Mapping

| Structural mode | Typical gate placements                                                             | Default posture                                                |
| --------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| communication   | evidence release/redaction and explicit decision-request edge; no execution edge    | report/decision packet only                                    |
| investigation   | read-source/tool/privacy admission and evidence publication edge                    | read-only; unknown sensitive scope holds                       |
| single task     | pre-write/tool/effect, changed-scope, validation and delivery edges                 | inline for governed effects, report-only for new quality gates |
| loop            | ordered entry/exit, iteration, HITL resume, acceptance and transition edges         | exact revision-bound hold/resume                               |
| orchestration   | per-lane dispatch/WIP/capability, fan-in, integration and settlement edges          | local mandatory gates plus explicit composite aggregation      |
| session control | exact session/assignment/revision gate for pause, resume, cancel, transfer, archive | fail-closed or owner-held for mutation; observation separate   |

| Agent architecture        | Gate-set composition rule                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `pipeline`                | each stage-entry set admits only the next stage and freezes output-to-input refs                                   |
| `fan_out_fan_in`          | lane-local gates preserve candidate identity; fan-in declares `all_of`, qualifying partial policy, or owned quorum |
| `expert_pool`             | routing evidence and competence admission are separate from output acceptance and effect authority                 |
| `generator_validator`     | attempt-bound output is immutable; independent validator result controls only correction or the next edge          |
| `supervisor`              | worker/WIP/capability gates protect dispatch; worker completion still requires fan-in and acceptance               |
| `hierarchical_delegation` | subtree-local sets control bounded effects; parent consumes receipts without inheriting broader approval           |

The selected six-mode and agent architecture facts determine applicable
bindings; routing does not itself open a gate. Reassess applicability on
material objective, scope, effect, agent-pattern, or environment change.

## Candidate Contract Fragments

Use these report-only fragments before deciding whether new packages are
justified:

- `gateDefinition`: stable ID/revision, owner, subject, controlled target,
  evaluator, policy/rubric, applicability, outcome vocabulary and invalidation;
- `gateBinding`: one gate revision bound to a loop/component, mode, agent
  pattern, lifecycle edge, environment, risk/effect tier and authority ceiling;
- `gateSetDefinition`: members, DAG edges, composition, order fields, conflict
  rule, short-circuit/coverage, failure behavior and aggregate successor;
- `gateEvaluationReceipt`: exact candidate, member results, evidence,
  unavailable/unknown/not-evaluated facts and aggregate reasons;
- `gateAuthorityReceipt`: eligible owner/delegation and permitted effect;
- `gateActivationReceipt`: fence inputs and direct-successor attempt;
- `gatePostconditionReceipt`: observed effect, divergence, containment and
  settlement; and
- `gateExceptionRecord`: separate bounded exception or break-glass authority,
  scope, expiry, compensating controls, usage and review.

The envelope excludes prompt bodies, private reasoning, credentials, raw
transcripts, mutable runtime handles, and replayable human approvals from
tracked artifacts.

## Activation Fence And Receipt Separation

The last activation step is a fresh fence, not a reuse of the evaluation-time
snapshot. Re-read and compare:

- exact subject/candidate digest and expected base;
- gate-set, policy distribution/evaluation, and rubric revisions;
- evidence bundle, evaluator capability, authority and delegation;
- environment/capability assumptions, expiry/revocation and dependencies; and
- worktree, lifecycle, uncertain-effect, resource-lock and settlement state.

Material drift returns `held`, `closed`, `expired`, or `unavailable` under the
owning policy and creates a new evaluation revision. Keep four immutable
receipt classes: evaluation, authority, activation, and postcondition. An open
evaluation with no activation receipt means no successor was attempted. A
missing or failed postcondition means dependent successors remain held while
the partial effect is reconciled.

## Exceptions And Break-Glass

An exception is a separate typed record, not an `allow` reason hidden inside a
receipt. It binds the original gate/set, eligible exception authority, exact
scope/subject, rationale, compensating controls, permitted failure mode,
expiry/revocation, maximum/current usage, post-use review, and recurrence
fingerprint. Expired, exhausted, broadened, or drifted exceptions do not open
the target. Repeated fingerprints trigger policy review.

Break-glass is an emergency specialization with an accepted trigger, eligible
operator, narrow effect, time limit, stronger audit/redaction, containment and
rollback, immediate reconciliation, and mandatory owner review. It is never
the automatic fallback for timeout, missing evidence, or unavailable HITL.

## Admission Procedure

1. Resolve the controlled workflow edge/resource/effect, lifecycle owner,
   applicable gate-set revision, dependencies, composition, and authority.
2. Freeze the candidate/base and select exact policy/rubric revisions. Gather
   only admissible, fresh evidence.
3. Run prerequisite capability and instruction/effect admission. An adapter may
   evaluate only what it can observe reliably.
4. Evaluate in dependency order; use the declared evaluation/schedule order
   only where it preserves semantics. Record safe short-circuits as missing
   coverage, not pass.
5. Preserve `unknown`, `unavailable`, `not_applicable`, dissent and conflicts.
   Apply explicit failure behavior.
6. Route only eligible human-owned ambiguity to the typed HITL loop and bind
   the durable response to the exact pending member/candidate revision.
7. Aggregate the gate set and issue evaluation/authority receipts. Run the
   activation fence over all mutable inputs.
8. Open only the direct successor/resource/effect and record activation and
   postcondition separately.
9. Invalidate on material drift, expiry, revocation, evidence change, failed
   postcondition, or settlement divergence. Reconcile before retry.

## Harness Composition Boundary

| Component      | Owns                                                                                     | Must not claim                                                        |
| -------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `PreHook`      | observes/matches before an operation; may request gate evaluation or recommend hold/HITL | tool permission, approval, acceptance, or gate-open from hook success |
| `operation`    | performs the separately admitted bounded action                                          | that completion means acceptance or convergence                       |
| `PostHook`     | observes outcome and records evidence/reconciliation within scope                        | retroactive authorization or fabricated success                       |
| `check`        | produces evidence for named conditions                                                   | successor authority or aggregate disposition                          |
| `rubric`       | classifies evidence and aggregates owned criteria                                        | exception, approval, or acceptance                                    |
| `gate`         | controls one named edge/resource/effect using admitted evidence and authority            | capability expansion or unrelated lifecycle effects                   |
| `gate set`     | composes applicable gates with declared dependencies, ordering and aggregation           | policy by array order, majority-by-default, or pass-count shortcut    |
| `orchestrator` | schedules/waits/cancels and reconciles graph execution                                   | acceptance from transport or task completion                          |
| `HITL loop`    | obtains a typed human-owned decision                                                     | that silence or any human response permits progress                   |

## Promotion And Optimization Signals

Calibrate new gates and sets in report-only mode using:

- eligible invocation, applicability and evidence-coverage rate;
- member and aggregate open/closed/held/unknown/unavailable/not-applicable
  distribution;
- later-overturned result, escaped defect, false allow/block, and unauthorized
  successor count;
- dependency/order violation, ambiguous binding, stale receipt, drift fence,
  and policy conflict;
- evaluation, queue, human-decision, fan-in, lock, and
  evaluation-to-activation latency (`p50`/`p95`/`p99`/maximum);
- oldest held gate, gate-set critical-path share, not-evaluated members after
  short-circuit, and safe short-circuit savings;
- correction/retry, repeated fingerprint, exception/break-glass, expiry,
  recurrence, and post-use review;
- recovery, partial/uncertain effect, postcondition failure and settlement;
- accepted-outcome quality/cost with exact join coverage; and
- mode, agent-pattern, component, risk/effect-tier and impact cohort coverage.

A faster set is not better if it admits stale artifacts, shifts work to humans,
suppresses unknowns, increases correlated failure, or weakens recovery.
Consolidation, parallel evaluation, order changes and caching are optimization
hypotheses. Cache keys include candidate/base, gate-set/member, policy/rubric,
evidence, authority, environment, validity, resource and settlement revisions.

## Provider Cohort Observability Rubric

A real-provider claim needs an owner-approved reversible shadow environment;
the exact candidate, policy, rubric, evidence, authority, provider and
environment revisions; a specialized owner oracle; and joined timestamps from
binding and evaluation through activation, postcondition, readback, recovery,
and terminal reconciliation. Provider status alone is neither the oracle nor
proof of effect.

Collect these bounded facts by immutable reference:

- gate kind, set, dependency, order, priority, applicability and reason code;
- evaluation request/result and typed error, authority receipt and validity;
- logical operation id, physical attempt id, retry/idempotency key and resource
  lock lifecycle;
- queue, evaluation, activation and postcondition stage timestamps plus clock
  quality and censoring;
- effect attempt, partial/unknown effect, readback, containment, recovery and
  terminal settlement; and
- owner-oracle disposition, join coverage, missingness, provider/failure-mode
  stratum and sanitized aggregate reference.

Compute false allow and false block from separate oracle denominators. Report
successful and failed latency separately for queue/lock, evaluation,
activation, postcondition, and recovery using count, `p50`, `p95`, `p99`,
maximum, censoring, and clock quality. Also retain retry/duplicate rate,
terminal reconciliation rate, and complete oracle/lifecycle join coverage.
No join means no rate or recovery claim; an absent timestamp is not zero; a
fast error is not a successful low-latency result.

OpenTelemetry's signal and semantic-convention model supports separate traces,
metrics, logs, bounded attributes, operation duration, and consistent error
types. Its baggage guidance also warns that propagated values can reach third
parties and have no built-in integrity guarantee. Therefore participant,
operation, task, candidate, resource, and effect ids stay in managed trace
records; only bounded domain/gate/risk/result/provider-failure dimensions enter
aggregated metrics. Google SRE's latency, traffic, errors and saturation model
supports the balanced portfolio and explicit error-latency split, but local
oracle, authority, recovery and privacy semantics remain stricter.

## Sources And Provenance

| Source ID                                     | Authority        | Locator                                                                                                                                                                          | Revision or observation                 | Supports                                                                                                  | Limitations                                                                  |
| --------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `source:opentelemetry:signals-semconv`        | primary-external | [OpenTelemetry signals and semantic conventions](https://opentelemetry.io/docs/specs/semconv/)                                                                                   | semantic conventions 1.44.0, 2026-08-20 | traces/metrics/logs, consistent attributes and operation boundaries                                       | Standardization does not define the local gate oracle or authority.          |
| `source:opentelemetry:error-recording`        | primary-external | [OpenTelemetry recording errors](https://opentelemetry.io/docs/specs/semconv/general/recording-errors/)                                                                          | development guidance, 2026-08-20        | one duration metric spanning success/failure with consistent `error.type`                                 | Development status; check adapter stability before implementation.           |
| `source:opentelemetry:baggage`                | primary-external | [OpenTelemetry baggage](https://opentelemetry.io/docs/concepts/signals/baggage/)                                                                                                 | observed 2026-08-20                     | correlation capability and third-party propagation/integrity risks                                        | Baggage is not a safe identity, authorization, or secret carrier.            |
| `source:google:sre-golden-signals`            | primary-external | [Google SRE: Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/)                                                                        | observed 2026-08-20                     | latency, traffic, errors, saturation; success/error and tail-latency separation                           | Service model; local cohort joins and claim ceilings are added.              |
| `source:azure:approvals-checks`               | primary-external | [Azure Pipelines approvals and checks](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals)                                                               | observed 2026-08-19                     | ordered check categories, all-resource satisfaction, terminal denial, retry and exclusive lock            | Provider-specific pipeline semantics; local authority and schemas differ.    |
| `source:argo:phases-waves`                    | primary-external | [Argo CD sync phases and waves](https://argo-cd.readthedocs.io/en/latest/user-guide/sync-waves/)                                                                                 | observed 2026-08-19                     | phase/wave precedence and health-gated progressive order                                                  | Kubernetes deployment scope; not a generic loop authority model.             |
| `source:github:environments`                  | primary-external | [GitHub deployments and environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)                                           | observed 2026-08-19                     | protection rules, reviewers/self-review, branch limits, bypass policy and resource release after approval | Plan/repository features vary; GitHub state does not prove local settlement. |
| `source:github:protected-branches`            | primary-external | [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)      | observed 2026-08-19                     | strict checks, latest-base admission and merge queue                                                      | Source-control-specific.                                                     |
| `source:github:rulesets`                      | primary-external | [Available rules for GitHub rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets) | observed 2026-08-19                     | stale approval, latest-push approval, base and check constraints                                          | Provider-specific.                                                           |
| `source:slsa:verification`                    | primary-external | [SLSA: Verifying artifacts](https://slsa.dev/spec/v1.2/verifying-artifacts)                                                                                                      | SLSA v1.2, observed 2026-08-19          | subject digest, provenance, root of trust, builder and build-input verification                           | Supply-chain subject only.                                                   |
| `source:slsa:vsa`                             | primary-external | [SLSA Verification Summary Attestation](https://slsa.dev/spec/v1.2/verification_summary)                                                                                         | SLSA v1.2, observed 2026-08-19          | verifier/policy-bound verification evidence                                                               | Evidence is not effect authority.                                            |
| `source:kubernetes:admission`                 | primary-external | [Kubernetes dynamic admission control](https://kubernetes.io/docs/reference/access-authn-authz/extensible-admission-controllers/)                                                | observed 2026-08-19                     | mutation/validation order, idempotency and failure policy                                                 | Kubernetes-specific runtime behavior.                                        |
| `source:maf:workflows`                        | primary-external | [Microsoft Agent Framework overview](https://learn.microsoft.com/en-us/agent-framework/overview/)                                                                                | observed 2026-08-19; preview framework  | explicit workflow paths, type-safe routing, checkpointing and HITL                                        | Preview/provider-specific; examples are not local contracts.                 |
| `source:maf:hitl`                             | primary-external | [Microsoft Agent Framework workflow HITL](https://learn.microsoft.com/en-us/agent-framework/workflows/human-in-the-loop)                                                         | observed 2026-08-19; preview framework  | pending request checkpoint, re-emission and exact resume response                                         | Preview/provider-specific.                                                   |
| `source:temporal:durable-execution`           | primary-external | [Temporal workflow execution](https://docs.temporal.io/workflow-execution)                                                                                                       | observed 2026-08-19                     | durable waits, recovery, replay and event-history correlation                                             | Runtime mechanism, not policy or approval authority.                         |
| `source:mit:stpa`                             | primary-external | [MIT STPA books and handbooks](https://psas.scripts.mit.edu/home/books-and-handbooks/)                                                                                           | observed 2026-08-19                     | unsafe control timing, ordering, duration and feedback hazards                                            | Safety-analysis method; local mapping is an inference.                       |
| `source:nist:ai-rmf-core`                     | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                                                      | observed 2026-08-19                     | human oversight, context, impact and risk treatment                                                       | Voluntary framework.                                                         |
| `source:local:harness-hooks`                  | owner-document   | [Harness pre/post hook contract](../../loop-architecture/components/harness-engineering/references/harness-pre-post-hook-contract.md)                                            | current repository baseline             | hook lifecycle, recommendation and non-authority                                                          | Report-only contract.                                                        |
| `source:local:phase-acceptance`               | owner-document   | [Phase acceptance gate governance](../../gates/phase-acceptance/phase-acceptance-gate-governance.md)                                                                             | current repository baseline             | exact candidate acceptance and direct successor                                                           | Phase specialization.                                                        |
| `source:local:engineering-rubric`             | owner-document   | [Engineering decision rubric contract](../../agent-loop/assessment/engineering-evaluation/decision-rubric/contract.md)                                                           | current repository baseline             | criterion/evidence/aggregation separation                                                                 | Decision support only.                                                       |
| `source:local:six-mode-hitl`                  | owner-document   | [Six-mode HITL feedback contract](../../agent-loop/meta/six-mode-hitl-feedback/contract.md)                                                                                      | current repository baseline             | immutable candidate and typed human-gate decisions                                                        | Specialized to six-mode offline evaluation.                                  |
| `source:local:instruction-admission`          | owner-document   | [Instruction execution admission contract](../../agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md)                                             | current repository baseline             | instruction/effect admission                                                                              | Does not define every gate type.                                             |
| `source:local:loop-governance`                | owner-document   | [Loop Governance Management](../../agent-loop/management/loop-governance-management/governance.md)                                                                               | current repository baseline             | report-only first and activation boundary                                                                 | Provider-neutral governance; execution order remains Workflow-owned.         |
| `source:local:operational-observability`      | owner-document   | [Operational observability contract](../../agent-loop/observation/execution-supervision/operational-observability/contract.md)                                                   | current repository baseline             | report-only metrics and exact joins                                                                       | Observation cannot mutate lifecycle state.                                   |
| `source:local:assurance-control-transition`   | owner-document   | [Assurance and control transition contract](../../agent-loop/assessment/engineering-gate/assurance-control-transition/contract.md)                                               | current repository baseline             | review/governance/activation separation and control profiles                                              | Specialized assurance chain.                                                 |
| `source:local:assurance-authority-transition` | owner-document   | [Assurance authority transition contract](../../agent-loop/assessment/engineering-gate/assurance-authority-transition/contract.md)                                               | current repository baseline             | delegation and permitted-effect envelope                                                                  | Report-only and does not perform an effect.                                  |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `author-side official-source and local-contract contradiction review; independent publication reviewer pending`
- Method: `workflow-edge, ordering, gate-set, failure-path, stale-receipt, resource-fence, and authority-boundary mapping`
- Residual uncertainty: `accepted generic schema vocabulary, gate-set owner/package, provider adapters, calibrated priority/failure rules, representative cohorts, and hard-enforcement promotion remain future work`

## Transformation And Evaluation

Azure check categories and locks, Argo phases/waves and health, GitHub
environment/source-control protection, SLSA verification, Kubernetes admission,
Microsoft agent workflows/HITL, Temporal durability, STPA timing hazards, NIST
oversight, and local hooks/acceptance/assurance were normalized into a
provider-neutral gate pattern model. Provider transport, status names and
runtime APIs remain adapter-specific.

Evaluate allow, deny, not-applicable, stale, unavailable, exception,
break-glass, HITL, retry, dependency-cycle, priority inversion, fan-in race,
correlated evidence, first-wave unhealthy, lock contention, short-circuit
coverage, partial activation, postcondition failure, and uncertain-effect
scenarios across supported modes and agent patterns.

## Relationships

- `knowledge:source:harness-lifecycle-hook-models`
- `knowledge:operation:human-in-the-loop-decision-loop`
- `knowledge:architecture:multi-objective-engineering-optimization`
- `knowledge:governance:independent-assurance-control-activation`
- [Gate Hooks](../../gates/hooks/README.md)
- [Phase acceptance gate hook](../../gates/phase-acceptance/phase-acceptance-gate-governance.md)
- [Pre-route workflow resolution](../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
- [Tool capability resolution governance](../../agent-loop/execution-preparation/tool-capability-resolution/governance.md)

## Retrieval Cues

`gate`, `gate set`, `quality gate`, `harness gate`, `workflow edge`, `stage
entry`, `phase exit`, `admission`, `PreHook`, `PostHook`, `status check`,
`branch protection`, `provenance verification`, `fail open`, `fail closed`,
`human gate`, `direct successor`, `gate DAG`, `gate order`, `gate priority`,
`short circuit`, `fan in`, `progressive wave`, `resource fence`, `exclusive
lock`, `activation fence`, `exception`, `break glass`, `postcondition receipt`,
`six mode gate`, `agent architecture gate`.

## Unknowns And Conflicts

The repository has strong specialized gates and hooks but no single accepted
generic gate-set registry, binding schema, priority/fairness rule, or owner.
Provider systems disagree on unavailable, neutral, skipped, pending, stale and
retry semantics; adapters must preserve those facts instead of forcing an
early Boolean.

Fail-closed behavior reduces unsafe admission while creating availability and
recovery hazards. Parallel evaluation lowers latency while increasing
correlation, cancellation and partial-result complexity. Early short-circuiting
saves cost but reduces diagnostic coverage. Each policy owner must select and
periodically review these tradeoffs per gate set.

## Invalidation And Refresh

Refresh when loop governance, harness hooks, phase acceptance, HITL, rubric,
instruction/effect admission, source-control integration flow, SLSA,
Kubernetes admission, Azure/GitHub/Argo workflow behavior, Microsoft Agent
Framework, Temporal durability, or local assurance boundaries change. Re-
evaluate after a representative report-only gate-set cohort exists.

## Non-Authority Boundary

This page cannot create or resolve a gate, order a live workflow, change branch
or environment protection, acquire a lock/secret, approve a command, verify an
artifact, admit a deployment, replay a human decision, accept a phase, activate
hard enforcement, or open a successor.

## Change History

- 2026-08-19: Added the provider-neutral gate taxonomy, envelope, harness
  boundary, admission procedure, failure-policy model, and promotion signals.
- 2026-08-19: Added composite topology, activation fencing, four receipt
  classes, typed exceptions, break-glass separation, and partial-activation
  reconciliation criteria.
- 2026-08-19: Replaced boundary-routing material with engineering gate
  patterns: workflow placement, named gate sets, dependency/composition,
  ordering/priority separation, six-mode/agent-pattern binding, resource
  fences, durable HITL, progressive waves, and postcondition reconciliation.
- 2026-08-20: Added the report-only provider cohort event/join catalog,
  false-allow/block denominators, stage/tail latency, retry, lock, recovery and
  settlement rubric, plus privacy-safe OpenTelemetry projection rules.
