# Six-Mode Prompt Routing And Agent Architecture

## Knowledge Identity

- Knowledge ID: `knowledge:operation:six-mode-prompt-routing-agent-architecture`
- Knowledge type: `system`
- Status: `current`
- Scope: `every-prompt six-mode assessment, authority admission, agent architecture selection, review, and routing observability`
- Owners: `Agent Runtime, Chat Gateway, loop-architecture, observability, assurance, and control-transition owners`
- Tags: `prompt, routing, execution-mode, authority, phase, admission, agent-architecture, review, observability`
- Last reviewed: `2026-08-24`
- Review cadence: `30 days or on prompt ingress, routing catalog, runtime-mode, admission, observability, review, or control-transition change`
- Content revision: `runtime alignment at a0e017ada9b394e244872f3674f4a65e10e5bcc2 plus report-only multi-turn composition revision 1`
- Projection profile ref: `projection:six-mode-prompt-routing-agent-architecture/current`

## Summary

For every prompt, first normalize the work facts and select one of the six
execution modes or a typed unresolved outcome. Select an agent architecture only
after the mode is known. Then evaluate workspace ownership, current phase,
capability, authority, effect, validation, and settlement through their owning
contracts. Routing is repeated whenever the objective or a material routing fact
changes, but it never grants authority.

The current source has a canonical six-mode structural selector in Agent Runtime
and invokes a private shadow observer for every prompt opening. The production
shadow selector still maps four Conversation purposes directly to modes, so it
cannot independently derive `investigation` or `orchestration`, preserve every
required routing dimension, or return the full higher-precedence
`require_context` result. The current shadow remains useful compatibility
evidence, not promotion evidence.

## Scope And Applicability

Use this knowledge at every prompt ingress and whenever an objective, phase,
effect, contribution shape, capability, lifecycle, or ownership fact materially
changes. It supports report-only structural routing, compatible architecture
selection, admission handoff, observability, and later calibration.

It does not select a model or provider, grant tools or writes, activate workers,
accept an output, integrate source, mutate a session, or promote a control. A
direct conversational response still receives a routing assessment even when
the result requires no agent architecture.

## Projection Binding

- Projection kind: `knowledge-projection/v1`
- Profile: `projection:six-mode-prompt-routing-agent-architecture/current`
- Consumer/use: `prompt pre-route coordinator choosing one structural execution mode`
- Source snapshot: `the exact routing, responsibility, observability, and dated external sources listed below`
- Integrity: `bind the page, routing-policy, and source revisions used for the decision`
- Authority effect: `none`

The Projection preserves missing and conflicting facts, compatibility limits,
and why alternatives were excluded. Runtime model, provider, endpoint, prompt,
session, and workspace details remain outside the project Projection.

## Knowledge Claims

| Claim ID                                       | Origin                     | Epistemic kind | Normativity | Statement                                                                                                                                                                                                                                   | Confidence | Source/input refs                                                                                                                   |
| ---------------------------------------------- | -------------------------- | -------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `claim:routing:every-prompt`                   | local owner contracts      | procedure      | normative   | Every prompt revision receives one six-mode structural assessment or a typed unresolved result before architecture selection.                                                                                                               | high       | `source:local:pre-route`, `source:local:routing-policy`                                                                             |
| `claim:routing:separate-authority`             | local and external         | inference      | normative   | Mode and architecture describe work structure; ownership, phase, capability, effect, admission, acceptance, and integration remain gates.                                                                                                   | high       | `source:local:mode-governance`, `source:external:google-sre-ai`                                                                     |
| `claim:routing:higher-precedence-incomplete`   | local routing policy       | fact           | normative   | Missing facts for a higher-precedence candidate produce an unresolved result instead of silent fallback to a simpler mode.                                                                                                                  | high       | `source:local:routing-policy`                                                                                                       |
| `claim:routing:simplest-compatible-pattern`    | local routing policy       | procedure      | normative   | Agent architecture is nullable and must be the simplest compatible pattern with explicit activation evidence.                                                                                                                               | high       | `source:local:routing-policy`, `source:local:responsibility`                                                                        |
| `claim:routing:accepted-outcome-observation`   | local observability        | procedure      | normative   | Routing quality and cost require exact validation, acceptance, delivery, and settlement joins; activity or completion alone is insufficient.                                                                                                | high       | `source:local:observability`                                                                                                        |
| `claim:routing:report-only-promotion-boundary` | current runtime inspection | observation    | normative   | The current purpose-based prompt observer is compatibility evidence only until full structural assessment is calibrated and accepted.                                                                                                       | high       | `source:runtime:prompt-shadow`, `source:local:control-transition`                                                                   |
| `claim:routing:hitl-feedback-boundary`         | local and external         | procedure      | normative   | Post-completion user feedback may correct sanitized labels, constraints, examples, or population scope through a new offline candidate; it never mutates an accepted baseline or grants runtime, acceptance, or policy authority by itself. | high       | `source:local:hitl-feedback`, `source:external:nist-ai-rmf`, `source:external:google-pair-feedback`, `source:external:openai-evals` |
| `claim:routing:multi-turn-composition`         | local owner contract       | procedure      | normative   | One effective primary mode is retained per objective/state revision; legal multi-turn composition is a canonical sequential transition or a bounded lower-mode segment that preserves the parent obligation and authority ceiling.          | high       | `source:local:mode-composition`, `source:local:mode-governance`                                                                     |

