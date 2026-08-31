# Agent Agreement, Communication, And Coordination

## Knowledge Identity

- Knowledge ID: `knowledge:operation:agent-consensus-communication-coordination`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `provider-neutral multi-agent communication, operational agreement, coordination, and input-context economics`
- Owners: `agent-operation and loop-architecture governance owners`
- Tags: `multi-agent, consensus, agreement, communication, coordination, negotiation, context, token, handoff`
- Last reviewed: `2026-08-23`
- Review cadence: `90 days or on local workflow, A2A, prompt-caching, runtime-delivery, or observability contract change`
- Content revision: `agent-coordination-knowledge/v1`
- Reuse role: `selection rationale and safety constraints for agent-coordination-policy/v1`

## Summary

Treat multi-agent design as four independent choices: workflow dependency,
communication topology, agreement mechanism, and authority/effect ownership.
Start with the simplest workflow that satisfies the objective. Add agents only
for genuinely independent coverage, qualified separation, context capacity, or
measurable critical-path benefit. Use immutable artifact references and role-
specific context capsules rather than broadcasting full histories.

An agent vote, debate, acknowledgement, or shared answer is operational
evidence only. It cannot manufacture truth, reviewer competence, authority,
acceptance, integration, or a phase transition. When facts conflict, preserve
provenance and dissent and route the bounded decision to an existing owner or
human gate.

## Scope And Applicability

Apply this procedure after six-mode routing when distinct participants, a
transport boundary, a shared decision, or material context duplication exists.
Use it for architecture and plan design, policy review, provider-adapter
mapping, and runtime-evaluation design. It does not require multi-agent
execution: a local coordinator remains the preferred baseline when added
participants cannot show a bounded quality, separation, context-capacity, or
critical-path benefit.

The procedure is portable across local subagents, Orca worktrees, same-run SDK
handoffs, and standards-based A2A transports only at the semantic-policy level.
Every actual transport still needs separate current capability, delivery,
identity, authorization, readback, privacy, and settlement evidence.

## The Four-Axis Model

| Axis             | Question                                                               | Local owner contract                                                 | Common error                                  |
| ---------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------- |
| workflow         | In what dependency shape is work performed?                            | six-mode routing and workflow-pattern execution                      | calling every group chat a supervisor         |
| communication    | Who sends which bounded payload to whom, with what delivery semantics? | agent coordination policy                                            | treating a transport as the work graph        |
| agreement        | How is one declared operational disagreement closed?                   | agent coordination policy plus review/human decision when applicable | treating majority as truth or acceptance      |
| authority/effect | Who may select, approve, mutate, integrate, activate, or accept risk?  | external ownership, gate, source-control and effect contracts        | inferring authority from coordinator position |

The separation matters because the same workflow can use different
communications. A pipeline can use in-process structured outputs or cross-host
handoffs. A fan-out/fan-in can use direct replies, a broker, or a shared
artifact blackboard. Conversely, a mailbox can carry assignments for several
workflow patterns without becoming a workflow definition.

## Communication Pattern Catalog

### Direct request/reply

Use for one bounded question and response when the recipient is known. Require
an exact request ID, objective/phase revision, payload contract, deadline, and
acknowledgement. It is cheapest when there is no need for dynamic routing.
Avoid forwarding an entire prior conversation; use a context capsule and
artifact refs.

### Coordinator-brokered hub and spoke

Use when one owner must route tasks and produce lossless fan-in. It maps well
to manager/agents-as-tools and static fan-out/fan-in. The coordinator owns
routing and synthesis, not the workers' evidence or downstream acceptance.
Watch coordinator queue depth, fan-in wait, copied-token amplification, and
single-point context loss.

### Shared artifact blackboard

Workers publish immutable, digest-bound findings or candidates and exchange
references. This reduces the “game of telephone” and avoids copying long
outputs through coordinator history. Define one writer per artifact, readers,
retention, freshness, invalidation, and synthesis ownership. A shared folder is
not automatically a blackboard contract and does not grant write authority.

### Publish/subscribe observation

Use for non-critical progress, metrics, or invalidation observations when
receivers need not reply. The message must not carry authority-changing
instructions or be the only copy of a critical result. Subscribers reconcile
against durable task/artifact state because reconnects or transient delivery
can omit messages.

### Ordered handoff

Use when one exact next participant owns the next stage. Bind a compact
structured handoff, receiver acknowledgement, responsibility transfer rule,
fallback, and terminal settlement. A same-run model handoff, cross-worker
mailbox delivery, and source-owner transfer have different lifecycle meanings;
do not normalize them to one provider event.

### Event-driven mailbox

