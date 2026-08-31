# Human-In-The-Loop Decision Loop Engineering

## Knowledge Identity

- Knowledge ID: `knowledge:operation:human-in-the-loop-decision-loop`
- Knowledge type: `procedure`
- Status: `draft`
- Scope: `bounded human review, approval, acceptance, selection, consent, and exception decisions in engineering loops`
- Owners: `agent-operation, engineering-governance, and human-decision owners`
- Tags: `HITL, human-review, approval, acceptance, rubric, decision-loop, appropriate-reliance, accessibility, resume, escalation`
- Last reviewed: `2026-08-20`
- Review cadence: `90 days or on authority, acceptance, prompt, or lifecycle contract change`
- Content revision: `hitl-decision-loop-research/v4`
- Reuse role: `portable decision taxonomy, human-involvement profile, activation criteria, decision-usability rubric, and evidence model`

## Summary

Treat human-in-the-loop (HITL) as a bounded decision loop, not as a generic
pause or a chat message. A caller enters the loop only when a named decision is
human-owned or when policy requires human judgment. The loop presents a
revision-bound candidate, a purpose-specific rubric, alternatives and
consequences, records one typed decision, and resumes only the successor that
the decision actually authorizes.

The loop is not meaningful merely because a human clicked a control. The human
must be able to understand the decision, inspect decisive evidence and
counterevidence, verify the recommendation within a reasonable burden, use an
accessible interaction, and correct or appeal a mistaken disposition. The
design goal is calibrated reliance rather than maximum agreement with the
automation.

Review, approval, and acceptance are different decisions. Review supplies
advice or classified findings. Approval prospectively authorizes a bounded
effect. Acceptance retrospectively disposes an exact candidate against stated
criteria. Acknowledgement proves receipt only. None may be inferred from a
human message, silence, task completion, or another decision type.

## Scope And Applicability

Apply this procedure when an engineering loop reaches user-owned intent,
product behavior, material tradeoffs, residual risk, irreversible or external
effects, policy exceptions, acceptance of an exact deliverable, or another
explicit human authority boundary. It also applies when an automated gate
routes an ambiguous or out-of-policy candidate to a human decision.

Do not use HITL merely because an agent is uncertain about discoverable facts,
ordinary reversible implementation details, or tool syntax. Resolve those with
bounded investigation, validation, or correction first. HITL does not grant a
tool capability, bypass an ownership boundary, or convert a report-only result
into runtime authority.

## Knowledge Claims

