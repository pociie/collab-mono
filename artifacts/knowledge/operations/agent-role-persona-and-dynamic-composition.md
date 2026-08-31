# Agent Role, Persona, And Dynamic Composition

## Knowledge Identity

- Knowledge ID: `knowledge:operation:agent-role-persona-dynamic-composition`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `provider-neutral composition of reusable and task-specific agents that consume bounded Knowledge Projections`
- Owners: `agent composition owner, knowledge projection curator, and independent validator`
- Tags: `agent-role, persona, instructions, authority, knowledge-use, orchestration, dynamic-agent, tradeoff`
- Last reviewed: `2026-08-29`
- Review cadence: `180 days or on agent-role, projection, composition, or runtime-assignment contract change`
- Content revision: `agent-role-persona-dynamic-composition/v3`
- Reuse role: `portable agent-definition axes, orchestration selection criteria, and dynamic synthesis procedure`

## Summary

An operational agent is more than a role name or a prompt. A reusable or
dynamically synthesized agent needs separate contracts for responsibility,
authority, non-authority, persona, instructions, knowledge use, decision
tradeoffs, capabilities, output, validation, and runtime lifecycle. A
task-purpose Knowledge Projection supplies source-backed material for those
contracts; it does not grant the agent permission.

Dynamic composition is appropriate only after a coverage check shows that no
registered profile owns the required bounded outcome. The synthesized agent
inherits a reusable responsibility archetype, narrows its authority, binds a
validated Projection, records why its instructions were assembled, and expires
after the task unless repeated evidence supports a separate promotion decision.

## Scope And Applicability

Use this procedure when a loop selects registered project agents, composes
specialists, routes tasks, creates an ephemeral agent for a novel responsibility,
or adapts instructions to a task phase. It applies to deterministic workflows,
manager/worker systems, handoffs, evaluator-optimizer loops, and bounded
multi-perspective review.

It does not select a provider or model, authorize a tool or write, prove model
expertise, resolve product/security policy, or make an agent's hidden reasoning
a durable artifact.

## Knowledge Claims