Use for asynchronous work when polling would create latency or wasted calls.
At-least-once delivery requires an idempotency key and duplicate receipt.
Record stale revision, unknown delivery, timeout, retry, dead letter, and
reconciliation behavior. An event wakes evaluation; it does not itself prove
that the underlying state changed.

### Hierarchical up/down

Use only for natural domain or functional ownership levels. Assignments and
constraints move downward; summaries, dissent and escalation move upward.
Require local synthesis and limits at each level. Avoid deep chains because
each summary hop can lose evidence and amplify context/latency. A parent cannot
inherit a child's specialist decision or acceptance authority.

### Contract net

Use when one initiator must solicit and compare capability-bound proposals for
a task. The request states the task, constraints, objective function and reply
deadline. Participants propose or refuse; the initiator explicitly accepts or
rejects. Preserve rejected proposals and selection rationale. This is useful
for dynamic allocation, not for factual consensus. Proposal creation itself
has token and latency cost, so use it only when candidate choice matters.

## Agreement Pattern Catalog

### No agreement required

The default for independent outputs that can be validated or synthesized
without a group decision. Record `not_required`; do not add a vote merely
because several agents ran.

### All required

Use for non-compensatory compatibility conditions where every named owner must
affirm the same exact candidate, such as cross-domain interface readiness.
Missing input, abstention, or stale revision stops closure. This is expensive
and availability-sensitive, so keep the eligible set small and exact.

### Quorum with veto

Use for a qualified panel when bounded participant absence is acceptable but a
protected competence or safety lens can veto. Declare eligibility,
participation and approval thresholds, veto holders, abstention, missing input,
ties, correlations and dissent. Quorum closes the panel recommendation only;
the external acceptance owner still decides.

### Consent without material objection

Use when participants can proceed if no reasoned objection violating a
declared constraint remains. Silence, timeout, missing evidence, and abstention
are never consent. Resolve objections against criteria, revise, defer, or
escalate; do not pressure an agent into superficial agreement.

### Evidence adjudication

Use for conflicting factual or architectural findings. Independent evidence
participants publish sources, reproduction, counterevidence, applicability,
limitations and confidence. A separate decision owner classifies the evidence
against a rubric and preserves dissent. Agent count and prose fluency do not
change confidence without evidence quality and independence.

### Owner decides after advice

Use where one already authorized owner should hear plural expert advice. The
owner records considered advice, rejected alternatives, rationale,
limitations, and follow-up. Advice is recommendation-only; the mechanism does
not create or expand the owner's authority.

### Negotiated revision

Use when disagreement can be resolved by producing a new exact candidate.
Each round publishes a new immutable revision and invalidates prior review as
declared. Bound the loop to one to three rounds and stop on a repeated
fingerprint. The generator cannot self-accept and the validator cannot mutate
the candidate.

### Human mediation

Use for value conflict, missing authority, protected safety/privacy/security
decisions, ambiguous product intent, or repeated deadlock. Send a purpose-
specific decision packet with options, tradeoffs, evidence, limits, expiry and
resume target. A generic “approve everything” response is not portable
authority.

## Why Debate Is Not The Default

Early multi-agent debate research demonstrates that iterative peer critique can
improve some mathematical, strategic, and factual tasks. Later broad
evaluation found that debate systems did not reliably outperform simpler
self-consistency or multi-path ensembles without tuning, and that results are
sensitive to hyperparameters and agreement levels. These are evaluation
results, not proof that debate is useless.

Use debate only when the task has a measurable rubric, genuine perspective
diversity, bounded rounds, an adjudicator, and a baseline. Reject open-ended
conversation as a substitute for evidence. Observe accuracy, accepted defect
detection, token cost, latency, convergence and correlation. Stop when the
same disagreement fingerprint repeats.

## Input Token And Context Optimization

### Optimize selection before compression

The highest-value reduction is not lossy wording compression; it is excluding
irrelevant context before dispatch. Build context by participant role,
operational stage, objective revision, risk/effect class, and required domain
closure. Record selected, excluded, missing, conflicting and compressed claims.
Use progressive disclosure so a worker retrieves deeper evidence only after a
typed need.

### Separate stable prefix from variable suffix

Keep common instructions, tool schemas, output schemas, canonical examples and
shared policy refs stable and ordered first. Put objective-, participant- and
revision-specific material later. Exact-prefix caching can lower provider cost
and latency. It does not lower the number of input tokens sent, so report
`inputTokens` and `cachedInputTokens` separately and never label a cache hit as
context reduction.

### Prefer artifact references over transcript relay

