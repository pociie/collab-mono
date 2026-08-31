# Reusable Artifact Lifecycle And Capability Admission

## Knowledge Identity

- Knowledge ID: `knowledge:operation:reusable-artifact-lifecycle-capability-admission`
- Knowledge type: `system`
- Status: `current`
- Scope: `reusable AI-engineering artifacts, Skills, tools, MCP surfaces, context, memory, evaluation, and lifecycle`
- Owners: `loop-architecture, reusable-component, external-tool, knowledge, security, and independent-validation owners`
- Tags: `reuse, artifacts, skills, tools, mcp, context, memory, provenance, observability, lifecycle`
- Last reviewed: `2026-08-23`
- Review cadence: `90 days or on Agent Skills, MCP, OpenTelemetry GenAI, supply-chain, or local contract change`
- Content revision: `reusable-artifact-lifecycle-capability-admission/v1`
- Reuse role: `artifact lifecycle, external capability qualification, and adopt-wrap-build decision support`

## Summary

Reusable AI-engineering components should be managed as versioned
responsibilities with explicit consumers, interfaces, evidence, failure and
recovery behavior, provenance, lifecycle, and retirement. Reuse is not proved
by duplication, popularity, installation, or one successful run. External
Skills, tools, and MCP servers add executable instruction, data-disclosure,
authorization, compatibility, and supply-chain risk, so discovery,
qualification, binding, execution, and effect acceptance remain separate
decisions.

The most portable approach is to reuse an existing local responsibility first,
compose or improve it second, adopt and locally wrap qualified external
capabilities third, and build a new internal Skill, tool, or MCP server only
for a stable residual gap with representative consumers and lifecycle owners.

## Scope And Applicability

Use this page when a loop, agent, Skill, contract, knowledge item, context
projection, memory policy, tool adapter, MCP binding, template, or dynamic
blueprint is being considered for reuse, material improvement, external
adoption, internal construction, promotion, supersession, or retirement.

It applies to provider-neutral source governance and external capability
qualification. It does not define provider credentials, live installation,
runtime assignment, current personal preference, effect authority, accepted
protocol support, or organization risk tolerance. Re-read current owner
sources and local installed capability before a material decision.

## Knowledge Claims

