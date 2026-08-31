# Human-In-The-Loop Decision Governance

## Purpose

This document defines a provider-neutral Human-In-The-Loop (HITL) decision
loop as a special-purpose Loop inside `artifacts/loop-architecture`. The loop
collects one bounded human-owned decision, preserves its exact subject and
rubric, and returns a typed receipt to the operation that is waiting for it.

The person who participates in the interaction is modeled as a distinct
`human_agent` subject for message handoff. This interaction identity is not an
authority role. Request and response meaning are resolved by the
[Requirement Context Handoff Meta Loop](../../meta/requirement-context-handoff/contract.md)
and consumed only through the semantic-context-fidelity Gate; decision
eligibility and authority remain owned by this HITL contract and its external
authority evidence.

HITL is not a universal fallback, a provider approval dialog, or a way to make
an agent output authoritative. Its initial control strength is `report_only`.
A valid record does not contact a person, approve a candidate, activate a
successor, accept residual risk, or perform an effect by itself. Every report
keeps `authorityEffect: none`.

## Position In Loop Architecture

```text
eligible waiting operation
  -> technical-fact and authority readiness
  -> last-responsible-point activation
  -> purpose-specific human decision request
  -> exact individual/team user-support delivery binding for the human_agent
  -> request semantic-context Gate for exact human_agent
  -> accessible review and verification
  -> response semantic-context Gate for exact waiting subject
  -> typed decision or terminal no-decision result
  -> correction, appeal, expiry, or revocation handling
  -> exact decision receipt
  -> original owner re-evaluates the waiting operation
  -> post-outcome join remains pending, joined, not-applicable, or invalidated
```

The waiting operation owns the hold and its direct successor. The HITL loop
owns only the bounded request/decision lifecycle. A human decision receipt is
evidence for re-evaluation; it is not an activation receipt.

Keep three observations distinct: transport delivery says the request reached
an endpoint; semantic acknowledgement says the `human_agent` can consume one
exact resolved context digest; the human decision receipt states the bounded
decision result. Delivery or semantic acknowledgement is never approval,
acceptance, consent, selection, or exception.

Keep user-understanding context distinct as well. Individual context is
task-local declared preference or observed human response. Team context comes
from a team-owned policy, accepted convention, explicit team decision, or
shared engineering-environment observation. Team context requires a current
membership snapshot and Bounded Context; it preserves dissent and cannot be
generalized from one member. Neither context class appoints an authority owner.

## Decision Purposes

Keep these purposes distinct:

| Purpose           | Human-owned question                                                   | Typical terminal results                            | Must not be inferred as   |
| ----------------- | ---------------------------------------------------------------------- | --------------------------------------------------- | ------------------------- |
| `review`          | What findings or corrections does the reviewer provide?                | `reviewed`, `changes_requested`, `unable_to_review` | approval or acceptance    |
| `approval`        | May the declared action proceed within this authority envelope?        | `approved`, `denied`, `narrowed`                    | effect completion         |
| `acceptance`      | Is this exact candidate accepted for the declared scope?               | `accepted`, `rejected`, `accepted_with_limitations` | integration or deployment |
| `acknowledgement` | Has the person received and understood the declared information?       | `acknowledged`, `not_understood`, `declined`        | consent or approval       |
| `consent`         | Does the person consent to the declared collection or use?             | `consented`, `declined`, `withdrawn`, `narrowed`    | competence or authority   |
| `selection`       | Which eligible alternative reflects the person's intent or preference? | `selected`, `deferred`, `insufficient_information`  | policy exception          |
| `exception`       | Does an authorized owner grant the exact bounded exception?            | `granted`, `denied`, `narrowed`, `expired`          | permanent bypass          |

A request declares exactly one primary purpose. If one interaction needs
several purposes, each result remains separately typed, authorized, and
receipted.

## Human-Involvement Profiles

