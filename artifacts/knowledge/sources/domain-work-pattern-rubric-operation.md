# Domain And Work-Pattern Rubric Operation

## Knowledge Identity

- Knowledge ID: `knowledge:source:domain-work-pattern-rubric-operation`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `Workset domain understanding, work-pattern discovery, staged rubric application, and reusable-pattern evidence`
- Owners: `Loop Architecture knowledge and engineering-evaluation owners`
- Tags: `domain, work-pattern, rubric, Workflow, Agent-Architecture, Agent-Swarm, Plugin, Harbor`
- Last reviewed: `2026-08-29`
- Review cadence: `90 days or when the Work Pattern rubric, Harbor Reward Kit, or evaluator policy changes`
- Content revision: `domain-work-pattern-rubric-operation/v2`
- Reuse role: `domain/work-pattern evaluation and responsibility-classification evidence`

## Summary

A Workset's product-domain meaning and its engineering collaboration shape are
different evidence layers. Domain purpose, bounded scope, actors, outcomes,
invariants, lifecycle language, conflicts, and unknowns must be understood
before contribution, dependency, ownership, validation, agreement, recovery,
or settlement needs are used to qualify a Workflow Pattern or topology. A
domain label, file name, worker count, or scalar reward cannot choose an Agent
Architecture or Agent Swarm.

Rubric application is therefore criterion-level and stage-bounded. Each
criterion retains an anchor, exact evidence refs, and unresolved fact names.
The presence of a rubric or its digest proves neither domain understanding nor
work-pattern coverage. During execution, declared work shape and observed role,
handoff, agreement, recovery, and dynamic-Artifact evidence remain separate so
that conformance or deviation can be assessed without hard-coding a repair.
Programmatic checks validate shape and evidence binding;
a model or Agent judge supplies bounded semantic assessment; independent review
and accepted outcome evidence remain separate.

## Scope And Applicability

Apply this source when an Engineering Workset must preserve product-domain
meaning while deciding whether its execution needs are already covered by a
Workflow, Agent Architecture, Agent Swarm, coordination policy, engineering
mechanism, Plugin composition, or task-local dynamic Artifact. It applies at
the five rubric stages named below and to post-outcome pattern-gap analysis.

It does not define product-domain truth, select an execution topology, or
promote a reusable unit. Provider setup, Harbor lifecycle mechanics, runtime
credentials, prompts, transcripts, and private reasoning remain outside this
portable source.

## Source Findings

### Domain language is scoped, not global

Eric Evans' DDD reference summarizes bounded contexts, context relationships,
and Ubiquitous Language as explicit modeling patterns. The local consequence is
that a Harbor task's business terms remain scoped to its task/domain evidence.
They may inform obligations and invariant checks, but they must not be copied
into a global topology catalog or treated as Architecture/Swarm selectors.

### Criteria need visible individual results

Harbor Reward Kit supports programmatic and judge criteria, independently named
reward dimensions, required-pass/all-pass aggregation, isolation, and a detailed
per-criterion result tree. The local consequence is to retain criterion anchors
and evidence rather than awarding `1.0` merely because a rubric digest exists.
Mandatory unknowns close only their affected boundary; qualifying and
observational criteria remain visible and non-compensatory where declared.

### Pattern discovery must separate perspectives before composition

The Workflow Patterns Initiative describes recurring workflow requirements
through distinct control-flow, data, resource, and exception perspectives and
evaluates concrete systems against explicit pattern criteria. The local
consequence is that a repeated business term, worker role, provider failure, or
handoff cannot by itself justify one new global pattern. Post-outcome
assessment first classifies which responsibility would change: product-domain
meaning, Workflow dependency or iteration, static Agent Architecture, dynamic
Agent Swarm, coordination, engineering mechanism, Plugin packaging, or
task-local support. Composition is considered only after this non-overlap
classification.

### Execution conformance precedes reusable repair

The Process Mining Manifesto separates process discovery from conformance
checking and model enhancement: an observed event log can expose deviation
from a declared model, but that observation does not itself authorize or prove
one repaired model. NIST AI RMF likewise calls for continuous measurement in
the actual deployment context, domain-expert participation, monitoring of
emergent risks, and updates to measurements and controls when behavior changes.
The local consequence is an event-triggered `in_execution_adaptation` rubric:
compare declared and observed work shape, preserve counterevidence and
unknowns, allow a bounded run-private response, and keep reusable repair with
the native owner after settled cross-context evidence.

### Evaluators need representative calibration

OpenAI's evaluation guidance recommends task-specific evals, representative and
edge-case distributions, continuous evaluation, and human calibration for
subjective graders. Inspect's model-grading guidance similarly treats model
grading as an evaluation method that requires controlled configuration and
review rather than semantic truth. The local consequence is to compare rubric
anchors against counterexamples and independent observations before changing a
reusable source owner.

## Operating Invariants