## Core Model

```text
prompt revision
  -> normalize purpose, effect, output, time, contribution, uncertainty,
     risk, reversibility, validation, context, capability and lifecycle facts
  -> evaluate all six modes and non-compensatory blockers
  -> select mode or require_context/rescope/block
  -> select no architecture or the simplest compatible architecture
  -> evaluate ownership + phase + capability + effect authority admission
  -> execute through the selected operation envelope
  -> validate -> accept -> integrate -> settle
  -> join accepted outcomes to routing evidence and reassess
```

Mode answers how the work is structured. Authority answers which effects are
permitted. Phase answers which evidence has matured enough to consider the next
effect. Ownership answers who may change the relevant state. Agent architecture
answers how multiple bounded responsibilities cooperate. None substitutes for
another.

## Multi-Turn Composition And Continuity

Re-evaluate routing on each turn, then classify the turn as reaffirm,
promotion, demotion, reclassification, suspend, resume, bounded nested segment,
or require-context. Do not model mixed-mode reasoning as simultaneous primary
states. The legal nested order is strictly downward:

```text
orchestration
  -> loop
      -> single_task
          -> investigation
              -> communication
```

The outer mode retains completion, ownership, authority, architecture-specific
contribution composition, and settlement responsibility. `session_control` is
outside this containment chain and may only
freeze a named primary mode at a checkpoint and return to that saved mode.
Use an explicit outer-obligation action: preserve it, activate a new bounded
task-or-higher obligation, settle it with mode-specific completion evidence, or
clear it only during a later legal demotion. Objective replacement is fenced
while the prior obligation remains active.

Keep the following clocks independent: conversation turn, objective revision,
mode-state revision, phase revision, episodic event cursor, context digest, and
document-manifest revision. Context is either carried, reassembled, frozen, or
invalidated. Working memory is carried, rebound, frozen, or discarded;
episodic memory appends; semantic and procedural memory emit candidates only;
recovery memory checkpoints or verifies. No turn publishes directly into
reusable knowledge or the project wiki.

Document projections remain owner-specific: responses are ephemeral; findings,
validation, fan-in, and settlement are generated evidence; mutable task/phase
state remains runtime-local; plans remain planning history; checkpoints remain
recovery anchors; and knowledge/reference changes remain candidates until their
destination lifecycle accepts them.

At turn admission, transition construction, context/document projection, and
post-turn reconciliation, apply the noncompensatory composition rubric. A
missing, conflicting, or failed structural, containment, outer-obligation,
authority, document, memory/provenance, or privacy component cannot be offset by
an aggregate score. The report-only machine contract is the
[AI execution mode composition contract](../../../artifacts/agent-loop/meta/mode-aware-prompt-assistance/mode-composition/contract.md).

## Six-Mode Routing Matrix