| Profile                 | Meaning                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------- |
| `human_required`        | the declared decision must come from an eligible human owner                            |
| `human_if_unresolved`   | automation may resolve technical facts, but remaining human-owned ambiguity routes here |
| `human_optional_review` | a non-blocking review may be offered without creating approval or acceptance            |
| `automation_allowed`    | policy permits an automated decision when all separately owned prerequisites pass       |
| `automation_prohibited` | neither a model nor a human response may make the prohibited capability or effect valid |

The profile does not appoint the human, widen authority, lower a rubric floor,
or choose an execution mode. `automation_prohibited` remains closed even when
a user asks to proceed.

## Activation At The Last Responsible Point

Activate the HITL loop only when all locally discoverable technical facts are
resolved and the answer can change a declared next decision. The activation
packet records:

- the exact candidate, policy, rubric, authority, effect, base, environment,
  and evidence revisions;
- the human-owned information gap and why it is not technically derivable;
- alternatives, consequences, counterevidence, uncertainty, and residual
  risk;
- the latest safe decision time, expiry, queue policy, and no-answer
  disposition;
- accessible interaction and verification requirements; and
- the exact waiting operation and direct resume target.

Do not activate HITL to rediscover Git state, checker output, provider status,
schema validity, worktree settlement, or another locally available fact. Do
not ask early merely because a later decision might be needed. Do not ask late
after the effect boundary has crossed.

## Rubric Binding

Every material request binds a purpose-specific engineering rubric definition,
profile, assessment subject, and evidence bundle. The rubric remains decision
support and preserves four criterion kinds:

- mandatory failures, required unknowns, and material conflicts cannot be
  compensated;
- qualifying floors must pass before alternatives are compared;
- comparative criteria may distinguish already eligible alternatives; and
- observational criteria inform learning only.

Decision usability adds criteria for comprehension, verification feasibility,
counterevidence visibility, reliance calibration, reviewer workload,
interaction accessibility, correction or appeal, and independence when the
purpose requires it. A total score cannot turn an unusable or ineligible
request into an informed decision.

The user-understanding rubric is evaluated when its evidence can still change
the next action: at projection admission, immediately before delivery, after
semantic acknowledgement, after response/correction alignment, and after the
outcome join. Unknown is not zero, thresholds are cohort-owned, individual and
team cohorts are reported separately, and no aggregate score can conceal a
mandatory failure.

## Request, Decision, And Resume Records

The reusable contract keeps three records distinct:

1. `humanDecisionRequest` binds the purpose, subject, rubric, owner,
   alternatives, effect, validity, privacy, and waiting operation;
2. `humanDecisionReceipt` records the typed result, exact bindings, evidence,
   decision time, limitations, correction lineage, and authority reference;
3. `humanDecisionResume` records only whether the original owner re-evaluated
   the still-current waiting operation.

Version 2 additionally records a `mode-user-support-delivery-binding`, request
and response semantic handoff receipts, checkpoint assessments, correction or
withdrawal references, team-context conflicts, and the post-outcome join. The
tracked evidence is refs and digests only; prompt, response, and transcript
bodies stay runtime-private.

The request and receipt store references and digests, not question bodies,
free-text answers, transcripts, credentials, private reasoning, local paths,
runtime handles, or replayable authority.

## Lifecycle And State

Use explicit states rather than a Boolean approval flag:

```text
ineligible
eligible -> pending -> presented -> decision_recorded -> re_evaluation_pending
                  \-> deferred
                  \-> declined
                  \-> timed_out
                  \-> cancelled
                  \-> expired
decision_recorded -> corrected | appealed | revoked | expired
```

Silence, timeout, transport success, UI dismissal, acknowledgement, or
agreement with a recommendation is never an affirmative decision. A stale
candidate, rubric, policy, authority, effect, environment, or validity window
invalidates the affected receipt and returns the original operation to a held
state.

## Role Separation