- Apply only the criteria needed at `semantic_facts`,
  `pre_topology_requirement`, `pre_subject_binding`,
  `in_execution_adaptation`, or `post_outcome_observation`.
- A criterion result contains `criterionId`, `applicationStage`, `anchor`,
  evidence refs, and bounded unknown names; raw task text and private reasoning
  never enter a portable Artifact.
- `supported` requires evidence. `partially_supported` requires evidence and an
  explicit residual unknown. `unavailable`, `conflicting`, or
  `fails_mandatory` requires an unresolved fact.
- Apply the criterion's `unknownDisposition` at its last responsible stage.
  Unknown task-domain values and unbound contributor, owner, validator,
  handoff, agreement, or recovery-policy instances are preserved for domain
  discovery or operation resolution; they do not become route blockers when
  the closed route and topology-requirement classifications are available.
- One model pass cannot self-attest `independently_verified`; matching evidence
  from a separate review may establish that anchor.
- Existing reusable coverage is assessed independently from task-domain
  meaning and before a new pattern candidate is proposed.
- In-execution assessment binds one exact checkpoint and compares declared
  responsibility/dependency shape with observed role/handoff evidence; it may
  request a run-private amendment or operation reassessment but cannot select
  a successor topology.
- One task may create a run-private dynamic Artifact, but reusable promotion
  requires structural novelty, cross-context recurrence, counterevidence,
  typed lifecycle, accepted outcome joins, and a smallest native owner.
- Post-outcome AI judgment may create a task-local hypothesis and a criterion-
  level observation. It cannot establish independent recurrence, choose a
  topology, or mutate a reusable source owner.
- Plugin packaging composes qualified Skills and Tools only. It owns neither
  domain truth nor Workflow, Architecture, Swarm, coordination, reward, or
  promotion semantics.

## Knowledge Claims

| Claim ID                                                  | Kind                  | Statement                                                                                                                                                                                                     | Confidence | Source refs                                                                                             |
| --------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------- |
| `claim:work-pattern:bounded-domain-language`              | source-and-inference  | Domain terms and invariants stay scoped to their bounded context and cannot select an execution topology by label.                                                                                            | high       | `source:ddd:reference`, `source:local:work-pattern-rubric`                                              |
| `claim:work-pattern:criterion-level-evidence`             | source-and-inference  | A rubric digest is insufficient; each active criterion needs its own anchor, evidence, unknown, and non-compensatory boundary.                                                                                | high       | `source:harbor:rewardkit`, `source:local:work-pattern-rubric`                                           |
| `claim:work-pattern:perspective-separation`               | source-and-inference  | Business meaning, Workflow, static role topology, dynamic swarm behavior, coordination, engineering mechanism, and Plugin packaging must be classified before composition.                                    | high       | `source:workflow-patterns:revised-control-flow`, `source:local:work-pattern-rubric`                     |
| `claim:work-pattern:single-run-is-hypothesis`             | inference             | One Workset outcome can support a task-local hypothesis but cannot establish cross-context recurrence or reusable promotion.                                                                                  | high       | `source:openai:eval-best-practices`, `source:inspect:model-grading`, `source:local:work-pattern-rubric` |
| `claim:work-pattern:conformance-before-repair`            | source-and-inference  | Declared work shape, observed execution behavior, and a repair or extension proposal must remain separate; one deviation can justify only a bounded run-private response.                                     | high       | `source:process-mining:manifesto`, `source:nist:ai-rmf-core`, `source:local:work-pattern-rubric`        |
| `claim:work-pattern:last-responsible-unknown-disposition` | local-owner-inference | Unknowns stop only the boundary named by their rubric policy; domain discovery and concrete operation assignments remain downstream obligations when closed route and topology classifications are available. | high       | `source:local:work-pattern-rubric`, `source:harbor:rewardkit`                                           |
| `claim:work-pattern:plugin-keeps-native-ownership`        | local-owner-inference | A Plugin may package qualified capabilities, but Workflow, Architecture, Swarm, coordination, reward, and domain semantics remain with their native owners.                                                   | high       | `source:local:work-pattern-rubric`                                                                      |

## Sources And Provenance

