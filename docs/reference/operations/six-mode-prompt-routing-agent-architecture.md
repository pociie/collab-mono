# Six-Mode Prompt Routing And Agent Architecture

## Knowledge Identity

- Knowledge ID: `knowledge:operation:six-mode-prompt-routing-agent-architecture`
- Knowledge type: `system`
- Status: `current`
- Scope: `every-prompt six-mode assessment, authority admission, agent architecture selection, review, and routing observability`
- Owners: `Agent Runtime, Chat Gateway, loop-architecture, observability, assurance, and control-transition owners`
- Tags: `prompt, routing, execution-mode, authority, phase, admission, agent-architecture, review, observability`
- Last reviewed: `2026-08-17`
- Review cadence: `30 days or on prompt ingress, routing catalog, runtime-mode, admission, observability, review, or control-transition change`
- Content revision: `current-state alignment at a0e017ada9b394e244872f3674f4a65e10e5bcc2`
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

## Knowledge Claims

| Claim ID                                       | Origin                     | Epistemic kind | Normativity | Statement                                                                                                                                    | Confidence | Source/input refs                                                 |
| ---------------------------------------------- | -------------------------- | -------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------- |
| `claim:routing:every-prompt`                   | local owner contracts      | procedure      | normative   | Every prompt revision receives one six-mode structural assessment or a typed unresolved result before architecture selection.                | high       | `source:local:pre-route`, `source:local:routing-policy`           |
| `claim:routing:separate-authority`             | local and external         | inference      | normative   | Mode and architecture describe work structure; ownership, phase, capability, effect, admission, acceptance, and integration remain gates.    | high       | `source:local:mode-governance`, `source:external:google-sre-ai`   |
| `claim:routing:higher-precedence-incomplete`   | local routing policy       | fact           | normative   | Missing facts for a higher-precedence candidate produce an unresolved result instead of silent fallback to a simpler mode.                   | high       | `source:local:routing-policy`                                     |
| `claim:routing:simplest-compatible-pattern`    | local routing policy       | procedure      | normative   | Agent architecture is nullable and must be the simplest compatible pattern with explicit activation evidence.                                | high       | `source:local:routing-policy`, `source:local:responsibility`      |
| `claim:routing:accepted-outcome-observation`   | local observability        | procedure      | normative   | Routing quality and cost require exact validation, acceptance, delivery, and settlement joins; activity or completion alone is insufficient. | high       | `source:local:observability`                                      |
| `claim:routing:report-only-promotion-boundary` | current runtime inspection | observation    | normative   | The current purpose-based prompt observer is compatibility evidence only until full structural assessment is calibrated and accepted.        | high       | `source:runtime:prompt-shadow`, `source:local:control-transition` |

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

## Six-Mode Routing Matrix

| Execution mode    | Primary work goal                                         | Minimum positive facts                                                                | Escalation or unresolved signals                                                  | Typical architecture candidates                         |
| ----------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `communication`   | answer without current system or durable state            | no effect, direct response, immediate boundary, one owner                             | current-state lookup, workspace/session observation, durable output or effect     | none; optional ordered response pipeline only if real   |
| `investigation`   | produce sourced read-only finding or decision             | read-only effect, evidence target, finding/decision output                            | mutation required, unbounded sources, material authority unknown                  | pipeline, fan-out/fan-in, expert selection              |
| `single_task`     | create one bounded artifact or validated change           | exact target, one owner, output and validation contract, single boundary              | iteration, multiple material contributions, missing output/validation             | pipeline, expert selection, generator-validator         |
| `loop`            | run one-owner bounded iteration, phase sequence, recovery | checkpoint, phase/revision bound, stop condition, one material contribution owner     | missing checkpoint/phase, unbounded iteration, required multi-contribution fan-in | pipeline, expert selection, generator-validator         |
| `orchestration`   | aggregate multiple independent/dependent contributions    | at least two contributions, dependency shape, aggregation owner, capability/lifecycle | unknown completion capability, missing aggregation, write conflict or settlement  | all six patterns subject to distinct activation proof   |
| `session_control` | observe or mutate one explicit session lifecycle          | session ref, action, expected revision for mutation, session capability and owner     | ambiguous session, stale revision, inferred workspace/external authority          | pipeline/expert/generator-validator only when justified |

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

## Authority, Phase, And Ownership Gates

| Gate                          | Owns                                                                      | Does not own                                                                |
| ----------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| routing assessment            | structural mode/pattern candidate and missing-context evidence            | write, tool, session, external-effect, acceptance, or integration authority |
| worktree settlement/preflight | current dirty ownership, writer topology, path/conflict claims            | task acceptance or Git delivery                                             |
| phase contract                | entry, output, validation, retry, stop, transition evidence               | runtime authority or mutable phase state                                    |
| instruction admission         | cross-contract readiness recommendation for an exact instruction          | effect permission or self-promotion                                         |
| effect/authority owner        | exact allowed capability, target, scope, expiry, and approval             | routing quality or output acceptance                                        |
| reviewer                      | findings and recommendation against an immutable subject                  | candidate mutation, risk acceptance, integration, or control activation     |
| acceptance/integration owner  | exact acceptance or integration decision                                  | reviewer eligibility or runtime settlement                                  |
| control-transition owner      | retain, revise, reject, or bounded promotion with rollback/reconciliation | automatic promotion from metrics or passing checks                          |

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
| agent-review operation            | smallest viable read-only review topology and lossless finding fan-in                         |
| assurance/control owners          | independent acceptance, residual risk, control disposition, rollback, and reconciliation      |