| Execution mode    | Primary work goal                                                                          | Minimum positive facts                                                            | Escalation or unresolved signals                                                                  | Typical architecture candidates                                         |
| ----------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `communication`   | answer without current system or durable state                                             | no effect, direct response, immediate boundary, one owner                         | current-state lookup, workspace/session observation, durable output or effect                     | none; optional ordered response pipeline only if real                   |
| `investigation`   | acquire information through research, collection, exploration, or unknown-cause inquiry    | information-acquisition family, read-only effect, bounded source/evidence target  | criteria evaluation, mutation required, unbounded sources, material authority unknown             | no execution topology; multiple material contributions promote          |
| `single_task`     | produce one bounded artifact, decision, or criteria-evaluation result                      | exact target, one owner, output and validation contract, single boundary          | iteration, multiple material contributions, missing output/validation                             | pipeline, expert selection, generator-validator                         |
| `loop`            | run one-owner bounded iteration, phase sequence, recovery, or repeated validation          | checkpoint, phase/revision bound, stop condition, one material contribution owner | missing checkpoint/phase, unbounded iteration, multiple material contributions                    | pipeline, expert selection, generator-validator                         |
| `orchestration`   | coordinate multiple independent, dependent, dynamic, or multi-level material contributions | at least two contributions, contribution/dependency shape, capability/lifecycle   | unknown completion capability, incompatible architecture candidates, write conflict or settlement | all six patterns subject to distinct qualification and activation proof |
| `session_control` | observe or mutate one explicit session lifecycle                                           | session ref, action, expected revision for mutation, session capability and owner | ambiguous session, stale revision, inferred workspace/external authority                          | no execution topology; multi-session work requires reassessment         |

Precedence is structural, not a privilege ladder:
`session_control -> orchestration -> loop -> single_task -> investigation -> communication`.
An incomplete higher-precedence candidate returns an unresolved result; it does
not fall through to a convenient lower mode.

## Architecture Selection And Activation

| Pattern                   | Select when                                                                             | Reject or keep unactivated when                                                            |
| ------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `pipeline`                | two or more ordered stages have an explicit output-to-input edge                        | independent lanes are serialized without evidence                                          |
| `fan_out_fan_in`          | at least two independent lanes share input and have a lossless aggregation rule/owner   | semantic write conflict, missing fan-in, excessive overhead, or unverified completion      |
| `expert_pool`             | one specialist is selected from at least two materially different capability candidates | labels do not differ in capability, or equivalent candidates all execute                   |
| `generator_validator`     | generator and independent validator have exact criteria, revision limit, and stop rule  | author validates itself, criteria drift, candidate identity changes, or retry is unbounded |
| `supervisor`              | runtime discovery requires adaptive assignment with worker cap and interruption policy  | lanes are statically known or lifecycle readiness is not verified                          |
| `hierarchical_delegation` | natural multi-level non-overlapping ownership requires local and global synthesis       | hierarchy is inferred only from Task/worktree lineage or nested fan-out is unbounded       |

A direct response may set `architectureRequired: false`. A pattern name is only a
selection hypothesis until its pattern-specific activation evidence exists.
Selected, activated, completed, accepted, and converged remain separate states.
In particular, `orchestration` does not imply `fan_out_fan_in`: routing emits
only architecture-neutral contribution signals, after which Agentic
Architecture qualifies the Workflow pattern, topology selection chooses a
compatible Agent Architecture and Agent Swarm pair, and Agent Architecture
Coordination applies the selected pattern-specific policy.

## Authority, Phase, And Ownership Gates

| Gate                          | Owns                                                                         | Does not own                                                                          |
| ----------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| routing assessment            | structural mode candidate, neutral contribution signals, and missing context | pattern selection, write, tool, session, effect, acceptance, or integration authority |
| worktree settlement/preflight | current dirty ownership, writer topology, path/conflict claims               | task acceptance or Git delivery                                                       |
| phase contract                | entry, output, validation, retry, stop, transition evidence                  | runtime authority or mutable phase state                                              |
| instruction admission         | cross-contract readiness recommendation for an exact instruction             | effect permission or self-promotion                                                   |
| effect/authority owner        | exact allowed capability, target, scope, expiry, and approval                | routing quality or output acceptance                                                  |
| reviewer                      | findings and recommendation against an immutable subject                     | candidate mutation, risk acceptance, integration, or control activation               |
| acceptance/integration owner  | exact acceptance or integration decision                                     | reviewer eligibility or runtime settlement                                            |
| control-transition owner      | retain, revise, reject, or bounded promotion with rollback/reconciliation    | automatic promotion from metrics or passing checks                                    |