| Claim ID                                | Epistemic kind | Reusable roles                | Statement                                                                                                                                                                                                                                                                 | Confidence | Source refs                                                                                             |
| --------------------------------------- | -------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------- |
| `claim:hitl:typed-decisions`            | inference      | interface, constraint         | Review, approval, acceptance, acknowledgement, consent/selection, and exception are distinct decision types; substituting one for another creates an authority ambiguity.                                                                                                 | high       | `source:local:phase-acceptance`, `source:local:engineering-rubric`, `source:nist:ai-rmf-core`           |
| `claim:hitl:bounded-loop`               | procedure      | rule, procedure               | A reusable HITL operation should bind one decision purpose, candidate revision and digest, rubric revision, eligible decision owner, alternatives, deadline/expiry, decision receipt, and declared resume target.                                                         | high       | `source:local:six-mode-hitl`, `source:local:phase-acceptance`, `source:nist:ai-rmf-core`                |
| `claim:hitl:timely-activation`          | inference      | rule, risk                    | Activate HITL at the last responsible point before the human-owned decision affects execution: after sufficient evidence exists, before the governed effect or successor becomes dispatchable, and early enough to avoid wasted work.                                     | high       | `source:local:plan-efficiency`, `source:google:pair-feedback-control`, `source:nist:ai-rmf-core`        |
| `claim:hitl:rubric-fit`                 | procedure      | rule, interface               | The rubric must match the decision purpose and separate mandatory, qualifying, comparative, and observational criteria; a weighted score cannot compensate for a failed mandatory authority or safety criterion.                                                          | high       | `source:local:engineering-rubric`, `source:local:operating-model`                                       |
| `claim:hitl:meaningful-control`         | fact           | rationale, constraint         | Effective human oversight requires clearly assigned human-AI roles, processes for oversight and adjudicated feedback, and controls that communicate what feedback changes and when it is useful.                                                                          | high       | `source:nist:ai-rmf-core`, `source:google:pair-feedback-control`                                        |
| `claim:hitl:capability-authority-split` | fact           | constraint                    | Technical capability and the policy for when human approval is required are separate control layers; a prompt or approval request cannot expand the underlying capability boundary.                                                                                       | high       | `source:openai:codex-approvals`, `source:local:instruction-admission`                                   |
| `claim:hitl:immutable-candidate`        | procedure      | constraint, evidence          | Acceptance or approval remains valid only for the candidate, evidence, policy, and effect envelope actually reviewed; material change makes the prior decision stale.                                                                                                     | high       | `source:local:phase-acceptance`, `source:local:six-mode-hitl`                                           |
| `claim:hitl:no-silent-consent`          | inference      | constraint, risk              | Silence, timeout, message delivery, acknowledgement, prior approval, or agent interpretation must not be treated as a new affirmative human decision.                                                                                                                     | high       | `source:local:six-mode-hitl`, `source:nist:ai-rmf-core`                                                 |
| `claim:hitl:attention-is-bounded`       | inference      | rationale, risk, optimization | Human attention is a constrained queue: consolidate related questions, remove discoverable facts, expose the decision-critical delta, and measure wait/rework without pressuring the owner into approval.                                                                 | medium     | `source:local:plan-efficiency`, `source:google:pair-feedback-control`                                   |
| `claim:hitl:prompt-is-interface`        | procedure      | interface, constraint         | If a model composes the question or summary, the prompt and evaluator are revision-bound interfaces; private reasoning, transcripts, secrets, and replayable authority stay outside tracked artifacts.                                                                    | high       | `source:local:prompt-engineering`, `source:local:prompt-knowledge`                                      |
| `claim:hitl:appropriate-reliance`       | fact           | rationale, risk               | Human oversight should optimize appropriate reliance: both overreliance on an incorrect recommendation and underreliance on a correct recommendation are failures; explanations or source displays can increase reliance without making verification easier.              | high       | `source:microsoft:appropriate-reliance`, `source:nist:ai-rmf-human-interaction`                         |
| `claim:hitl:decision-usability`         | inference      | interface, constraint         | A decision packet is not ready merely because required fields exist; the eligible human must be able to comprehend the decision, locate counterevidence, verify material claims, understand consequences, and exercise correction or appeal within the declared workload. | high       | `source:nist:ai-rmf-human-interaction`, `source:nist:ai-rmf-measure`, `source:local:engineering-rubric` |
| `claim:hitl:human-is-not-bypass`        | inference      | constraint, risk              | A human decision cannot turn an automation-prohibited, capability-prohibited, or authority-prohibited effect into an allowed effect unless a separately owned exception contract explicitly permits that exact override.                                                  | high       | `source:local:instruction-admission`, `source:local:assurance-authority-transition`                     |
| `claim:hitl:competence-composition`     | procedure      | interface, evidence           | When the decision requires specialist review competence or independent assurance, the HITL loop should reference existing competence, eligibility, independence, and authority receipts rather than reproduce those schemas inside the human-decision envelope.           | high       | `source:local:reviewer-competence`, `source:local:assurance-control-transition`                         |

## Decision Taxonomy