Persist critical results as sanitized immutable artifacts. A handoff includes
the artifact ref, digest, contract, findings summary, limitations and next
action—not the entire tool output or dialogue. Never retain raw prompts or
private reasoning. Transcripts, secrets and runtime handles must also remain
outside.

### Preserve semantics during compression

Long-context studies show that models may use information less reliably based
on its position, even within supported context windows. Prompt compression can
reduce cost and improve performance in evaluated tasks, but those benchmark
results do not prove safe compression for governance rules. Local compression
must retain authority boundaries, stop conditions, dissent, unknowns,
non-compensatory constraints, source provenance and required cross-domain
contracts, then pass full-versus-delta equivalence and adversarial omission
tests.

### Bound multiplicative costs

For each policy declare:

- maximum participants and concurrent model calls;
- input-token budget per role capsule;
- context-request and evidence-artifact limits;
- message-byte and artifact-byte limits;
- agreement and correction round limits;
- fan-in timeout and retry/dead-letter behavior;
- one exclusive attribution rule for nested workflows.

Measure root totals for end-to-end economics and an exclusive allocation for
components. Never sum both. An efficiency conclusion requires exact joins from
session usage to dispatch, task, pattern execution, policy revision, accepted
candidate and outcome; missing joins make the result unavailable.

## Selection Matrix

| Situation                   | Workflow starting point               | Communication                        | Agreement                                         | Token strategy                                 |
| --------------------------- | ------------------------------------- | ------------------------------------ | ------------------------------------------------- | ---------------------------------------------- |
| one deterministic change    | `pipeline` or local coordinator       | direct/ordered handoff               | not required                                      | one shared prefix, stage delta                 |
| independent research lenses | `fan_out_fan_in`                      | broker plus artifact blackboard      | evidence adjudication                             | disjoint source capsules, refs at fan-in       |
| choose one specialist       | `expert_pool`                         | direct request/reply or contract net | owner after advice                                | capability summaries before full context       |
| bounded improvement loop    | `generator_validator`                 | ordered handoff                      | negotiated revision                               | delta-only feedback, round cap                 |
| dynamic independent tasks   | `supervisor`                          | event mailbox plus blackboard        | not required or owner after advice                | per-task capsule and concurrency cap           |
| natural domain hierarchy    | `hierarchical_delegation`             | hierarchical up/down                 | all required only for non-compensatory boundaries | local synthesis, shallow depth                 |
| qualified high-risk review  | `fan_out_fan_in` with assurance chain | broker plus durable artifacts        | quorum with veto or human mediation               | shared exact candidate, lens-specific evidence |
| value/authority conflict    | existing workflow is fenced           | purpose-specific human handoff       | human mediation                                   | compact options/evidence packet                |

## Knowledge Claims

| Claim ID                                    | Kind           | Statement                                                                                                                                            | Confidence  | Source refs                                                                                     |
| ------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------- |
| `claim:coordination:axes`                   | inference      | workflow, communication, agreement and authority must remain separate local axes                                                                     | high        | `source:local:coordination-contract`, `source:a2a:specification`, `source:openai:orchestration` |
| `claim:coordination:message-artifact`       | fact/inference | transient messages are unsuitable as the sole critical result; durable artifacts and task state provide the reconciliation surface                   | high        | `source:a2a:specification`, `source:anthropic:multi-agent-research`                             |
| `claim:coordination:contract-net`           | fact           | contract net uses one initiator, proposal/refusal responses, explicit selection and reply deadlines                                                  | high        | `source:fipa:contract-net`                                                                      |
| `claim:coordination:debate-baseline`        | procedure      | debate requires tuned evaluation against simpler baselines and cannot be presumed superior                                                           | high        | `source:du:multiagent-debate`, `source:smit:mad`                                                |
| `claim:coordination:agreement-no-authority` | local rule     | agreement closes only the declared operational decision and grants no authority or acceptance                                                        | high        | `source:local:coordination-contract`, `source:local:evidence-validation`                        |
| `claim:context:finite-resource`             | procedure      | select the smallest high-signal role context and retrieve progressively                                                                              | high        | `source:anthropic:context-engineering`, `source:liu:lost-middle`                                |
| `claim:context:artifact-reference`          | procedure      | artifact-reference handoffs reduce transcript copying and multi-stage information loss                                                               | medium-high | `source:anthropic:multi-agent-research`, `source:a2a:specification`                             |
| `claim:context:cache-distinction`           | fact/procedure | exact-prefix caching can reduce cost/latency but actual input-token volume must remain separately observed                                           | high        | `source:openai:prompt-cache`                                                                    |
| `claim:context:compression-evaluated`       | procedure      | compression must be evaluated for semantic retention rather than assumed safe from token reduction                                                   | high        | `source:jiang:longllmlingua`, `source:local:coordination-contract`                              |
| `claim:economics:multi-agent-multiplier`    | observation    | multi-agent systems can consume substantially more tokens and fit highly parallel, high-value tasks better than dependency-heavy shared-context work | medium      | `source:anthropic:multi-agent-research`                                                         |
| `claim:consensus:replication-boundary`      | fact/inference | replicated-log consensus and fallible agent recommendation agreement solve different problems                                                        | high        | `source:ongaro:raft`, `source:local:coordination-contract`                                      |