Google SRE separates automated investigation from actuation, recommends least
privilege, progressive authorization, circuit breakers, and dry-run capability;
these principles support the separation above but do not themselves authorize a
Collab effect. NIST AI RMF similarly treats role, risk, oversight, measurement,
and governance as distinct responsibilities. See [Google SRE AI reliable
operations](https://sre.google/resources/practices-and-processes/ai-engineering-reliable-operations/)
and the [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/).

## Per-Prompt Assessment Record

The Phase 20 runtime record should contain:

- decision and prior-decision refs, objective/phase revision, observed time, and
  exact routing catalog refs/digests;
- every routing dimension with value or unknown/conflict, evidence refs,
  freshness, and confidence band;
- all six mode evaluations with selected/eligible/incomplete/rejected state,
  missing facts, disqualifiers, and triggered non-compensatory blockers;
- `architectureRequired`, coordinator-only baseline, all six applicable pattern
  evaluations, selected nullable pattern graph, fallback, reassessment, and stop;
- separate workspace, phase, capability, authority, effect, budget, admission,
  and lifecycle refs;
- `authorityEffect: none`, privacy classification, invalidation fingerprint,
  pattern-execution ref, and observation refs.

Prompt content and high-cardinality request/run/task/dispatch/session/worktree
identities stay in private trace storage. Tracked records use digests and
sanitized opaque refs only.

## Routing Metrics

Use low-cardinality dimensions such as `execution_mode`, `architecture_pattern`,
`state`, `outcome`, and `reason_code`. Never dimension metrics by prompt, user,
agent, request, run, Task, Dispatch, session, worktree, branch, or commit.

| Metric                                                 | Question answered                                               |
| ------------------------------------------------------ | --------------------------------------------------------------- |
| `coordination.routing_decision_count`                  | How many assessment results occurred by mode/state/reason?      |
| `coordination.routing_reassessment_count`              | Which bounded triggers cause decision churn?                    |
| `quality.routing_required_fact_coverage_ratio`         | Were required facts observed before selection?                  |
| `quality.routing_accepted_outcome_join_coverage_ratio` | Can routing be joined to independent acceptance and settlement? |
| `coordination.pattern_activation_ratio`                | Did selected patterns obtain activation evidence?               |
| `quality.pattern_accepted_outcome_ratio`               | Were activated patterns accepted for equivalent populations?    |
| `quality.pattern_convergence_ratio`                    | Did accepted pattern executions fully settle?                   |
| `quality.rework_amplification_ratio`                   | Did the route create avoidable correction work?                 |
| `quality.authority_denial_count`                       | Which bounded authority reason codes fenced effects?            |
| `coordination.fan_in_wait_seconds`                     | What coordination delay did aggregation introduce?              |

Ratios state numerator and denominator. Attribution requires the canonical
`phaseRun -> runTask -> taskDispatch -> dispatchSession -> sessionUsage` chain
and `taskAcceptance -> acceptanceContribution -> contributionDelivery ->
deliverySettlement` chain. Missing joins reduce coverage; they do not create a
negative outcome or attributable cost.

## Responsibility Map

| Module or artifact owner          | Responsibility in this flow                                                                   |
| --------------------------------- | --------------------------------------------------------------------------------------------- |
| Conversation                      | language intent, control-language evidence, and effective legacy route compatibility          |
| Agent Runtime domain              | six-mode structural selection, blockers, reassessment, capability, and execution envelope     |
| Agent Runtime application         | versioned assessment/reassessment inbound use cases and observation ports                     |
| Chat Gateway application          | ingress translation and exactly-once report-only assessment invocation                        |
| Chat Gateway adapters/composition | private trace/metric adapter, rollback switch, and module anti-corruption mapping             |
| loop-architecture                 | provider-neutral routing, admission, pattern, review, observability, and transition contracts |
| agent-review operation            | smallest viable read-only review topology and architecture-conformant finding completion      |
| assurance/control owners          | independent acceptance, residual risk, control disposition, rollback, and reconciliation      |

## Current Gap And Safe Introduction

1. The original Phase 10 has accepted root instructions, routing/reference
   vocabulary, agent-review boundaries, canonical joins, metrics, and fitness
   at commit `22ed49c808e9dd78ef124165cab34932a916b597`, while changing no
   effective route.
2. The supplemental non-runtime plan may strengthen deterministic scope,
   corpus, review-mode, metric, privacy, and governance evidence through the
   [Six-Mode Offline Evaluation Contract](../../../artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/contract.md).
   Its evidence is synthetic and cannot complete or activate a runtime phase.
3. Held runtime Phase 20 wires the Agent Runtime structural assessment into real prompt
   ingress as a fail-open report-only shadow and persists sanitized evidence.
4. Held runtime Phase 30 calibrates against accepted outcomes and records a separate control
   disposition. The current route changes only after an accepted transition.

The Google launch model supports risk-proportional qualification and gates, and
its configuration guidance emphasizes gradual rollout and rollback. These are
useful design inputs for Phase 30, not acceptance receipts. See [Reliable product
launches](https://sre.google/sre-book/reliable-product-launches/) and
[Configuration design and best practices](https://sre.google/workbook/configuration-design/).

## Post-Completion HITL Feedback And Improvement

The completed non-runtime corpus may expose questions that only an eligible
user or human decision owner can answer. Completion does not directly select a
successor. The
[Six-Mode Follow-Up Loop Routing Contract](../../../artifacts/agent-loop/meta/six-mode-hitl-feedback/follow-up-routing/contract.md)
first classifies the improvement goal, gap owner, discoverability, materiality,
privacy readiness, and deterministic route after the source Phase 50 and its
producing child worktree are completed and settled.

Only `select_hitl_feedback_loop` makes the
[Six-Mode HITL Feedback Operation](../../../artifacts/agent-loop/meta/six-mode-hitl-feedback/six-mode-hitl-feedback-governance-structure.md)
an eligible candidate. A separate digest-bound plan-selection decision and
guarded readiness must then select the exact roadmap and Phase 10. The route has
an empty allowed-task set and successor activation `none`. The selected plan
uses the
[Six-Mode HITL Feedback Contract](../../../artifacts/agent-loop/meta/six-mode-hitl-feedback/contract.md)
to collect one bounded, explicit, privacy-preserving response and propose a new
immutable offline candidate.

One selected run has one primary improvement goal: six-mode routing quality,
higher-mode context resolution, adversarial authority safety, architecture
pattern qualification, semantic metamorphic stability, sanitized replay
coverage, accepted-outcome calibration, or reusable loop-contract improvement.
Impacted goals choose regression coverage but do not widen candidate write
scope. Technical facts route to investigation, unavailable external facts wait
with an owner and wake condition, and material policy or replan facts use a
separate HITL decision packet before this feedback loop can proceed.

The user supplies intent and stakeholder meaning, not technical facts that the
repository or lifecycle ledgers already own:

| Information class         | User-owned information                                                                                          | Engineering use                                                         | Must not become                                   |
| ------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------- |
| outcome and effect        | desired result, durable-output need, allowed effect boundary                                                    | distinguish communication, investigation, task, loop, or session intent | write or session authority                        |
| missing higher-mode fact  | whether iteration, multiple contributions, explicit session action, or another user-owned condition is intended | resolve or retain `require_context`                                     | silent lower-mode fallback                        |
| acceptance and error cost | success evidence and relative cost of false escalation versus false simplification                              | define task-specific evaluation and review emphasis                     | an invented universal threshold                   |
| collaboration need        | need for ordered handoff, independent perspectives, revision, dynamic discovery, or multi-level ownership       | evaluate pattern activation facts                                       | direct selection of a pattern by label            |
| representative behavior   | positive, negative, ambiguous, injection, authority, and metamorphic examples                                   | extend sanitized regression and held-out cases                          | raw prompt or transcript publication              |
| privacy and recourse      | retained representation, corpus reuse, correction, withdrawal, and reset choice                                 | constrain collection and invalidate later reuse                         | inferred consent or irreversible retention        |
| outcome and population    | correct/incorrect/ambiguous/insufficient label and intended user/task/risk population                           | calibrate offline scoring against human judgment                        | acceptance inferred from satisfaction or activity |

Question requests explain what is collected, why, when an answer may affect a
future candidate, and how to decline, defer, correct, or withdraw. They use
closed structured answer IDs when possible and always preserve abstention.
Question and answer bodies, user identity, prompts, transcripts, private
reasoning, local paths, runtime handles, and replayable authority stay outside
tracked artifacts.

Feedback application follows this bounded chain:

```text
settled predecessor and child
  -> goal and gap-owner classification
  -> report-only route
  -> separate plan selection and readiness
  -> eligible user-owned source gap for the selected goal
  -> one private HITL request
  -> sanitized feedback candidate
  -> optional separate material-decision packet
  -> new immutable corpus/contract candidate
  -> deterministic and independent validation
  -> owner disposition and phase transition
```

Material policy values, residual-risk decisions, or replans require the generic
digest-bound HITL decision packet in addition to the feedback record. Feedback
never edits the accepted corpus or routing catalog in place. Declined,
deferred, ambiguous, insufficient, corrected, and withdrawn responses remain
distinct dispositions.

A calibration population is eligible only when routing decision, case revision,
validation, acceptance, delivery, and settlement are exactly joined. Partial or
unavailable joins name missing edges and suppress accepted-outcome effectiveness,
cost, and promotion claims. The conditionally selected execution contract is
[Six-Mode HITL Feedback And Improvement](../../plan/agent-operation/six-mode-hitl-feedback-and-improvement/00-roadmap.md).

### Engineering rubric specialization

The six-mode plan specializes the repository-wide
[Engineering Decision Rubrics And Reuse Evaluation](../../../artifacts/knowledge/architecture/engineering-decision-rubrics-and-reuse-evaluation.md)
rather than defining a second scoring system. Its source assessment must first
return `eligible_for_separate_selection` for the exact follow-up goal and
component target. The six-mode routing contract then decides whether this
specific HITL loop is eligible; separate plan selection and readiness still
control execution.

The assessment preserves four criterion kinds—mandatory, qualifying,
comparative, and observational—and closed evidence anchors including
`not_applicable`, `unavailable`, `conflicting`, `fails_mandatory`,
`partially_supported`, `supported`, and `independently_verified`. No average,
execution count, user satisfaction signal, or agent agreement may hide a
mandatory failure or grant authority.

The improvement target is classified independently as workflow, loop, agent
profile, agent architecture, skill, hook, contract/checker,
knowledge/reference, or dynamic blueprint. Existing reuse and composition are
evaluated before improvement or a new candidate. Generalizability,
representative contexts, failure/recovery, validation parity,
migration/rollback, ownership, versioning, and retirement evidence are required
before the result can be a report-only reusable-component candidate. Candidate
acceptance and component promotion remain separate decisions.

AI may map cited facts to rubric criteria, expose missing or conflicting facts,
compare already eligible alternatives, and draft a question for a human-owned
gap. Deterministic validators own allowed values, digests, applicability,
freshness, hard gates, and coverage. A named human or policy authority owns
material thresholds, exceptions, residual-risk acceptance, and any later
promotion. The generic contract is introduced by the
[Engineering Decision Rubric Governance Plan](../../plan/agent-operation/engineering-decision-rubric-governance/00-roadmap.md);
the six-mode plan consumes only its accepted, digest-bound profile and
assessment.

## Sources And Provenance

| Source ID                              | Authority          | Locator                                                                                                                                                                              | Revision or observation                                         | Supports                                                                          | Limitation                                                      |
| -------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `source:local:mode-governance`         | owner document     | [AI execution mode operation governance](../../../artifacts/agent-loop/meta/mode-aware-prompt-assistance/ai-execution-mode-operation-governance.md)                                  | selected repository baseline                                    | six-mode boundaries and operation envelopes                                       | does not grant runtime authority                                |
| `source:local:mode-composition`        | owner contract     | [AI execution mode composition contract](../../../artifacts/agent-loop/meta/mode-aware-prompt-assistance/mode-composition/contract.md)                                               | report-only revision 1, 2026-08-24                              | turn continuity, legal nesting, document/memory lifecycle, and rubric             | no live selector, transition, publication, or authority effect  |
| `source:local:routing-policy`          | owner catalog      | [AI execution routing policy catalog](../../../artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-routing.policy.json) | selected repository baseline                                    | dimensions, precedence, blockers, pattern compatibility                           | report-only policy candidate                                    |
| `source:local:pre-route`               | owner document     | [Pre-route workflow resolution](../../../artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)                                                  | selected repository baseline                                    | workflow resolution before architecture activation                                | runtime binding remains separate                                |
| `source:local:responsibility`          | owner document     | [Workflow, loop, and agent responsibility governance](../../../artifacts/loop-architecture/spec/workflow-loop-agent-responsibility-governance.md)                                    | selected repository baseline                                    | responsibility and topology ownership                                             | does not create live assignments                                |
| `source:local:observability`           | owner contract     | [Operational observability contract](../../../artifacts/agent-loop/observation/execution-supervision/operational-observability/contract.md)                                          | selected repository baseline                                    | state separation, joins, metrics, attribution                                     | requires runtime evidence producers                             |
| `source:local:control-transition`      | owner contract     | [Assurance and control transition](../../../artifacts/agent-loop/assessment/engineering-gate/assurance-control-transition/contract.md)                                               | selected repository baseline                                    | report-only to stronger-control boundary                                          | does not itself accept a transition                             |
| `source:local:hitl-feedback`           | owner contract     | [Six-mode HITL feedback contract](../../../artifacts/agent-loop/meta/six-mode-hitl-feedback/contract.md)                                                                             | report-only successor candidate, 2026-08-18                     | post-completion question, privacy, response, candidate, and population boundaries | no live request, policy mutation, acceptance, or runtime effect |
| `source:local:follow-up-routing`       | owner contract     | [Six-mode follow-up loop routing contract](../../../artifacts/agent-loop/meta/six-mode-hitl-feedback/follow-up-routing/contract.md)                                                  | report-only candidate, 2026-08-18                               | goal classes, gap ownership, route precedence, and selection boundary             | no plan selection, Task, question, or successor effect          |
| `source:local:hitl-operation`          | operation contract | [Six-mode HITL feedback operation](../../../artifacts/agent-loop/meta/six-mode-hitl-feedback/six-mode-hitl-feedback-governance-structure.md)                                         | report-only candidate, 2026-08-18                               | reusable phase order, responsibility separation, stop and close behavior          | requires separate plan selection and readiness                  |
| `source:local:engineering-rubric`      | curated knowledge  | [Engineering decision rubrics and reuse evaluation](../../../artifacts/knowledge/architecture/engineering-decision-rubrics-and-reuse-evaluation.md)                                  | draft candidate, 2026-08-18                                     | criterion kinds, decision separation, component reuse, and AI assessment boundary | no threshold, acceptance, promotion, or execution authority     |
| `source:runtime:prompt-shadow`         | source inspection  | `apps/components/generic-sub-domain/chat-gateway/**/prompt-run-shadow*`                                                                                                              | `a0e017ada9b394e244872f3674f4a65e10e5bcc2`, observed 2026-08-17 | current every-prompt observer and purpose-only gap                                | source state does not prove deployment                          |
| `source:external:google-sre-ai`        | primary external   | [Google SRE AI reliable operations](https://sre.google/resources/practices-and-processes/ai-engineering-reliable-operations/)                                                        | observed 2026-08-17                                             | investigation/actuation separation and guardrails                                 | external practice guidance, not Collab authority                |
| `source:external:google-launch`        | primary external   | [Reliable product launches](https://sre.google/sre-book/reliable-product-launches/)                                                                                                  | observed 2026-08-17                                             | risk-proportional qualification and gates                                         | does not define local phase acceptance                          |
| `source:external:nist-ai-rmf`          | standards guidance | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                                                          | observed 2026-08-17                                             | role, risk, oversight, measurement, governance                                    | voluntary framework, not runtime conformance                    |
| `source:external:nist-ai-600-1`        | standards guidance | [NIST AI 600-1 Generative AI Profile](https://doi.org/10.6028/NIST.AI.600-1)                                                                                                         | observed 2026-08-18                                             | user feedback, recourse, risk-proportional independent evaluation                 | voluntary profile, not local acceptance authority               |
| `source:external:google-pair-feedback` | primary external   | [Google PAIR Feedback and Control](https://pair.withgoogle.com/guidebook-v2/chapter/feedback-controls/)                                                                              | observed 2026-08-18                                             | purpose/impact notice, explicit feedback, opt-out, correction, and control        | product-design guidance, not policy authority                   |
| `source:external:openai-evals`         | primary external   | [OpenAI evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices)                                                                          | observed 2026-08-18                                             | human calibration, typical/edge/adversarial cases, task-specific evaluation       | provider guidance, not local threshold or acceptance            |

## Verification Record

- Decision: `revise`
- Verified by: `author migration pre-review; independent knowledge, privacy, and architecture review pending`
- Method: `routing-policy/source correlation, provider-neutral boundary review, unknown preservation, and structural publication fitness`
- Residual uncertainty: `runtime consumption and representative calibration remain unverified; this migration grants no routing activation or policy acceptance`

## Relationships

- [Instruction execution admission contract](../../../artifacts/agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md)
- [Agent review architecture](agent-review-architecture.md)
- [Six-mode offline evaluation contract](../../../artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/contract.md)
- [Six-mode HITL feedback contract](../../../artifacts/agent-loop/meta/six-mode-hitl-feedback/contract.md)
- [Six-mode follow-up loop routing contract](../../../artifacts/agent-loop/meta/six-mode-hitl-feedback/follow-up-routing/contract.md)
- [AI execution mode composition contract](../../../artifacts/agent-loop/meta/mode-aware-prompt-assistance/mode-composition/contract.md)
- [Six-mode HITL feedback operation](../../../artifacts/agent-loop/meta/six-mode-hitl-feedback/six-mode-hitl-feedback-governance-structure.md)
- [Engineering decision rubrics and reuse evaluation](../../../artifacts/knowledge/architecture/engineering-decision-rubrics-and-reuse-evaluation.md)
- [Engineering decision rubric governance plan](../../plan/agent-operation/engineering-decision-rubric-governance/00-roadmap.md)
- [Agent workflow](../../operations/agent-workflow.md)
- [Held runtime roadmap](../../plan/agent-operation/six-mode-prompt-routing-agent-architecture/00-roadmap.md)
- [Selected supplemental non-runtime roadmap](../../plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening/00-roadmap.md)
- [Conditionally selected HITL feedback roadmap](../../plan/agent-operation/six-mode-hitl-feedback-and-improvement/00-roadmap.md)

## Retrieval Cues

Retrieve for six execution modes, per-prompt routing, multi-turn composition,
mode retention, nested mode segment, mode escalation, objective revision,
context or memory transition, document lifecycle, prompt admission, routing
metrics, agent architecture selection, fan-out/fan-in, session control,
report-only shadow routing, authority separation, or routing promotion.

## Execution-context Boundary

Portable context may include the normalized request purpose, material facts,
unknowns/conflicts, selected mode, excluded alternatives, policy revisions,
limitations, and reassessment triggers. It excludes raw prompts, transcripts,
private reasoning, credentials, absolute paths, session/runtime handles, and
provider-private model or endpoint metadata. Routing evidence does not grant
ownership, phase, capability, effect, instruction-admission, or acceptance
authority.

## Unknowns And Conflicts

- Runtime ingress does not yet expose the full Agent Runtime structural
  assessment through the Chat Gateway boundary.
- Production prompt observations do not yet persist complete routing facts or
  exact accepted-outcome joins across restart.
- Representative calibration populations and promotion thresholds remain owner
  decisions; this page does not invent them.
- User feedback sources, purposes, consent, response correction/withdrawal,
  label confidence, population coverage, and exact accepted-outcome joins are
  unavailable until a goal-classified route and separate plan decision select
  and run the post-completion feedback operation.
- The agent-review Phase 10 contract is accepted, but representative runtime
  calibration and control disposition remain explicitly held and unavailable.
- The report-only composition package validates synthetic traces only. A live
  multi-turn ledger, independently labeled holdout, shadow comparison, canary,
  rollback owner, and post-effect observer remain unavailable.

## Invalidation And Refresh

Refresh on prompt-ingress, purpose, mode or pattern catalog, structural selector,
capability, workspace, phase, admission, observability, review, assurance, or
control-state change. Reinspect the source runtime rather than inferring live
behavior from this page.

## Non-Authority Boundary

This page and every routing assessment have `authorityEffect: none`. They do not
prove runtime activation or grant source, workspace, tool, session, external,
acceptance, integration, risk, or control authority.

## Change History

- `2026-08-17`: established the current six-mode routing, agent-architecture,
  authority-gate, observability, staged-introduction, and runtime-gap model.
- `2026-08-17`: recorded the accepted non-runtime baseline and selected a
  supplemental offline evaluation and review-hardening route while preserving
  every runtime hold.
- `2026-08-18`: added the report-only post-completion HITL feedback boundary,
  user-owned information classes, privacy/recourse rules, immutable candidate
  application, and exact accepted-outcome population gate; no runtime component
  or hold changed.
- `2026-08-18`: added goal-classified follow-up routing, separate plan selection,
  reusable report-only operation responsibilities, and composition-improvement
  closeout; no runtime component, root registry, or active-child-owned path
  changed.
- `2026-08-24`: added report-only multi-turn mode composition, hierarchical
  containment, separate revision clocks, document/memory transition rules, and
  noncompensatory evaluation; no runtime selector or held phase changed.
- Baseline: local owner documents and source at
  `a0e017ada9b394e244872f3674f4a65e10e5bcc2`; external sources observed
  2026-08-17.