| Decision type           | Question answered                                                 | Temporal relation | Permitted effect                                                 | Common invalid substitution                          |
| ----------------------- | ----------------------------------------------------------------- | ----------------- | ---------------------------------------------------------------- | ---------------------------------------------------- |
| `review`                | What findings or recommendations does the reviewer have?          | before/after      | Adds evidence; may request correction                            | Treating “looks good” as approval or acceptance      |
| `approval`              | May this bounded proposed effect proceed?                         | prospective       | Authorizes only the named effect envelope                        | Reusing approval after candidate/effect drift        |
| `acceptance`            | Does this exact completed candidate satisfy the acceptance basis? | retrospective     | Disposes the candidate and may satisfy a declared successor gate | Inferring acceptance from worker/test completion     |
| `acknowledgement`       | Was the information received and understood?                      | either            | Receipt only                                                     | Treating receipt or silence as consent               |
| `consent_or_selection`  | Which user-owned option or data use is chosen?                    | prospective       | Binds the explicit option and scope                              | Inventing a preference from defaults                 |
| `exception_or_override` | May a named policy exception be exercised by an eligible owner?   | prospective       | Bounded exception with expiry, rationale, compensating controls  | Letting a score or lower authority waive a hard rule |

## Human-Involvement Risk And Activation Profiles

Select a human-involvement profile separately from the decision type. The
profile says whether automation may decide; the decision type says what the
human is being asked to decide.

| Profile                 | Use when                                                                                        | Automation boundary                                                                                        |
| ----------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `human_required`        | policy, consent, owner intent, residual risk, irreversible effect, or acceptance is human-owned | automation may prepare evidence and a recommendation but cannot create the decision                        |
| `human_if_unresolved`   | deterministic evidence may decide ordinary cases but a material unknown or conflict remains     | automation proceeds only on an exact admissible result; unresolved cases enter one bounded HITL loop       |
| `human_optional_review` | the effect is already authorized and review supplies learning or correction                     | absence of review does not create a new approval and cannot hide a separately required gate                |
| `automation_allowed`    | authority is delegated, risk is bounded, evidence is sufficient, and correction is recoverable  | automation may decide only within the exact delegated envelope and remains subject to normal gates         |
| `automation_prohibited` | policy or capability forbids the effect regardless of recommendation                            | neither a score nor an ordinary HITL response opens the effect; only a separately authorized exception may |

Select the strongest applicable profile from the policy and effect evidence.
Do not escalate every uncertainty to `human_required`; unknown discoverable
facts remain engineering work. Do not downgrade `automation_prohibited` to
`human_required` as a convenience fallback.

## Activation Procedure

1. Classify the pending decision and name the authority owner. If the decision
   is discoverable or delegated, keep it in the engineering loop.
2. Prove readiness: the candidate, exact delta, evidence, unresolved conflicts,
   feasible alternatives, and consequences are sufficient for the human to
   decide. Do not ask the human to perform avoidable repository archaeology.
3. Select a purpose-specific rubric. Mandatory criteria are evaluated before
   qualifying or comparative criteria. Preserve `unknown` rather than forcing
   a pass/fail answer without evidence.
4. Freeze a decision envelope containing candidate ref/digest, decision type,
   rubric ref/revision, authority ref, requested effect, expiry, privacy class,
   and declared successor or resume point.
5. Present one concise decision packet: requested decision, recommendation and
   its uncertainty, mandatory failures/unknowns, alternatives, consequences,
   rollback, and allowed responses.
6. Record a typed receipt with actor/authority, decision, rationale or criterion
   findings, candidate and rubric refs, time, expiry, and limitations.
7. Re-read candidate, policy, authority, and environment. Resume only the
   declared successor whose entry conditions the typed decision satisfies.
8. On reject, narrow, expiry, cancellation, or drift, keep the governed effect
   closed and route to correction, replan, or a new decision envelope.

## Purpose-Specific Rubric Profile

Every HITL rubric should declare:

- `rubricId`, `revision`, `decisionType`, `candidateType`, and owner;
- criteria with stable IDs and kinds: `mandatory`, `qualifying`, `comparative`,
  or `observational`;