| Source ID                                       | Authority        | Locator                                                                                                                                  | Supports                                                                                                           | Limitations                                                                                                                          |
| ----------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `source:ddd:reference`                          | primary-external | [DDD Reference](https://www.domainlanguage.com/ddd/reference/)                                                                           | bounded context, Ubiquitous Language, context relationships                                                        | reference summary; it does not define this repository's runtime                                                                      |
| `source:workflow-patterns:revised-control-flow` | primary-external | [Workflow control-flow patterns: a revised view](https://research.tue.nl/en/publications/workflow-control-flow-patterns-a-revised-view/) | recurring workflow requirements, explicit context conditions, evaluation criteria, and tool-independent comparison | control-flow patterns are one perspective; local data, resource, exception, Architecture, and Swarm responsibilities remain separate |
| `source:harbor:rewardkit`                       | primary-external | [Harbor Reward Kit](https://www.harborframework.com/docs/rewardkit)                                                                      | programmatic/judge criteria, multi-reward, required gates, per-criterion details, isolation                        | framework behavior still needs a qualified local adapter                                                                             |
| `source:process-mining:manifesto`               | primary-external | [Process Mining Manifesto](https://processmining.org/old-version/files/mao-process-mining.pdf)                                           | separation of process discovery, conformance checking, and model enhancement from event evidence                   | process models do not define this repository's authority or Agent topology                                                           |
| `source:nist:ai-rmf-core`                       | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                              | continuous context-sensitive measurement, domain expertise, emergent-risk monitoring, and control updates          | risk-management guidance does not select local modes, Architectures, or Swarms                                                       |
| `source:openai:eval-best-practices`             | primary-external | [OpenAI evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices)                              | representative distributions, edge cases, continuous evaluation, human calibration                                 | provider guidance does not grant local acceptance authority                                                                          |
| `source:inspect:model-grading`                  | primary-external | [Inspect model grading](https://inspect.aisi.org.uk/model-graded.html)                                                                   | controlled model grading and evaluator design                                                                      | model agreement is not domain truth                                                                                                  |
| `source:local:work-pattern-rubric`              | owner-document   | [Domain work-pattern rubric](../../loop-architecture/components/work-pattern-context-resolution/rubrics/domain-work-pattern/rubric.json) | local stages, criteria, anchors, promotion boundary                                                                | report-only                                                                                                                          |

## Verification Record

- Decision: `accepted-with-limitations`
- Method: `primary-source comparison, actual r19x semantic-receipt inspection, reward-hacking counterexample, contract and unit tests`
- Observed defect: `r19x could award domainUnderstanding=1.0 when only a rubric digest existed while bounded-context, outcome, and invariant refs were empty`
- Applied correction: `criterion-level anchors/evidence/unknowns, independent-review merge, last-responsible-stage unknown disposition, evidence-derived domain/work-pattern reward, and a Luna post-outcome observation that can emit only a run-private hypothesis`
- Residual uncertainty: `cross-context recurrence and pattern promotion remain unavailable until settled observations from independent Workset contexts and counterexamples are joined by the current orchestrator`

## Relationships

- `knowledge:source:agent-engineering-workset-evaluation-frameworks` supplies
  the broader Workset and evaluator framework comparison.
- `knowledge:source:reward-gated-artifact-improvement-evaluation` supplies the
  protected-gate-first terminal and candidate reward boundary.
- `loop-architecture-component:work-pattern-context-resolution` owns the local
  projection algorithm, staged rubric, and post-outcome observation contract.
- `engineering/harbor-artifact-improvement` packages qualified native
  capabilities for a host without taking over their semantics.

## Retrieval Cues

Retrieve this source for prompts containing `domain work pattern`,
`business invariant`, `new engineering pattern`, `pattern gap`, `dynamic
artifact`, `post-outcome rubric`, `Architecture versus Swarm`, `coordination
pattern`, or `Harbor Plugin reuse`.

## Unknowns And Conflicts

- The current Workset evidence has not established independent recurrence for
  a new Agent Architecture, Agent Swarm, or coordination pattern.
- The minimum useful number and diversity of independent contexts remains an
  owner-calibrated threshold; two contexts are a review trigger, not automatic
  promotion.
- Workflow pattern literature separates several perspectives, while the local
  framework also separates Agent Architecture and dynamic Swarm ownership;
  this source records that local extension rather than attributing it to the
  external workflow literature.
- Model-judge agreement does not resolve conflicting product-domain sources.

## Invalidation And Refresh

Refresh this source when the staged rubric, Work Pattern Component contract,
Plugin schema, Harbor Reward Kit criterion model, OpenAI evaluation guidance,
or Inspect model-grading contract materially changes. Invalidate a claim when
an owner-approved counterexample demonstrates that its responsibility
classification merges distinct semantic owners or blocks a valid composition.

## Non-Authority Boundary

This analysis cannot select a mode, Workflow Pattern, Agent Architecture,
Agent Swarm, Plugin, tool, owner, promotion, runtime effect, acceptance, or
settlement disposition.

## Change History

- `2026-08-29` — Established the four-stage rubric boundary, responsibility
  classification, task-local hypothesis ceiling, and Plugin/native-owner
  separation; added the post-outcome Luna observation correction.
- `2026-08-29` — Added the fifth event-triggered
  `in_execution_adaptation` stage, declared-versus-observed conformance
  evidence, bounded run-private response, and Plugin-packaged native rubric
  Skill without adding a deterministic topology selector.
- `2026-08-29` — Separated closed route/topology blockers from task-domain
  discovery and concrete operation-instance assignments so partial work-pattern
  evidence can proceed without inventing values or globally holding the task.