## Sources And Provenance

| Source ID                               | Authority        | Locator                                                                                                                          | Observed revision                         | Supports                                                                                         | Limitations                                                                            |
| --------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `source:a2a:specification`              | primary-external | [A2A protocol specification](https://a2a-protocol.org/latest/specification/)                                                     | observed 2026-08-23                       | task/message/artifact separation, streams, polling, push and delivery caveats                    | client/server interoperability model; not local agent authority or worktree lifecycle  |
| `source:fipa:contract-net`              | primary-external | [FIPA Contract Net Interaction Protocol SC00029](https://www.fipa.org/specs/fipa00029/index.html)                                | standard H, observed 2026-08-23           | call for proposals, refusal, accept/reject, result/failure, conversation ID and deadline         | older generic agent standard; real cancellation/asynchrony need additional local rules |
| `source:openai:orchestration`           | primary-external | [OpenAI Agents SDK orchestration](https://openai.github.io/openai-agents-python/multi_agent/)                                    | observed 2026-08-23                       | manager versus handoff, code-driven pipeline/parallel/evaluator determinism                      | SDK behavior is not an Orca or repository-runtime receipt                              |
| `source:openai:handoffs`                | primary-external | [OpenAI Agents SDK handoffs](https://openai.github.io/openai-agents-python/handoffs/)                                            | observed 2026-08-23                       | structured handoff inputs and context filtering                                                  | same-run conversation transfer differs from durable cross-worker delivery              |
| `source:openai:prompt-cache`            | primary-external | [OpenAI prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching)                                            | observed 2026-08-23                       | exact-prefix matching, static-first placement, cached-token observation                          | provider-specific eligibility and economics; caching is not semantic compression       |
| `source:anthropic:multi-agent-research` | primary-external | [How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)                | published 2025-06-13, observed 2026-08-23 | parallel context capacity, token multiplier, coding/shared-context limitations, artifact systems | vendor workload and model cohort; reported multipliers are not universal thresholds    |
| `source:anthropic:context-engineering`  | primary-external | [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) | published 2025-09-29, observed 2026-08-23 | context as finite resource, minimal high-signal tokens, compaction and retrieval                 | practice guidance rather than this repository's acceptance evidence                    |
| `source:du:multiagent-debate`           | primary-external | [Improving Factuality and Reasoning through Multiagent Debate](https://arxiv.org/abs/2305.14325)                                 | arXiv v1 2023-05-23, observed 2026-08-23  | positive task evidence for multi-round peer debate                                               | benchmark/model conditions do not establish general superiority or authority           |
| `source:smit:mad`                       | primary-external | [Should we be going MAD?](https://proceedings.mlr.press/v235/smit24a.html)                                                       | ICML 2024, observed 2026-08-23            | cost/time/accuracy tradeoffs, baseline comparison, hyperparameter sensitivity                    | evaluated protocol/task set may not represent engineering operations                   |
| `source:liu:lost-middle`                | primary-external | [Lost in the Middle](https://arxiv.org/abs/2307.03172)                                                                           | TACL 2023/arXiv v3, observed 2026-08-23   | long-context position sensitivity                                                                | model/task cohort has aged; use as risk evidence, not a current model benchmark        |
| `source:jiang:longllmlingua`            | primary-external | [LongLLMLingua](https://arxiv.org/abs/2310.06839)                                                                                | ACL 2024/arXiv v2, observed 2026-08-23    | prompt-compression cost, latency and task-performance evidence                                   | method-specific benchmarks do not prove safe governance-context omission               |
| `source:ongaro:raft`                    | primary-external | [In Search of an Understandable Consensus Algorithm](https://raft.github.io/raft.pdf)                                            | USENIX ATC 2014, observed 2026-08-23      | replicated-log consensus problem, leader election and safety distinction                         | not an LLM-agent agreement protocol                                                    |
| `source:local:coordination-contract`    | owner-document   | [Agent coordination policy contract](../../agent-loop/meta/agent-coordination-policy/contract.md)                                | v1                                        | local schema, topology/mechanism vocabulary and checker                                          | report-only until separately adopted by runtime owners                                 |
| `source:local:workflow-selection`       | owner-document   | [Agent workflow pattern selection](agent-workflow-pattern-selection-and-evaluation.md)                                           | current                                   | six workflow kernels, simplest reliable baseline and exact joins                                 | does not itself define communication or agreement fields                               |
| `source:local:evidence-validation`      | owner-document   | [Evidence cross-validation](evidence-cross-validation-agent-pattern.md)                                                          | current                                   | provenance, independence, contradiction and dissent                                              | no transport implementation                                                            |

## Transformation And Limitations

External terms were mapped narrowly. OpenAI manager orchestration maps to a
coordinator-brokered channel only when the coordinator retains final synthesis;
handoff maps to ordered handoff only when responsibility transfer is explicit.
A2A messages/tasks/artifacts inform transport-neutral separation but do not
define local Runs, Tasks, worktrees or authority. FIPA contract net contributes
proposal flow and deadlines, not a universal allocator. Multi-agent debate is
represented as evidence adjudication or bounded negotiated revision, not as a
seventh workflow kernel.

Raft is included to prevent terminology collision. This repository does not
claim crash-fault or Byzantine consensus from agent agreement. Likewise,
vendor token multipliers and compression results are hypothesis and budget
inputs; local optimization requires exact accepted-outcome joins and a
comparable baseline.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `local coordination-contract author with deterministic schema and adversarial fixtures`
- Method: `primary-source comparison, local owner-contract mapping, closed-schema validation, semantic negative tests`
- Residual uncertainty: `no representative runtime cohort yet joins message, context, cache, accepted outcome, and convergence across every topology`

Evaluate a topology/mechanism candidate on correctness and economics:

- invalid/stale/duplicate/unknown delivery detection;
- required acknowledgement and durable-artifact coverage;
- dissent, abstention, missing-input and decision-owner coverage;
- deadlock, timeout, repeated-fingerprint and human-escalation behavior;
- accepted defect detection, rework, convergence and false agreement;
- input, cached input, output, message/artifact bytes, wall time and fan-in wait;
- exact join coverage and comparison against the smallest viable baseline.

Until runtime evidence exists, the policy remains structurally checked, not
runtime observed, effect enforced, or outcome accepted.

## Relationships

- `knowledge:operation:agent-workflow-pattern-selection-evaluation`
- `knowledge:operation:evidence-cross-validation`
- `knowledge:operation:event-driven-orchestration`
- `knowledge:operation:bounded-parallel-lane-planning`
- `knowledge:ai:prompt-design-quality-engineering`
- [Distributed work coordination governance](../../agent-loop/meta/agent-coordination-policy/distributed-work-coordination-governance.md)
- [Agent coordination policy operation](../../agent-loop/meta/agent-coordination-policy/agent-coordination-policy-governance-structure.md)

## Retrieval Cues

`agent consensus`, `multi-agent agreement`, `agent communication`, `agent
coordination`, `contract net`, `blackboard`, `publish subscribe`, `handoff`,
`mailbox`, `debate`, `quorum`, `consent`, `adjudication`, `negotiation`, `token
optimization`, `input context`, `prompt caching`, `artifact reference`.

## Unknowns And Conflicts

No current local cohort proves one communication topology or agreement
mechanism best across engineering tasks. Provider runtimes also use overlapping
terms such as handoff, supervisor, session, task and memory with non-equivalent
lifecycle semantics. Those mappings remain explicit and adapter-scoped.

The cited debate studies disagree in apparent benefit because models, tasks,
baselines, prompts, agreement rules and tuning differ. This page preserves that
conflict and requires local baseline evaluation. Vendor token observations,
cache behavior and compression benchmarks are not converted into universal
budgets. Runtime adoption, actual delivery reliability, accepted-outcome cost
and safe compression remain unmeasured until exact local joins exist.

## Invalidation And Refresh

Refresh when the six-mode/pattern vocabulary, agent-review modes,
work-coordination graph, A2A/FIPA standards, execution-surface capabilities,
prompt-caching semantics, context-delivery contract, observability joins, or
runtime adoption evidence changes. Re-evaluate mechanism guidance when a
representative exact-join cohort contradicts the expected quality/cost tradeoff.

## Non-Authority Boundary

This knowledge does not select or activate a workflow, create agents, send
messages, qualify participants, approve a proposal, accept an artifact,
integrate source, advance a phase, accept risk, or perform an effect.

## Change History

- 2026-08-23: Added the four-axis model, eight communication topologies, eight
  agreement mechanisms, bounded debate guidance, and input-context economics.