## Current Gap And Safe Introduction

1. The original Phase 10 has accepted root instructions, routing/reference
   vocabulary, agent-review boundaries, canonical joins, metrics, and fitness
   at commit `22ed49c808e9dd78ef124165cab34932a916b597`, while changing no
   effective route.
2. The supplemental non-runtime plan may strengthen deterministic scope,
   corpus, review-mode, metric, privacy, and governance evidence through the
   [Six-Mode Offline Evaluation Contract](../../../artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/README.md).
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

## Sources And Provenance

| Source ID                         | Authority          | Locator                                                                                                                                           | Revision or observation                                         | Supports                                                | Limitation                                       |
| --------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------ |
| `source:local:mode-governance`    | owner document     | [AI execution mode operation governance](../../../artifacts/loop-architecture/core/ai-execution-mode-operation-governance.md)                     | selected repository baseline                                    | six-mode boundaries and operation envelopes             | does not grant runtime authority                 |
| `source:local:routing-policy`     | owner catalog      | [AI execution routing policy catalog](../../../artifacts/loop-architecture/package/ai-execution-routing-policy-catalog.json)                      | selected repository baseline                                    | dimensions, precedence, blockers, pattern compatibility | report-only policy candidate                     |
| `source:local:pre-route`          | owner document     | [Pre-route workflow resolution](../../../artifacts/loop-architecture/core/pre-route-workflow-resolution.md)                                       | selected repository baseline                                    | workflow resolution before architecture activation      | runtime binding remains separate                 |
| `source:local:responsibility`     | owner document     | [Workflow, loop, and agent responsibility governance](../../../artifacts/loop-architecture/core/workflow-loop-agent-responsibility-governance.md) | selected repository baseline                                    | responsibility and topology ownership                   | does not create live assignments                 |
| `source:local:observability`      | owner contract     | [Operational observability contract](../../../artifacts/loop-architecture/package/operational-observability-contract/README.md)                   | selected repository baseline                                    | state separation, joins, metrics, attribution           | requires runtime evidence producers              |
| `source:local:control-transition` | owner contract     | [Assurance and control transition](../../../artifacts/loop-architecture/package/assurance-control-transition-contract/README.md)                  | selected repository baseline                                    | report-only to stronger-control boundary                | does not itself accept a transition              |
| `source:runtime:prompt-shadow`    | source inspection  | `apps/components/generic-sub-domain/chat-gateway/**/prompt-run-shadow*`                                                                           | `a0e017ada9b394e244872f3674f4a65e10e5bcc2`, observed 2026-08-17 | current every-prompt observer and purpose-only gap      | source state does not prove deployment           |
| `source:external:google-sre-ai`   | primary external   | [Google SRE AI reliable operations](https://sre.google/resources/practices-and-processes/ai-engineering-reliable-operations/)                     | observed 2026-08-17                                             | investigation/actuation separation and guardrails       | external practice guidance, not Collab authority |
| `source:external:google-launch`   | primary external   | [Reliable product launches](https://sre.google/sre-book/reliable-product-launches/)                                                               | observed 2026-08-17                                             | risk-proportional qualification and gates               | does not define local phase acceptance           |
| `source:external:nist-ai-rmf`     | standards guidance | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                       | observed 2026-08-17                                             | role, risk, oversight, measurement, governance          | voluntary framework, not runtime conformance     |

## Relationships

- [Instruction execution admission contract](../../../artifacts/loop-architecture/package/instruction-execution-admission-contract/README.md)
- [Agent review architecture](agent-review-architecture.md)
- [Six-mode offline evaluation contract](../../../artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/README.md)
- [Agent workflow](../../operations/agent-workflow.md)
- [Held runtime roadmap](../../plan/agent-operation/six-mode-prompt-routing-agent-architecture/00-roadmap.md)
- [Selected supplemental non-runtime roadmap](../../plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening/00-roadmap.md)

## Retrieval Cues

Retrieve for six execution modes, per-prompt routing, mode escalation, prompt
admission, routing metrics, agent architecture selection, fan-out/fan-in,
session control, report-only shadow routing, authority separation, or routing
promotion.

## Unknowns And Conflicts

- Runtime ingress does not yet expose the full Agent Runtime structural
  assessment through the Chat Gateway boundary.
- Production prompt observations do not yet persist complete routing facts or
  exact accepted-outcome joins across restart.
- Representative calibration populations and promotion thresholds remain owner
  decisions; this page does not invent them.
- The agent-review Phase 10 contract is accepted, but representative runtime
  calibration and control disposition remain explicitly held and unavailable.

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
- Baseline: local owner documents and source at
  `a0e017ada9b394e244872f3674f4a65e10e5bcc2`; external sources observed
  2026-08-17.