- evidence requirements, allowed results (`pass`, `fail`, `unknown`,
  `not_applicable`), and whether human judgment is required;
- aggregation semantics that preserve non-compensatory failures;
- allowed decisions and their downstream effect; and
- expiry, invalidation, exception, and appeal/correction behavior.

For material decisions, include these decision-usability criteria. Their
criterion kind is purpose-specific, but `decision_comprehension`,
`verification_feasibility`, `counterevidence_visibility`, and
`interaction_accessibility` must be mandatory when their failure would make
the human decision nominal rather than informed.

| Criterion ID                 | Question                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------- |
| `decision_comprehension`     | Can the owner state the requested decision, scope, alternatives, and consequence?           |
| `verification_feasibility`   | Can decisive claims be checked with the provided evidence and reasonable effort?            |
| `counterevidence_visibility` | Are mandatory failures, unknowns, disagreements, and contrary evidence visible?             |
| `reliance_calibration`       | Does the packet expose recommendation confidence and conditions under which it is wrong?    |
| `reviewer_workload`          | Is the time/context burden bounded, and is queue pressure disclosed without coercion?       |
| `interaction_accessibility`  | Can the eligible owner perceive, navigate, and respond through an accessible alternative?   |
| `appeal_or_correction`       | Is there a bounded way to correct facts, challenge the result, revoke, or supersede it?     |
| `decision_independence`      | Where required, are authorship, incentives, conflicts, and material correlations disclosed? |

Do not infer comprehension from acknowledgement or agreement. For a material
decision, preserve the owner's correction, disagreement, or limitation as a
first-class result rather than forcing it into approval/rejection.

Example decision rules:

- `approval`: all authority, safety, reversibility, and effect-envelope
  mandatory criteria pass; unresolved user-owned tradeoffs require explicit
  selection.
- `acceptance`: the exact candidate and evidence digest match; all mandatory
  acceptance criteria pass; qualifying shortfalls are explicitly accepted,
  narrowed, or rejected by the acceptance owner.
- `review`: findings may be `approve_recommendation`, `changes_requested`, or
  `no_opinion`, but remain evidence until a separate approval/acceptance owner
  issues the applicable decision.

## Representative Human Cohort Rubric

The claim “users understand the explanation and do not overrely” needs
behavioral evidence joined to an independent answer key. Perceived clarity or
trust is useful context but is not a correctness oracle. Collect the bounded
task and interface revision, explanation claims and limitations, whether
supporting and counterevidence were available, an initial decision and
confidence before advice, the recommendation and its oracle correctness, the
verification action/result, the final decision, correction or appeal, task
completion through the selected accessibility route, stage timestamps, and a
post-task workload assessment. Do not collect the raw prompt, transcript, or
private reasoning to compute these measures.

Use an outcome-graded reliance matrix:

| AI advice | Human final action | Interpretation          |
| --------- | ------------------ | ----------------------- |
| correct   | accept             | appropriate use         |
| correct   | reject             | underreliance candidate |
| incorrect | reject             | appropriate rejection   |
| incorrect | accept             | overreliance candidate  |

The matrix requires oracle coverage and should be stratified by task risk,
experience, explanation condition, accessibility route, and review load.
Unknown oracle, missing initial judgment, or a changed task/interface remains
outside the rate and visible in join coverage. A comprehension rubric separately
uses task-grounded questions scored `incorrect`, `partial`, `correct`, or
`unknown`; a fluent paraphrase is not proof of understanding.

Treat latency, accessibility, correction, and workload as a vector. Report
successful and failed stage latency separately with count, censoring, clock
quality, `p50`, `p95`, `p99`, and maximum. NASA-TLX supplies a validated
multi-dimensional workload method, but its administration instructions and
scales must be followed; a locally invented “workload score” must not be called
NASA-TLX. WCAG 2.2 supplies interface conformance criteria, while observed task
success supplies cohort evidence. Neither one substitutes for the other.