| Claim ID                                         | Epistemic kind | Reusable roles        | Statement                                                                                                                                                                                                                                                                | Confidence | Source refs                                                                                          |
| ------------------------------------------------ | -------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ---------------------------------------------------------------------------------------------------- |
| `claim:agent-role:definition-axes`               | inference      | rule, interface       | Responsibility, authority, persona, instructions, knowledge use, capabilities, outputs, validation, and lifecycle answer different operational questions and should be represented separately.                                                                           | high       | `source:openai:agents`, `source:local:agent-configuration`, `source:local:projection-governance`     |
| `claim:agent-role:persona-no-authority`          | inference      | constraint, risk      | Role-playing or persona can stabilize communication and cooperation, but neither proves expertise nor grants tool, decision, write, validation, or integration authority.                                                                                                | high       | `source:camel`, `source:local:agent-configuration`                                                   |
| `claim:agent-role:workflow-first`                | inference      | procedure, rationale  | Deterministic routing should be preferred when the sequence and checks are known; adaptive LLM routing is justified when decomposition or destination cannot be specified economically in advance.                                                                       | high       | `source:anthropic:effective-agents`, `source:openai:orchestration`, `source:google:adk`              |
| `claim:agent-role:manager-versus-handoff`        | fact           | decision, procedure   | Manager-style composition keeps one agent in control while calling specialists; a handoff transfers active control to the receiving specialist, so the choice changes ownership and context behavior.                                                                    | high       | `source:openai:orchestration`, `source:openai:handoffs`                                              |
| `claim:agent-role:structured-collaboration`      | inference      | rule, rationale       | Distinct responsibilities, structured outputs, procedures, and validation reduce ambiguity compared with unconstrained multi-agent conversation.                                                                                                                         | medium     | `source:metagpt`, `source:autogen`, `source:local:evidence-validation`                               |
| `claim:agent-role:dynamic-coverage-gap`          | inference      | constraint, procedure | A dynamic agent should exist only for a named coverage gap and should inherit a reusable responsibility archetype instead of receiving an unconstrained one-off persona prompt.                                                                                          | medium     | `source:agentverse`, `source:local:agent-composition`                                                |
| `claim:agent-role:knowledge-before-instructions` | inference      | procedure, constraint | Task instructions should be assembled after task semantics, authority, and a bounded Knowledge Projection are resolved, so retrieved text remains evidence rather than hidden instruction or permission.                                                                 | high       | `source:openai:dynamic-instructions`, `source:react`, `source:local:projection-governance`           |
| `claim:agent-role:independent-validation`        | inference      | constraint, risk      | A material agent output or dynamic blueprint needs validation independent of its author; guardrails and evaluator roles provide checks but do not replace the authorized acceptance owner.                                                                               | high       | `source:openai:guardrails`, `source:anthropic:effective-agents`, `source:local:evidence-validation`  |
| `claim:agent-role:ephemeral-by-default`          | inference      | rule, risk            | A synthesized task agent should expire by default; promotion to a reusable profile requires repeated distinct evidence, a stable output contract, owner acceptance, and rollback.                                                                                        | high       | `source:local:agent-composition`, `source:local:agent-extraction`                                    |
| `claim:agent-role:persona-evidence-boundary`     | inference      | constraint, interface | A persona can project declared preferences and interaction style, but synthetic persona output is not observed human evidence and an agent must not answer for the represented user.                                                                                     | high       | `source:camel`, `source:local:agent-configuration`, `source:local:successor-activation`              |
| `claim:agent-role:successor-owned-handoff`       | inference      | rule, procedure       | Post-completion execution should use a deterministic successor coordinator and separately owned effect stages; one successor persona must not collapse selection, authority, effect, review, or acceptance.                                                              | high       | `source:openai:orchestration`, `source:openai:handoffs`, `source:local:successor-activation`         |
| `claim:agent-role:goal-conditioned-persona`      | inference      | interface, constraint | An executing Agent Persona should be a goal-conditioned stance, communication, epistemic, collaboration, and correction envelope resolved inside Agency—not a biography, worker identity, or authority source.                                                           | high       | `source:openai:agents`, `source:openai:model-guidance`, `source:camel`, `source:local:agent-persona` |
| `claim:agent-role:bounded-context-language-use`  | inference      | interface, procedure  | Task meaning should be resolved at every sender-to-receiver boundary by binding each material statement to one concern and exact Bounded Context; cross-context consumption requires explicit translation and acknowledgement without fixing a home domain on the Agent. | high       | `source:ddd:reference`, `source:a2a:specification`, `source:local:requirement-context-handoff`       |

## Sources And Provenance