| Role                    | Owns                                                       | Must not own                             |
| ----------------------- | ---------------------------------------------------------- | ---------------------------------------- |
| request owner           | minimal complete decision packet and activation timing     | the human's decision                     |
| evidence owner          | factual sources, counterevidence, freshness, limitations   | authority or acceptance                  |
| rubric owner            | criteria, anchors, floors, applicability, aggregation rule | residual-risk decision                   |
| human decision owner    | the typed result within proven scope and authority         | fabricated evidence or prohibited effect |
| response curator        | content-safe projection, correction, withdrawal, expiry    | raw interaction publication              |
| waiting-operation owner | hold, re-evaluation, direct successor, recovery            | replaying a stale receipt                |
| acceptance/effect owner | separate acceptance or effect activation                   | inference from HITL completion           |

Reviewer competence and assurance authority remain owned by their existing
contracts. This governance references their receipts rather than duplicating
qualification, delegation, or control-transition schemas.

## Correction, Appeal, And Revocation

A factual correction does not require the human to defend a decision based on
wrong evidence. Rebuild the packet and invalidate the affected result. A
preference or intent correction supersedes the prior projection without
rewriting history. An appeal records its subject, eligible appeal owner,
grounds, evidence, and outcome separately. Consent withdrawal and exception
revocation stop future reuse and trigger the original owner's reconciliation.

## Privacy And Accessibility

- Collect the minimum human-owned information required for the declared
  purpose and impact.
- State collection purpose, use, retention, recourse, and expected effect
  before the decision.
- Provide an accessible alternative and a bounded defer or
  `insufficient_information` result.
- Do not infer identity-wide preference, competence, health, protected
  attribute, or authority from interaction behavior.
- Keep private interaction material outside tracked artifacts.

## Six-Mode And Pattern Mapping

Communication may offer optional clarification but must not open an effect
edge. Investigation may request a human-owned fact after technical discovery.
Single-task mode binds one pre-effect or delivery decision. Loop mode binds a
phase or iteration hold and exact resume. Orchestration binds lane/fan-in or
integration decisions without turning vote count into authority.
Session-control binds pause, resume, cancel, recovery, or archive to the exact
session revision.

The normal topology is `pipeline` with a bounded `generator_validator` cycle
for packet correction. A fan-out review remains separate from the one
authorized human decision and must preserve reviewer independence and dissent.

## Guardrails And Refusal

Stop or keep the original operation held when:

- purpose, subject, rubric, authority, effect, direct successor, or expiry is
  missing or conflicting;
- a prohibited capability or mandatory failure is being routed to a human for
  bypass;
- the packet hides material alternatives, counterevidence, uncertainty, or
  downstream effects;
- reviewer overload, accessibility failure, coercion, or misleading
  recommendation prevents an informed decision;
- a response is stale, replayed, broader than its request, or linked to a
  different candidate; or
- runtime integration would be claimed from a report-only record.

## Lifecycle And Promotion

The generic contract and operation begin `report_only`. Promotion requires
representative normal, reject, narrow, no-answer, correction, appeal,
accessibility, drift, and recovery cohorts; known false allow/block behavior;
provider-adapter parity; independent validation; owner acceptance; migration;
and rollback. HITL source acceptance, runtime adapter adoption, and hard gate
promotion are separate decisions.

## Related Contracts

- [Engineering Decision Rubric Contract](../../assessment/engineering-evaluation/decision-rubric/contract.md)
- [Human Decision Loop Contract](./contract.md)
- [Reviewer Competence Evaluation Contract](../../assessment/agent-review/reviewer-competence/contract.md)
- [Assurance Authority Transition Contract](../../assessment/engineering-gate/assurance-authority-transition/contract.md)
- [Workflow, Loop, And Agent Responsibility Governance](../../../loop-architecture/spec/workflow-loop-agent-responsibility-governance.md)
- [Engineering Gate Governance](../../../gates/spec/engineering-gate-governance.md)
- [Engineering Calibration And Independent Review Governance](../../assessment/engineering-calibration/engineering-calibration-and-review-governance.md)