Rubric failures map to an experience action: simplify and ground the
explanation, put limitations and counterevidence before the approval action,
expose a verification path, obtain an independent initial judgment for higher
risk tasks, offer an accessible alternate route, narrow workload, or preserve
correction and appeal. Lower latency cannot compensate for overreliance,
inaccessibility, missing oracle, or failed recourse.

### Single-user self-pilot interpretation

One engineering user can exercise the same comprehension, reliance,
verification, correction, workload and latency vector for a fixed task and
interface revision. Separate sessions, counterbalanced presentation order,
holdout tasks and an oracle fixed before observation strengthen only the
within-person description. They do not cover user diversity, accessibility
strata or population behavior. The record must say `representative: false`
and keep provider/runtime observations unavailable.

Self-rated clarity, confidence or workload is context rather than a
correctness oracle. Likewise, the user's own study result cannot qualify the
same user as an independent reviewer. If raw or per-task observations could
identify the only participant, retain them in the managed source and expose at
most an independently reviewed reference, limitation and bounded result.

## Sources And Provenance

| Source ID                                     | Authority        | Locator                                                                                                                                                                  | Revision or observation                 | Supports                                                                                                 | Limitations                                                                    |
| --------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `source:nist:ai-rmf-core`                     | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                                              | observed 2026-08-19                     | oversight roles, feedback, governance, risk treatment                                                    | Voluntary framework; does not define this repository's decision records.       |
| `source:nist:ai-rmf-human-interaction`        | primary-external | [NIST AI RMF Appendix C: Human-AI Interaction](https://airc.nist.gov/airmf-resources/airmf/appendices/app-c-ai-risk-management-and-human-ai-interaction/)                | observed 2026-08-19                     | human roles, autonomy spectrum, cognitive bias, proficiency, diversity                                   | Voluntary framework; local decision-usability criteria are a composition.      |
| `source:nist:ai-rmf-measure`                  | primary-external | [NIST AI RMF Playbook: Measure](https://airc.nist.gov/airmf-resources/playbook/measure/)                                                                                 | observed 2026-08-19                     | oversight measurement, feedback, comparison and error response                                           | Playbook suggestions do not set local thresholds or authority.                 |
| `source:nist:ai-rmf-playbook-oversight`       | primary-external | [NIST AI RMF Playbook](https://airc.nist.gov/docs/AI_RMF_Playbook.pdf)                                                                                                   | observed 2026-08-20                     | test explanations with audiences; record overrides, complaints, adjudication, go/no-go and audit history | Voluntary suggestions; local rubrics and role authority remain project-owned.  |
| `source:research:verifiability-reliance`      | primary-external | [Fok, In search of verifiability](https://doi.org/10.1002/aaai.12182)                                                                                                    | peer-reviewed, 2024                     | explanations help appropriate reliance only when users can verify correctness; over/underreliance matrix | Research synthesis; local task oracle and thresholds still require validation. |
| `source:research:self-confidence-calibration` | primary-external | [Ma et al., CHI 2024](https://doi.org/10.1145/3613904.3642671)                                                                                                           | peer-reviewed CHI 2024                  | initial judgment, outcome-based reliance, self-confidence calibration                                    | Study mechanisms do not automatically generalize to this engineering context.  |
| `source:w3c:wcag-2-2`                         | primary-external | [Web Content Accessibility Guidelines 2.2](https://www.w3.org/TR/WCAG22/)                                                                                                | W3C Recommendation, accessed 2026-08-20 | accessible input, error support, names/roles/values and status messages                                  | Conformance does not prove cohort task success or decision correctness.        |
| `source:nasa:tlx`                             | primary-external | [NASA Task Load Index](https://www.nasa.gov/human-systems-integration-division/nasa-task-load-index-tlx/)                                                                | official NASA page, accessed 2026-08-20 | mental, physical, temporal demand, performance, effort and frustration                                   | Subjective workload; use the manual and do not infer correctness from score.   |
| `source:google:pair-feedback-control`         | primary-external | [PAIR Guidebook: Feedback and control](https://pair.withgoogle.com/guidebook-v2/chapter/feedback-controls/)                                                              | observed 2026-08-19                     | meaningful timing, feedback value, automation/control balance                                            | Product-design guidance; local authority semantics are an inference.           |
| `source:microsoft:appropriate-reliance`       | primary-external | [Appropriate Reliance: Lessons Learned](https://www.microsoft.com/en-us/research/wp-content/uploads/2025/03/Appropriate-Reliance-Lessons-Learned-Published-2025-3-3.pdf) | observed 2026-08-19                     | over/underreliance, verification burden, explanation limitations                                         | Research synthesis; does not define local policy or decision authority.        |
| `source:openai:codex-approvals`               | primary-external | [Codex agent approvals and security](https://learn.chatgpt.com/docs/agent-approvals-security)                                                                            | observed 2026-08-19                     | sandbox capability and approval-policy separation                                                        | Codex-specific; does not define local acceptance or rubric semantics.          |
| `source:local:six-mode-hitl`                  | owner-document   | [Six-mode HITL feedback contract](../../agent-loop/meta/six-mode-hitl-feedback/contract.md)                                                             | current repository baseline             | immutable candidate, human gates, privacy, correction                                                    | Specialized to six-mode offline evaluation.                                    |
| `source:local:phase-acceptance`               | owner-document   | [Phase acceptance gate governance](../../gates/phase-acceptance/phase-acceptance-gate-governance.md)                                                                     | current repository baseline             | exact acceptance, successor closure, stale decisions                                                     | Governs phase acceptance rather than all human decisions.                      |
| `source:local:engineering-rubric`             | owner-document   | [Engineering decision rubric contract](../../agent-loop/assessment/engineering-evaluation/decision-rubric/contract.md)                                                   | current repository baseline             | criterion kinds, evidence, aggregation                                                                   | A rubric supplies decision support and does not grant authority.               |
| `source:local:operating-model`                | owner-document   | [Engineering operating model](../../../docs/architecture/engineering-operating-model.md)                                                                                 | current repository baseline             | non-compensatory tiers and human-owned thresholds                                                        | Decision support, not runtime or acceptance authority.                         |
| `source:local:plan-efficiency`                | owner-document   | [Plan execution efficiency governance](../../agent-loop/document/plan-execution-readiness/plan-execution-efficiency-governance.md)                                                             | current repository baseline             | consolidated human request, last responsible point, bounded resume                                       | Does not define a generic HITL record.                                         |
| `source:local:instruction-admission`          | owner-document   | [Instruction execution admission contract](../../agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md)                                           | current repository baseline             | instruction/authority and effect admission separation                                                    | Applies to instruction admission, not every engineering decision.              |
| `source:local:reviewer-competence`            | owner-document   | [Reviewer competence evaluation contract](../../agent-loop/assessment/agent-review/reviewer-competence/contract.md)                                             | current repository baseline             | scope-aware competence, freshness, correlation and non-authority                                         | Applies when reviewer competence is required; not every user preference.       |
| `source:local:assurance-control-transition`   | owner-document   | [Assurance and control transition contract](../../agent-loop/assessment/engineering-gate/assurance-control-transition/contract.md)                                             | current repository baseline             | independent review, governance envelope and activation separation                                        | Specialized assurance chain; HITL references it rather than duplicating it.    |
| `source:local:assurance-authority-transition` | owner-document   | [Assurance authority transition contract](../../agent-loop/assessment/engineering-gate/assurance-authority-transition/contract.md)                                             | current repository baseline             | authority delegation, effect envelope and ordered assurance gates                                        | Report-only successor contract; it does not authenticate a human response.     |
| `source:local:prompt-engineering`             | owner-document   | [Prompt engineering contract](../../agent-loop/execution-preparation/prompt-assistance/README.md)                                                                     | current repository baseline             | revision-bound prompt interface and tracked-artifact boundary                                            | Runtime integration remains separately governed.                               |
| `source:local:prompt-knowledge`               | owner-document   | [Prompt design and quality engineering](../ai/prompt-design-and-quality-engineering.md)                                                                                  | current repository baseline             | evaluation and private prompt/reasoning boundaries                                                       | Knowledge input only.                                                          |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `author-side primary-source and local-contract contradiction review; independent publication reviewer pending`
- Method: `official-source comparison, local authority-boundary mapping, terminology contradiction review`
- Residual uncertainty: `generic runtime record shape, profile-selection policy, decision-usability thresholds, accessibility adapter evidence, and representative reliance cohorts remain to be implemented and independently validated`

## Transformation And Evaluation

External “human oversight,” “feedback,” and “approval” language was normalized
into the local lifecycle distinction among review, prospective approval, and
retrospective acceptance. That mapping is intentionally stricter than the
external sources and is derived from local acceptance and authority contracts.

Evaluate a HITL implementation on decision correctness, overreliance,
underreliance, verification success, stale-decision rate, avoidable-question
rate, correction/appeal rate, accessibility failures, unauthorized resumes,
and accepted-outcome quality. Report decision and queue time as a distribution
(`p50`, `p95`, `p99`, maximum, and oldest pending decision) together with queue
depth and reviewer workload. A lower wait time is not an improvement when it
increases coerced, ambiguous, inaccessible, or stale decisions.

## Relationships

- `knowledge:architecture:engineering-decision-rubrics-reuse`
- `knowledge:operation:ai-execution-mode-operation`
- `knowledge:operation:agent-workflow-pattern-selection-evaluation`
- `knowledge:operation:agentic-engineering-gates-harness-admission`
- [Six-mode HITL feedback operation](../../agent-loop/meta/six-mode-hitl-feedback/six-mode-hitl-feedback-governance-structure.md)
- [Pre-route workflow resolution](../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)

## Retrieval Cues

`HITL`, `human in the loop`, `user review`, `approval`, `acceptance`, `consent`,
`ask_human`, `human gate`, `rubric`, `decision receipt`, `resume after answer`,
`stale approval`, `last responsible point`, `manual override`.

## Unknowns And Conflicts

The existing six-mode HITL operation is a strong specialization, but the
repository has no generic canonical HITL owner spanning all engineering
decisions. Generic reuse must not weaken the specialized privacy, immutability,
or independent evaluation rules.

Organizations use “approval,” “review,” and “acceptance” inconsistently. This
page chooses strict local meanings; adapters must preserve source terminology
and map it explicitly rather than silently claiming equivalence.

## Invalidation And Refresh

Refresh when local authority, phase acceptance, engineering rubric, instruction
admission, prompt, six-mode HITL, or harness gate contracts change; when Codex
approval behavior changes; or after a representative cohort exposes ambiguous,
stale, or avoidable human decisions.

## Non-Authority Boundary

This page cannot request, record, infer, or replay a human decision; authorize a
tool or external effect; accept a candidate; waive policy; open a gate; resume a
phase; or activate a runtime HITL implementation.

## Change History

- 2026-08-19: Added the generic HITL decision taxonomy, activation procedure,
  rubric profile, evidence model, and authority boundary.
- 2026-08-19: Added human-involvement profiles, appropriate-reliance and
  decision-usability criteria, accessibility/correction requirements, and
  explicit reuse of reviewer competence and assurance transition contracts.
- 2026-08-20: Added a representative human-cohort collection record,
  outcome-graded reliance and comprehension rubrics, oracle/join rules,
  accessibility, workload, tail-latency, and UX remediation mappings.
- 2026-08-20: Added the single-user self-pilot interpretation with fixed-task,
  counterbalanced, holdout and pre-fixed-oracle limits and no independent-review
  substitution.