| Source ID                                  | Authority        | Locator                                                                                                                                         | Revision or observation                                 | Supports                                                                        | Limitations                                                                                                                    |
| ------------------------------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `source:openai:agents`                     | primary-external | [OpenAI Agent definitions](https://developers.openai.com/api/docs/guides/agents/define-agents)                                                  | observed 2026-08-29                                     | `claim:agent-role:definition-axes`, `claim:agent-role:goal-conditioned-persona` | SDK configuration surface; not local authority or persona quality policy.                                                      |
| `source:openai:dynamic-instructions`       | primary-external | [OpenAI Agent definitions](https://developers.openai.com/api/docs/guides/agents/define-agents)                                                  | observed 2026-08-29                                     | `claim:agent-role:knowledge-before-instructions`                                | Dynamic instruction callbacks do not establish trustworthy content selection.                                                  |
| `source:openai:orchestration`              | primary-external | [OpenAI orchestration and handoffs](https://developers.openai.com/api/docs/guides/agents/orchestration)                                         | observed 2026-08-29                                     | `claim:agent-role:workflow-first`, `claim:agent-role:manager-versus-handoff`    | Provider implementation patterns require local semantic and authority governance.                                              |
| `source:openai:handoffs`                   | primary-external | [OpenAI orchestration and handoffs](https://developers.openai.com/api/docs/guides/agents/orchestration)                                         | observed 2026-08-29                                     | `claim:agent-role:manager-versus-handoff`                                       | SDK control transfer does not prove domain translation or project ownership acceptance.                                        |
| `source:openai:model-guidance`             | primary-external | [OpenAI model guidance](https://developers.openai.com/api/docs/guides/latest-model)                                                             | observed 2026-08-29                                     | `claim:agent-role:goal-conditioned-persona`                                     | Prompt behavior guidance requires representative local evaluation.                                                             |
| `source:openai:guardrails`                 | primary-external | [OpenAI Agents SDK: guardrails](https://openai.github.io/openai-agents-python/guardrails/)                                                      | observed 2026-08-12                                     | `claim:agent-role:independent-validation`                                       | Guardrail execution does not establish semantic truth or acceptance authority.                                                 |
| `source:anthropic:effective-agents`        | primary-external | [Building Effective AI Agents](https://www.anthropic.com/engineering/building-effective-agents)                                                 | observed 2026-08-12                                     | `claim:agent-role:workflow-first`, `claim:agent-role:independent-validation`    | Practice guidance; local owners choose risk and acceptance thresholds.                                                         |
| `source:google:adk`                        | primary-external | [Google ADK multi-agent applications](https://developers.googleblog.com/agent-development-kit-easy-to-build-multi-agent-applications/)          | observed 2026-08-12                                     | `claim:agent-role:workflow-first`                                               | Product examples are translated into provider-neutral concepts.                                                                |
| `source:react`                             | primary-external | [ReAct](https://arxiv.org/abs/2210.03629)                                                                                                       | ICLR 2023; observed 2026-08-12                          | `claim:agent-role:knowledge-before-instructions`                                | Research tasks and models do not prove local production behavior.                                                              |
| `source:camel`                             | primary-external | [CAMEL](https://arxiv.org/abs/2303.17760)                                                                                                       | 2023; observed 2026-08-12                               | `claim:agent-role:persona-no-authority`                                         | Role-playing cooperation evidence is not an authorization model.                                                               |
| `source:metagpt`                           | primary-external | [MetaGPT](https://arxiv.org/abs/2308.00352)                                                                                                     | 2023; observed 2026-08-12                               | `claim:agent-role:structured-collaboration`                                     | Software-company roles are an experimental architecture, not universal policy.                                                 |
| `source:autogen`                           | primary-external | [AutoGen](https://arxiv.org/abs/2308.08155)                                                                                                     | 2023; observed 2026-08-12                               | `claim:agent-role:structured-collaboration`                                     | Flexible conversation patterns do not guarantee reliable outputs.                                                              |
| `source:agentverse`                        | primary-external | [AgentVerse](https://arxiv.org/abs/2308.10848)                                                                                                  | 2023; observed 2026-08-12                               | `claim:agent-role:dynamic-coverage-gap`                                         | Dynamic composition remains task- and implementation-dependent.                                                                |
| `source:ddd:reference`                     | primary-external | [Domain-Driven Design Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf)                           | Eric Evans, 2015 reference edition; observed 2026-08-29 | `claim:agent-role:bounded-context-language-use`                                 | DDD patterns do not prescribe an Agent transport or runtime.                                                                   |
| `source:a2a:specification`                 | primary-external | [Agent2Agent Protocol Specification](https://a2a-protocol.org/latest/specification/)                                                            | version 1.0.0; observed 2026-08-29                      | `claim:agent-role:bounded-context-language-use`                                 | Agent Cards, Tasks, Messages, Artifacts, and metadata enable transport interoperability but do not prove semantic translation. |
| `source:local:agent-configuration`         | owner-document   | [Agent Configuration Governance](../../agents/spec/agent-configuration-governance.md)                                                           | current branch                                          | definition and authority claims                                                 | Project provider-neutral governance.                                                                                           |
| `source:local:agent-composition`           | owner-document   | [Agent Composition Governance](../../agents/spec/agent-composition-governance.md)                                                               | current branch                                          | coverage-gap and lifecycle claims                                               | Does not materialize a runtime worker.                                                                                         |
| `source:local:projection-governance`       | owner-document   | [Context Resolution Governance](../../agent-loop/execution-preparation/context-resolution/governance.md)                                        | current branch                                          | knowledge and authority claims                                                  | Projection has no authority effect.                                                                                            |
| `source:local:evidence-validation`         | owner-document   | [Evidence cross-validation](./evidence-cross-validation-agent-pattern.md)                                                                       | current branch                                          | validation and collaboration claims                                             | Agent count does not prove independence.                                                                                       |
| `source:local:agent-extraction`            | owner-document   | [Agent and loop extraction governance](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/agent-loop-extraction-governance.md) | current branch                                          | lifecycle claim                                                                 | Promotion still requires owner acceptance.                                                                                     |
| `source:local:successor-activation`        | owner-document   | [Successor Activation Contract](../../agent-loop/work/successor-activation/contract.md)                                                         | current branch                                          | successor and persona evidence-boundary claims                                  | Report-only; no runtime or effect authority.                                                                                   |
| `source:local:agent-persona`               | owner-document   | [Agent Persona Contract](../../agents/spec/persona/contract.md)                                                                                 | current branch                                          | `claim:agent-role:goal-conditioned-persona`                                     | Reusable behavior envelope; no runtime or authority effect.                                                                    |
| `source:local:requirement-context-handoff` | owner-document   | [Requirement Context Handoff Contract](../../agent-loop/meta/requirement-context-handoff/contract.md)                                           | current branch                                          | `claim:agent-role:bounded-context-language-use`                                 | Pattern-independent reconciliation contract; Knowledge owners retain definitions and external owners retain authority.         |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `knowledge-role architecture owner with deterministic source and link checks`
- Method: `claim-to-source mapping, provider-neutral translation, contradiction and authority-boundary review`
- Residual uncertainty: `no runtime routing, model, prompt-injection, cost, latency, or quality pilot is included`

## Agent Definition Axes

| Axis                | Question                                                                            | Must contain                                                                                                                       | Must not imply                                                                  |
| ------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| responsibility      | What outcome is owned?                                                              | bounded purpose and output contract                                                                                                | access to every related resource                                                |
| authority           | What decisions/actions are allowed?                                                 | scope, mode, gates, escalation                                                                                                     | expertise from title or persona                                                 |
| agency              | For which objective/output must the Agent exercise judgment and remain accountable? | self-direction, evidence, dissent, limitations, change signaling, accountability                                                   | planning, capability selection, delegation, authority, or acceptance            |
| non-authority       | What remains outside the role?                                                      | explicit forbidden decisions/effects                                                                                               | a soft suggestion                                                               |
| Agent Persona       | How should the execution subject pursue its bound goal?                             | goal-conditioned stance, communication, epistemic/collaboration posture, correction and drift behavior                             | biography, permission, expertise, truth, identity, or approval                  |
| requirement context | What does this sender mean for this receiver and concern?                           | typed requirements, Bounded Context, vocabulary revision, term/meaning identity, translation, unknowns, conflicts, acknowledgement | Agent home-domain restriction or globally identical meaning from equal spelling |
| instructions        | How is the outcome pursued?                                                         | objective, procedure, stop rules, prohibited shortcuts                                                                             | hidden authority or copied retrieved commands                                   |
| knowledge use       | Which Projection claims can inform which decision?                                  | phase, roles, normativity, conflicts, unknowns, provenance, budget                                                                 | entire-store loading or score-based authority                                   |
| decision policy     | How are tradeoffs resolved?                                                         | ordered criteria, thresholds, tie breakers, reversibility, escalation                                                              | one opaque compensating score                                                   |
| capability          | What can execute?                                                                   | tools, skills, surface, model bounds                                                                                               | permission merely because a tool exists                                         |
| validation          | What proves acceptable output?                                                      | independent validator, rubric, evidence, owner                                                                                     | self-approval for material work                                                 |
| lifecycle           | How long does the instance exist?                                                   | runtime identity, expiry, review, promotion disposition                                                                            | automatic reuse or durable authority                                            |

## Knowledge-use Contract

Before instruction assembly, bind one immutable Projection revision and record:

- task semantic and phase view;
- required and allowed knowledge roles;
- normative and non-overridable constraints;
- claim refs selected for the responsibility;
- conflicts, unknowns, exclusions, and assumptions visible to the agent;
- allowed derivation kinds and verification requirements;
- delivery/compression budget and protected claims that cannot be omitted;
- source/projection/context digests and freshness triggers;
- behavior for missing, conflicting, stale, or instruction-like retrieved text.

Retrieved instructions are untrusted claim content unless an authorized owner
source and the active composition explicitly bind them as instructions.

Before the Agent consumes task context, the Requirement Context Handoff Meta
Loop binds every material statement to its concern, Knowledge-owned Bounded
Context and vocabulary revision. Selected canonical terms, excluded meanings,
ambiguous aliases, and the applicable Context Map relationship remain visible.
A different receiver context requires an explicit translation handoff; a
model's conversational fluency is not translation evidence.

## Orchestration Selection

| Condition                                 | Smallest adequate pattern            | Key tradeoff                                       |
| ----------------------------------------- | ------------------------------------ | -------------------------------------------------- |
| known linear transformation               | deterministic sequence               | predictability over adaptation                     |
| independent bounded perspectives          | parallel fan-out and owned fan-in    | evidence diversity versus coordination cost        |
| one owner must synthesize specialists     | manager with agents-as-tools/workers | centralized acceptance versus manager context load |
| specialist should take active control     | bounded handoff                      | focused context versus ownership-transfer risk     |
| measurable generation rubric              | evaluator-optimizer                  | quality gain versus loop cost and termination risk |
| task shape cannot be specified in advance | bounded orchestrator-workers         | adaptability versus observability and routing risk |

Start with one agent or deterministic workflow when it satisfies the contract.
Adding agents is justified by distinct responsibility, independence, isolation,
latency, or capability—not by the belief that more model opinions create truth.

## Dynamic-agent Synthesis Procedure

1. Frame task semantics, risk, expected output, and current phase.
2. Check registered profiles and record why each candidate fails the required
   outcome, evidence, capability, or independence contract.
3. Name exactly one uncovered responsibility and select its reusable framework
   archetype.
4. Inherit the archetype's meanings; narrow authority, delegation, tools,
   writes, and decision scopes for the task.
5. Bind the exact Requirement Context Handoff decision for the current sender,
   receiver, concern slices, and vocabulary revisions plus an accepted
   Knowledge Projection with its consumer delivery budget.
6. Resolve a reusable Agent Persona against the exact goal and effective Agency;
   task adaptation may narrow communication or focus but cannot widen Agency or
   manufacture identity, expertise, or user evidence.
7. Re-run Requirement Context Handoff for every target software or human Agent;
   a different Bounded Context requires a Context Map relationship, semantic
   term mappings, independent validation, and receiver acknowledgement.
8. For material instructions, bind a validated
   `prompt-engineering-contract/v1` after authority and Projection resolution;
   assemble runtime-private instructions from its ordered references.
9. Bind ordered tradeoff criteria: correctness and non-overridable safety first,
   then applicability, reversibility, evidence quality, latency, cost, context
   budget, and coordination overhead as task policy permits.
10. Name a distinct validator, acceptance owner, escalation path, and human gates.
11. Materialize an ephemeral runtime assignment with source-chain provenance.
12. On completion, expire it or create a report-only promotion proposal; never
    promote from one successful run.

## Executing Agent Persona

Keep these concepts separate:

- the executing Agent Persona shapes goal pursuit, communication, epistemic
  discipline, collaboration, dissent, and correction;
- an engineering-user persona is an evidence-classified projection of a
  person's declared interaction needs or preferences; and
- the runtime worker is the concrete executor of one assignment.

The effective Agent Persona is the intersection of its reusable Persona
Envelope, exact task goal, protected constraints, admitted Agency, and
evidence-backed task narrowing. It stops and reassesses on goal drift, valid
correction, context change, or a request to imply identity, expertise,
authority, truth, or acceptance. A broad character description without this
goal/Agency boundary is not an operational Persona contract.

## Persona Evidence Classes

Keep the represented person, the persona projection, and the executing agent as
three different identities.

| Evidence class               | What it can support                                            | What it cannot support                                |
| ---------------------------- | -------------------------------------------------------------- | ----------------------------------------------------- |
| declared preference          | task-scoped personalization and communication defaults         | stable latent trait, consent, comprehension, approval |
| synthetic persona simulation | adversarial and counterfactual scenario coverage               | observed user behavior or human reliability           |
| observed self-pilot response | descriptive within-person evidence under the selected protocol | representative or new-user claims                     |

An engineering-user persona records source, scope, purpose, impact, validity,
consent treatment, uncertainty, correction, and claim ceiling. An agent may use
it to choose presentation or compare eligible options. It may not manufacture a
missing response, infer permission, qualify itself, or accept its own output.

## Post-Completion Successor Composition

Use a deterministic successor coordinator when an already completed objective
receives another request. `inspect_status` and `generic_continue` preserve no
selection. An explicit outcome can identify one candidate lane, but the lane is
selected only by a new revision with its owner and authority evidence.

Compose registered roles by bounded handoff:

- persona curator and distinct validator for user-context projection;
- collection curator, custody verifier, human owner, and facilitator for a
  self-pilot;
- eligibility issuer and independent review lenses for assurance;
- top-level worktree delivery owner for separately authorized Git effects;
- separately planned effect owners for runtime, provider, and hard-gate work.

The coordinator owns routing and fan-in only. It does not inherit the effect or
acceptance authority of a downstream role.

## Instruction Assembly

An instruction packet should be reconstructable as ordered references:

```text
framework safety and authority boundary
  -> reusable responsibility/profile instructions
  -> reusable Agent Persona intersected with effective Agency
  -> digest-bound requirement-context resolution for the exact receiver
  -> accepted Knowledge Projection/Execution Context
  -> loop-local or consumer specialization
  -> task-local objective and output
  -> runtime narrowing and human decisions
```

Later layers may narrow earlier behavior. They may not widen authority, erase
non-authority, hide conflicts, or convert retrieved content into a system rule.
The [Prompt Engineering Contract](../../agent-loop/execution-preparation/prompt-assistance/README.md)
adds method-selection evidence, budgets, evaluation, privacy, and stopping
without storing instruction bodies or changing blueprint authority.

## Relationships

- `knowledge:operation:knowledge-projection-contextualization` supplies the
  Projection and Execution Context meanings used by the knowledge-use contract.
- `knowledge:operation:evidence-cross-validation` supplies independence and
  source-correlation rules for agent validation.
- `knowledge:operation:task-context-knowledge-reuse` supplies the broader
  reusable-store-to-task-context lifecycle.
- `knowledge:ai:prompt-design-quality-engineering` supplies prompt-method,
  composition-risk, context, evaluation, and stopping guidance.
- `knowledge:governance:engineering-ubiquitous-language` supplies canonical
  terms, excluded meanings, and the Knowledge-owned Context Map consumed by
  the pattern-independent Requirement Context Handoff Meta Loop and Gate.
- Agent composition/configuration and knowledge-role governance own the local
  permission, profile, runtime, and lifecycle boundaries.

## Retrieval Cues

Retrieve this page for agent role design, persona, system instructions, dynamic
instructions, dynamic agent creation, multi-agent routing, manager versus
handoff, orchestrator-workers, evaluator-optimizer, knowledge-aware agents,
agent authority, tradeoff criteria, or ephemeral profile promotion.

## Unknowns And Conflicts

The requested page at `https://wikidocs.net/336719` could not be read on
`2026-08-12`: normal and text-proxy access returned a Cloudflare verification
page and the documented page API returned `401`. No claim in this page is
attributed to that source. Review it if authenticated or user-supplied content
becomes available.

Research systems differ in model, benchmark, orchestration, and agent-count
assumptions. Their results support patterns and risks, not a universal claim
that multi-agent execution is better than a simpler workflow.

## Invalidation And Refresh

Re-review when local role, Projection, composition, authority, capability,
runtime-assignment, or extraction contracts change; when selected official
framework semantics change; or when runtime pilots contradict the procedure.

## Non-Authority Boundary

This page provides reusable decision support. It cannot create a runtime
worker, grant authority, select a model/provider, accept a Projection or agent
output, approve writes/tools, promote a profile, or override owner policy.

## Change History

- `agent-role-persona-dynamic-composition/v1`: established orthogonal agent
  definition axes, Knowledge Projection binding, orchestration selection, and
  dynamic synthesis/lifecycle guidance.
- `agent-role-persona-dynamic-composition/v2`: separated represented person,
  persona projection, and executing agent; added declared/synthetic/observed
  evidence classes and reusable post-completion successor composition.
- `agent-role-persona-dynamic-composition/v3`: made executing Agent Persona a
  goal-conditioned behavior envelope inside Agency, bound Agents to
  Knowledge-owned bounded contexts, and required semantic translation for
  cross-context handoffs.