| Claim ID                                     | Epistemic kind | Reusable roles       | Statement                                                                                                                                                                                                 | Confidence | Source refs                                                                                         |
| -------------------------------------------- | -------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------- |
| `claim:reuse:stable-responsibility`          | inference      | rule, interface      | The reusable unit should be a stable responsibility and interface rather than an incidental file, transcript, task history, or runtime assignment.                                                        | high       | `source:local:responsibility`, `source:local:composition`                                           |
| `claim:reuse:noncompensatory-gates`          | inference      | rule, constraint     | Ownership, authority, privacy, security, provenance, compatibility, and recovery are mandatory gates that a favorable aggregate score must not offset.                                                    | high       | `source:nist:genai-profile`, `source:local:rubric`                                                  |
| `claim:skill:progressive-disclosure`         | fact           | interface            | Agent Skills separates metadata, activated instructions, and on-demand resources, enabling bounded context use when local packages preserve that structure.                                               | high       | `source:agent-skills:specification`                                                                 |
| `claim:skill:format-not-admission`           | inference      | constraint, risk     | A format-valid Skill is not operationally admitted until its instructions, scripts, effects, compatibility, provenance, validation, and rollback are reviewed.                                            | high       | `source:agent-skills:specification`, `source:slsa:provenance`                                       |
| `claim:mcp:revision-bound-compatibility`     | fact           | interface, risk      | MCP `2026-07-28` uses a stateless core and revision-specific discovery, authorization, caching, and extension behavior, so bindings must record protocol compatibility.                                   | high       | `source:mcp:2026-07-28`                                                                             |
| `claim:mcp:registry-not-trust`               | inference      | constraint, risk     | Official Registry discovery is useful evidence but preview status, external package custody, and immutable version metadata mean registry presence cannot substitute for trust.                           | high       | `source:mcp:registry-faq`, `source:mcp:registry-quickstart`                                         |
| `claim:observability:versioned-adapter`      | inference      | interface, risk      | OpenTelemetry GenAI agent and tool conventions are useful mapping targets, but development status and sensitive opt-in content require a versioned, privacy-aware adapter.                                | high       | `source:otel:genai-agent-spans`                                                                     |
| `claim:supply-chain:provenance`              | fact           | evidence             | Verifiable provenance records where, when, and how an artifact was produced and links outputs to source and dependencies.                                                                                 | high       | `source:slsa:provenance`                                                                            |
| `claim:lifecycle:govern-map-measure-manage`  | inference      | procedure, risk      | Reusable component governance should connect design and mapping, measurement, operation, incident response, improvement, and decommissioning across the lifecycle.                                        | high       | `source:nist:genai-profile`, `source:local:lifecycle`                                               |
| `claim:retrieval:hybrid-and-rerank`          | fact           | interface, evidence  | Contextual lexical and embedding retrieval plus reranking can reduce retrieval failures compared with one retrieval path, but the result depends on corpus, chunking, model, and evaluation conditions.   | high       | `source:anthropic:contextual-retrieval`                                                             |
| `claim:retrieval:rank-fusion-boundary`       | inference      | procedure, risk      | Reciprocal Rank Fusion is appropriate only after two or more independent rankers exist and are evaluated; it should not manufacture a score from one deterministic evidence stream.                       | high       | `source:rrf:sigir-2009`, `source:local:capability-lifecycle`                                        |
| `claim:context:bounded-progressive`          | inference      | procedure, risk      | Relevant evidence should be selected and progressively disclosed instead of placing the entire corpus in one long context; protected constraints should remain visible at intake and decision settlement. | high       | `source:lost-middle:tacl`, `source:agent-skills:specification`, `source:local:capability-lifecycle` |
| `claim:workflow:bounded-pattern-composition` | inference      | procedure, interface | Pipeline, fan-out/fan-in, conditional specialist routing, and generator-validator patterns should be composed by task topology while preserving specialist ownership and independent validation.          | high       | `source:anthropic:effective-agents`, `source:local:workflow-patterns`                               |

## Sources And Provenance

| Source ID                               | Authority        | Locator                                                                                                                                                   | Revision or observation    | Supports                                                                         | Limitations                                                                                                             |
| --------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `source:agent-skills:specification`     | primary-external | [Agent Skills specification](https://agentskills.io/specification)                                                                                        | observed 2026-08-23        | `claim:skill:progressive-disclosure`, `claim:skill:format-not-admission`         | `allowed-tools` is experimental and format validation does not prove local admission.                                   |
| `source:mcp:2026-07-28`                 | primary-external | [MCP 2026-07-28 specification release](https://blog.modelcontextprotocol.io/posts/2026-07-28/)                                                            | `2026-07-28`               | `claim:mcp:revision-bound-compatibility`                                         | Local runtimes and servers may support different protocol revisions.                                                    |
| `source:mcp:registry-faq`               | primary-external | [Official MCP Registry FAQ](https://modelcontextprotocol.io/registry/faq)                                                                                 | observed 2026-08-23        | `claim:mcp:registry-not-trust`                                                   | Registry is preview; metadata versions are immutable after publication and cannot currently be unpublished.             |
| `source:mcp:registry-quickstart`        | primary-external | [Official MCP Registry publishing guide](https://modelcontextprotocol.io/registry/quickstart)                                                             | observed 2026-08-23        | `claim:mcp:registry-not-trust`                                                   | Registry hosts metadata rather than server artifacts; underlying packages remain separate dependencies.                 |
| `source:otel:genai-agent-spans`         | primary-external | [OpenTelemetry GenAI agent and framework spans](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md) | development                | `claim:observability:versioned-adapter`                                          | Conventions are not stable; content-bearing attributes can be sensitive and opt-in.                                     |
| `source:slsa:provenance`                | primary-external | [SLSA Provenance](https://slsa.dev/spec/v1.2/provenance)                                                                                                  | `v1.2` observed 2026-08-23 | `claim:skill:format-not-admission`, `claim:supply-chain:provenance`              | Provenance does not by itself prove runtime safety, maintainer trust, or authorization.                                 |
| `source:nist:genai-profile`             | primary-external | [NIST AI RMF Generative AI Profile](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf)                                                               | `NIST.AI.600-1`            | `claim:reuse:noncompensatory-gates`, `claim:lifecycle:govern-map-measure-manage` | Voluntary cross-sector guidance; local policy owns exact gates and risk tolerance.                                      |
| `source:local:responsibility`           | owner-document   | [Workflow, Loop, And Agent Responsibility Governance](../../loop-architecture/spec/workflow-loop-agent-responsibility-governance.md)                      | current branch revision    | `claim:reuse:stable-responsibility`                                              | Defines local Workflow, Loop, and Agent boundaries, not every specialization.                                           |
| `source:local:composition`              | owner-document   | [Composition Improvement Review](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/reusable-artifact-improvement-governance.md)                                                | current branch revision    | `claim:reuse:stable-responsibility`                                              | Report-only improvement classification does not accept source change.                                                   |
| `source:local:rubric`                   | owner-document   | [Engineering Decision Rubric Contract](../../agent-loop/assessment/engineering-evaluation/decision-rubric/contract.md)                                    | current branch revision    | `claim:reuse:noncompensatory-gates`                                              | A rubric result grants no authority.                                                                                    |
| `source:local:lifecycle`                | owner-document   | [Reusable Loop Package Lifecycle](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/lifecycle/loop-package-lifecycle.md)                | current branch revision    | `claim:lifecycle:govern-map-measure-manage`                                      | Reusable source lifecycle requires separate runtime and owner evidence.                                                 |
| `source:anthropic:contextual-retrieval` | primary-external | [Contextual Retrieval](https://www.anthropic.com/engineering/contextual-retrieval)                                                                        | observed 2026-08-23        | `claim:retrieval:hybrid-and-rerank`                                              | Provider experiments do not prove the same gain on this repository corpus or authorize model/embedding data disclosure. |
| `source:rrf:sigir-2009`                 | primary-external | [Reciprocal Rank Fusion](https://research.google/pubs/reciprocal-rank-fusion-outperforms-condorcet-and-individual-rank-learning-methods/)                 | SIGIR 2009                 | `claim:retrieval:rank-fusion-boundary`                                           | Rank fusion combines ranked lists; it does not validate source truth, authority, or mandatory gates.                    |
| `source:lost-middle:tacl`               | primary-external | [Lost in the Middle](https://aclanthology.org/2024.tacl-1.9/)                                                                                             | TACL 2024                  | `claim:context:bounded-progressive`                                              | Positional effects vary by model and task; local evaluation remains required.                                           |
| `source:anthropic:effective-agents`     | primary-external | [Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents)                                                              | observed 2026-08-23        | `claim:workflow:bounded-pattern-composition`                                     | Workflow examples are design guidance, not local agent authority or acceptance policy.                                  |
| `source:local:capability-lifecycle`     | owner-document   | [Reusable Artifact Capability Lifecycle Contract](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/contract.md)                        | current branch revision    | `claim:retrieval:rank-fusion-boundary`, `claim:context:bounded-progressive`      | Initial deterministic selector is report-only and lexical/graph based.                                                  |
| `source:local:workflow-patterns`        | owner-document   | [Workflow Pattern Registry Contract](../../agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/contract.md)                           | current branch revision    | `claim:workflow:bounded-pattern-composition`                                     | Pattern registration and execution authority remain separate.                                                           |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `reusable-artifact evidence curator and external-capability contract reviewer roles`
- Method: `official-source comparison, local owner-contract mapping, contradiction review, lifecycle analysis, and privacy/non-authority review`
- Residual uncertainty: `external formats and protocols continue to evolve; local pilot, runtime compatibility, supply-chain, and independent integration review remain required before operating adoption`

## Capability Gap Record

Collect one bounded record before searching or building:

- requested consumer and outcome;
- current reusable inventory revision;
- exact uncovered responsibility or capability;
- why reuse, composition, or improvement does not close the gap;
- data classification and effect class;
- compatibility and lifecycle constraints;
- candidate categories and searched owner sources;
- decision deadline, refresh trigger, and blocking state.

A broad desire for “more automation” or “an MCP” is not a stable gap.

## Goal-Aware Discovery Algorithm

Use a staged algorithm whose intermediate evidence is reconstructable:

1. Bind the request to the exact inventory source-snapshot digest.
2. Apply mandatory base-class, scope, authority, privacy, security, effect,
   and required-fact gates.
3. Resolve exact artifact ids and canonical source refs.
4. Expand the closed artifact relationship graph with a visited set and an
   explicit depth bound.
5. Match normalized objective and capability terms over stable ids, source
   members, consumer refs, and validation refs.
6. Sort lexicographically by direct/relationship/lexical evidence tier, graph
   distance, matched-term count, stable id, and source digest.
7. Return selected, rejected, and unresolved facts plus the residual gap.

This is the current baseline because the repository has reproducible ids,
paths, digests, and relationship edges but incomplete purpose cards and no
accepted embedding index. Add BM25 when lexical recall has a representative
corpus and relevance labels. Add embedding retrieval only after privacy,
model/version, storage, refresh, and reproducibility decisions. Add reranking
only with bounded candidate and latency budgets. Add Reciprocal Rank Fusion
only after at least two independently evaluated rankers exist. None of these
ranking mechanisms may override mandatory gates or become authority.

## Context Assembly Mechanism

Disclose inventory metadata first, then the selected responsibility card or
entrypoint, then only the source required for the current decision. Allocate
separate item, byte/token, relationship-depth, and round budgets. Repeat
protected constraints in the initial intake and final settlement packet; do
not rely on their placement in the middle of a long context. Evaluate retrieval
quality with direct, graph, lexical, stale, conflict, missing-fact, and
position-shift cases rather than assuming a larger context is sufficient.

## Agent And Loop Composition

Use a pipeline for intake, gates, and settlement; fan-out/fan-in for independent
context, knowledge, memory, artifact, Skill, and external-surface packets;
conditional specialist routing for material gaps; and generator-validator for
new internal components. Keep the assessor separate from the independent
validator. Use a supervisor only after policy narrows an otherwise unbounded
candidate family, and use hierarchy only for exact framework/team/personal
ownership—not path shape, role name, or current assignment.

## Candidate Comparison

Compare external and internal candidates on separate dimensions:

- responsibility and consumer fit;
- interface and version compatibility;
- source, publisher, maintainer, license, package, release, and digest;
- instruction, executable, dependency, network, filesystem, credential, and
  data-disclosure surface;
- capability discovery and least-privilege binding;
- read/write/external-effect classification, approval, receipt, and read-back;
- timeout, idempotency, cancellation, retry, failure, recovery, and outage;
- evaluation, observability, privacy, cost, update, rollback, and retirement;
- expected net reuse value after integration and maintenance cost.

Keep mandatory gates separate from comparative criteria. When a material fact
is unavailable, return `require_context` or reject the candidate; do not fill
the field from popularity or agent confidence.

## Adopt, Wrap, Or Build

### Adopt

Adopt an external Skill or capability directly only when its complete surface
is narrow, versioned, portable, validated, and compatible with local authority,
privacy, failure, and rollback policy.

### Wrap

Prefer a local adapter when the external capability is useful but provider
identity, schema, effect reconciliation, compatibility, telemetry, or fallback
must be translated. The adapter owns translation and receipts, not the domain
decision or approval.

### Build A Skill

Build a local Skill when one repeatable procedure appears in representative
contexts, has an exact trigger, bounded inputs and outputs, known failure
behavior, progressive disclosure, deterministic helpers where useful, and a
portable validation path.

### Build A Tool

Build a local deterministic tool when repeated mechanical work can be tested
more reliably than prose and the repository owns its inputs, outputs, and
failure semantics. Prefer report generation or validation before mutation.

### Build An MCP Server

Build an MCP server only for a stable cross-runtime capability with more than
one independent consumer, a protocol-shaped interface, explicit authorization
and data custody, operational ownership, observability, version negotiation,
fallback, migration, and retirement. Do not create a server merely to expose a
single local script.

## Observability Boundary

Local observations should preserve exact high-cardinality refs in trace or
evidence records while metrics use bounded dimensions. Useful operations
include agent invocation, workflow or plan execution, tool execution, MCP
request, retrieval, context transition, memory operation, validation,
recovery, and settlement.

Do not capture prompt, completion, tool argument, tool result, retrieved
content, personal preference, or memory content by default. When content is
essential for a bounded diagnostic, require opt-in classification, access,
retention, and deletion decisions.

## Transformation And Evaluation

External source material was summarized into provider-neutral claims and
mapped to local owner contracts. The transformation is lossy: examples,
provider-specific API detail, and complete security guidance are intentionally
excluded. Material uses must re-open the exact current source and bind its
revision.

Evaluate this guidance with representative local responsibility cards,
external Skill/tool/MCP candidates, stale-version and unavailable-source
cases, privacy-negative fixtures, and adopt/wrap/build counterexamples. A
passing page fitness check proves structure and source linkage only.

## Relationships

- `knowledge:operation:external-tool-context-acquisition`
- `knowledge:operation:external-tool-consumer-adoption-levels`
- `knowledge:operation:runtime-generated-loop-agent-artifacts`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:agentic-workspace-runtime-memory`
- `knowledge:ai:prompt-design-quality-engineering`
- [Reusable Artifact Improvement Governance](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/reusable-artifact-improvement-governance.md)
- [Reusable Artifact Improvement Program](../../../docs/plan/agent-operation/reusable-artifact-improvement-program/00-roadmap.md)

## Retrieval Cues

`reusable artifact`, `artifact inventory`, `responsibility card`, `reuse
assessment`, `Skill admission`, `external skill`, `tool qualification`, `MCP
server`, `MCP registry`, `adopt wrap build`, `capability gap`, `artifact
promotion`, `artifact retirement`, `context projection`, `memory policy`,
`supply-chain provenance`, `agent observability`.

## Unknowns And Conflicts

The Agent Skills format can standardize packaging without standardizing local
operational admission. MCP protocol and Registry behavior continue to evolve,
and an installed client may support a different revision from a candidate
server. OpenTelemetry GenAI agent conventions remain in development. Treat
these as version and applicability constraints rather than selecting one
universal external surface.

Local use counts and current artifact totals are incomplete proxies for reuse
value. Consumer outcomes, counterevidence, recovery, maintenance, and
retirement evidence remain required.

## Invalidation And Refresh

Refresh this knowledge when:

- Agent Skills format or validator behavior changes;
- the selected MCP protocol revision, Registry status, SDK, server, or
  authorization profile changes;
- OpenTelemetry GenAI conventions change stability or schema;
- a dependency, publisher, maintainer, license, or provenance changes;
- a new privacy, security, supply-chain, or effect failure appears;
- a local responsibility, rubric, tool adapter, context, memory, or lifecycle
  contract changes.

## Non-Authority Boundary

This page cannot install or share a Skill, connect or publish an MCP server,
invoke a tool, expose data, grant credentials, authorize an effect, select a
runtime assignment, accept output, promote a component, or retire source. It
supplies reusable evidence and decision support only.

## Change History

- 2026-08-23: Added responsibility-based reuse claims, external Skill/tool/MCP
  qualification, adopt-wrap-build guidance, provenance, observability, and
  lifecycle constraints.
- 2026-08-23: Added deterministic goal-aware discovery, progressive context
  assembly, hybrid retrieval and RRF adoption boundaries, and bounded agent/
  loop pattern composition guidance.
