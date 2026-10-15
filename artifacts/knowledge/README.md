# Artifact Knowledge Repository

`artifacts/knowledge/**` is the source-controlled, reusable knowledge store for
architecture, domain, engineering, agent operation, and tool-capability
knowledge used across Collab work loops. It is readable by humans and can be
selected into bounded context packets for `artifacts/agent-loop/**` and
`artifacts/agents/**`.

This directory stores curated content. Provider-neutral meanings, query/context
records, optimistic change sets, and publication boundaries remain in
[Knowledge Governance](governance/knowledge-governance.md) and
the [Knowledge Context Contract](../agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md).
Project- or work-item-specific research can remain in
[`docs/reference/**`](../../docs/reference/README.md) and relate to a stable
knowledge ID here.

## Layout

```text
artifacts/knowledge/
  README.md
  index.md
  ai/            reusable LLM, retrieval, evaluation, and AI-system knowledge
  governance/    repository policy and assurance workflow
    vocabularies/ machine-readable projections governed by Knowledge pages
  architecture/  quality attributes, tradeoffs, and decision practice
  domain/        reusable domain-modeling theory and applicability notes
  operations/    knowledge acquisition, validation, and publication patterns
  tools/         version-aware capability profiles and project use boundaries
  templates/     page, ADR, and tool-profile authoring contracts
```

## Task Routing

| Work cue                                                                                                  | Start with                                                                        | Add when needed                                                                                     |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| architecture review, quality attribute, tradeoff, emergent value                                          | `knowledge:architecture:characteristics-tradeoffs`                                | ADR practice and a domain page                                                                      |
| engineering rubric, follow-up-loop eligibility, component or agent reuse                                  | `knowledge:architecture:engineering-decision-rubrics-reuse`                       | characteristics, routing, composition, extraction, and prompt guidance                              |
| bounded work-result evaluation, reusable-artifact adoption, claim-method selection, evaluator calibration | `knowledge:architecture:engineering-work-reusable-artifact-evaluation`            | engineering rubric, artifact discovery, interoperability, observability, RSI, and accepted outcomes |
| reward engine, protected eligibility, multi-reward, model-judge calibration, reward hacking               | `knowledge:source:reward-gated-artifact-improvement-evaluation`                   | engineering evaluation, Workset framework evidence, holdouts, and independent assurance             |
| multi-objective optimization, value composition, Pareto, causal/tail evidence                             | `knowledge:architecture:multi-objective-engineering-optimization`                 | characteristics, observability, workflow patterns, configuration, and HITL                          |
| personalized rubric, preference evidence, opposing traits, robust ranking, scope/purpose/impact           | `knowledge:architecture:personalized-rubric-preference-evidence`                  | multi-objective optimization, engineering rubric, HITL, privacy, and competence                     |
| prompt-to-artifact realizability, engineering context, runtime adapter, migration compatibility           | `knowledge:architecture:prompt-driven-loop-architecture-realizability`            | engineering evaluation, prompt design, routing, runtime preparation, and interoperability           |
| contextual domain/time/environment/culture facets, Markdown projection profiles, repository bias          | `knowledge:governance:contextual-knowledge-bias-control`                          | progressive acquisition, projection/context, repository policy, and retrieval evaluation            |
| decision rationale, alternatives, consequences, supersession                                              | `knowledge:architecture:decision-records`                                         | characteristic tradeoff page                                                                        |
| DDD, Core Domain, value proposition, Domain Vision Statement                                              | `knowledge:domain:ddd-strategic-design`                                           | repository boundary and owner documents                                                             |
| NestJS, Prisma, PostgreSQL, migrations, database tests, container runtime                                 | `knowledge:architecture:nestjs-prisma-postgresql-platform`                        | owning module, data-authority decision, and project baseline                                        |
| Docker image build, BuildKit, Buildx Bake, registry publication, SBOM, provenance                         | `tooling/container-build-delivery` Artifact Plugin                                | selected capability profile, effect contract, and current builder observation                       |
| LLM application, structured generation, tool calls, model evaluation                                      | `knowledge:ai:llm-application-engineering`                                        | RAG lifecycle and evidence validation                                                               |
| prompt engineering, instruction design, method composition, generated loop prompt                         | `knowledge:ai:prompt-design-quality-engineering`                                  | LLM application, agent composition, and prompt contract                                             |
| selected six-mode prompt assistance, reasoning profile, expiring task/user rubric, prompt RSI             | `knowledge:ai:mode-aware-prompt-reasoning-assistance`                             | prompt design, mode governance, bias control, and mode-reasoning contract                           |
| RAG, retrieval, reranking, grounding, corpus lifecycle, deletion                                          | `knowledge:ai:rag-knowledge-system-lifecycle`                                     | LLM application engineering and repository policy                                                   |
| task context, knowledge reuse, reference composition, context budget                                      | `knowledge:operation:task-context-knowledge-reuse`                                | relevant project reference and owner documents                                                      |
| knowledge projection, task semantics, roles, normativity, derivation, compression                         | `knowledge:operation:knowledge-projection-contextualization`                      | task-context reuse, relevant owner sources, and consumer profile                                    |
| knowledge/reference intake, source assurance, publication, retrieval, context, feedback rubric            | `knowledge:operation:knowledge-reference-lifecycle-rubric`                        | repository policy, context assessment, bias control, and project operation Projection               |
| agent role, persona, instructions, authority, knowledge use, dynamic composition                          | `knowledge:operation:agent-role-persona-dynamic-composition`                      | Projection guidance, responsibility catalog, and project authority map                              |
| evidence quality, truth checking, conflicting sources, multi-perspective review                           | `knowledge:operation:evidence-cross-validation`                                   | repository policy                                                                                   |
| independent acceptance, reviewer eligibility, governance approval, control activation                     | `knowledge:governance:independent-assurance-control-activation`                   | current role/authority sources and runtime artifact governance                                      |
| engineering-user AI/data literacy, representative cohort, managed/reference/ephemeral/prohibited data     | `knowledge:governance:ai-data-literacy-and-representative-cohort-data-governance` | privacy, reviewer eligibility, calibration, and source-owner contracts                              |
| agent verifier, eligibility issuer, orchestrator authority, bounded risk delegation                       | `knowledge:governance:agent-assurance-authority-delegation`                       | independent assurance, authority map and phase acceptance governance                                |
| stalled coordination, terminal polling, completion events, repeated waits                                 | `knowledge:operation:event-driven-orchestration`                                  | Orca capability profile and session supervision                                                     |
| component-bounded parallel lanes, capacity, worktree placement, fan-in                                    | `knowledge:operation:bounded-parallel-lane-planning`                              | issue intake and orchestration policy                                                               |
| explicit task assignment, requester-owned fallback, staffing/capacity admission                           | `knowledge:operation:explicit-task-assignment-admission`                          | team role model, local operation, and scheduling policy                                             |
| worker/phase/PR completion, merge follow-up, issue/session close, cleanup                                 | `knowledge:operation:post-completion-reconciliation`                              | delivery, work-item, knowledge and settlement owners                                                |
| agent pattern selection, handoff reliability, token/time per accepted outcome                             | `knowledge:operation:agent-workflow-pattern-selection-evaluation`                 | bounded lanes, event supervision and post-completion reconciliation                                 |
| HITL, human review, appropriate reliance, accessibility, approval/acceptance, resume                      | `knowledge:operation:human-in-the-loop-decision-loop`                             | engineering rubric, reviewer competence, assurance, and phase acceptance                            |
| AI execution mode, objective facts, mode-specific context, replan, checkpoint                             | `knowledge:operation:ai-execution-mode-operation`                                 | workflow-pattern selection, project operation view, and tool profiles                               |
| AI execution mode transition, promotion/demotion, revision fence, session resume                          | `knowledge:operation:ai-execution-mode-transition-governance`                     | current mode operation, admission, objective-change and recovery rules                              |
| route broad work, choose mode or agent architecture, routing metrics or churn                             | `knowledge:operation:ai-execution-routing-decision-intelligence`                  | mode operation, pattern selection, and project operation view                                       |
| `.collab/memory`, worktree history, archive, checkpoint, handoff, resume                                  | `knowledge:operation:agentic-workspace-runtime-memory`                            | worktree lifecycle, recovery, source-control, and privacy contracts                                 |
| `.collab/artifacts`, dynamic loop or agent, generated workflow, reuse promotion                           | `knowledge:operation:runtime-generated-loop-agent-artifacts`                      | runtime memory, composition, extraction, and worktree contracts                                     |
| harness hook, PreHook, PostHook, lifecycle matcher, middleware, setup or cleanup                          | `knowledge:source:harness-lifecycle-hook-models`                                  | current project hook Projection and owner contracts                                                 |
| gate set, workflow edge, order/priority, admission, mode/pattern binding, fence, exception/fail policy    | `knowledge:operation:agentic-engineering-gates-harness-admission`                 | harness hooks, HITL, assurance, source-control, workflow, and effect admission                      |
| Orca worktree, terminal, orchestration, automation, browser, artifact                                     | `tooling/workspace-agent-operations` Artifact Plugin                              | selected capability profile, source-control governance, and runtime observation                     |
| Codex CLI, exec, session, resume, workspace, agent                                                        | `tooling/workspace-agent-operations` Artifact Plugin                              | selected execution mode, project operation view, and current provider observation                   |
| Git history, branch, worktree, remote, commit, integration                                                | `tooling/source-collaboration` Artifact Plugin                                    | branch-operation governance and local/hosted settlement evidence                                    |
| GitHub repository, issue, PR, review, check, Actions, provider API or MCP                                 | `tooling/source-collaboration` Artifact Plugin                                    | Git state and GitHub issue/delivery governance                                                      |
| `.loopop` graph, affected documents, pure phase candidate, report-only validation                         | `knowledge:tool:loop-operation-modeling-cli`                                      | six-mode route, exact target, and independent validation                                            |
| external CLI/MCP selection, missing official docs, capability or version gap                              | `knowledge:operation:external-tool-context-acquisition`                           | selected tool profiles and project external-tool reference                                          |
| external-tool automation level, hard gate, private envelope, receipts, atomicity                          | `knowledge:operation:external-tool-consumer-adoption-levels`                      | acquisition procedure, tool profiles, and project adoption options                                  |
| knowledge catalog, corpus admission, manifest freshness, tombstone, agent filesystem                      | `knowledge:operation:knowledge-catalog-corpus-lifecycle`                          | RAG lifecycle, task-context reuse, and project retrieval baseline                                   |
| progressive research, competency question, knowledge gap, evolving taxonomy, context facet, GraphRAG      | `knowledge:operation:progressive-knowledge-acquisition-modeling`                  | repository policy, evidence validation, RAG lifecycle, and research loop                            |

Use the [index](index.md) to resolve the page and status. Select the smallest
relevant set, verify freshness triggers, and cite stable IDs plus observed
revisions in the task context. A page is evidence input, never work authority.

## Authoring And Publication

1. Read the
   [repository policy](governance/knowledge-repository-policy.md) and choose a
   template.
2. Give every reusable page one stable knowledge ID and independently
   addressable claims.
3. Prefer owner documents, standards, official tool documentation, original
   authors, and observed installed-tool output. Label inference and uncertainty.
4. Use risk-calibrated, category-aware cross-validation. Do not treat agent
   agreement or repeated secondary sources as independent proof.
5. Run exact schema, identity, index, link, digest, privacy and portability
   checks. When placement, source adequacy, applicability, representation,
   conflict, freshness or review independence needs semantic judgment, bind
   one `knowledge-lifecycle-rubric-assessment/v1` at `intake`,
   `source_assurance`, or `pre_publication`. Its result is report-only.
6. Publish through one target owner after source, conflict, freshness, privacy,
   relationship, and link validation. A `publication_candidate` rubric route
   is not publication acceptance.
7. For context-sensitive or projection-ready knowledge, complete the template's
   context/domain facets, semantic model, materialization profiles, and
   bias/coverage assurance. Use `unknown` or a justified omission instead of
   inventing a facet value.
8. Update `index.md` and run
   `node governance/documentation/artifact-knowledge-fitness.mjs`.

Drafts may be prepared elsewhere, but shared pages are changed only through the
knowledge change/publication flow. Do not store raw prompts, private reasoning,
credentials, personal data, mutable terminal handles, absolute local paths, or
replayable approvals.

After use, keep delivery, application, acceptance, correction, harm and
negative transfer distinct. Bind durable feedback to the exact target,
Projection, Execution Context, consumer, profile, and validity window; assess
it at `post_use_observation` or `feedback_refresh`; then route only a
`knowledge_change_candidate`, `refresh_candidate`, `no_change`,
`request_context`, or `quarantine` candidate to the existing change/publication
owner. Feedback never edits this store directly.

## Relationship To Decisions And Runtime State

- Knowledge explains options, evidence, and known consequences; an authorized
  owner accepts a decision.
- An ADR records a decision and its lifecycle; it does not become true merely
  because it is indexed here.
- Tool profiles describe capabilities; project policy and live preflight decide
  whether a capability may be used.
- Runtime assignments, claims, sessions, gates, and mutable status stay under
  the accepted runtime-memory boundary, not this repository.
- A newer claim supersedes or qualifies an older page through explicit links;
  history is not silently rewritten.

## Store And Composition Boundary

Publish a claim here when its identity and applicability survive across
unrelated tasks. Compose it in `docs/reference/**` when the durable value comes
from relating reusable claims to this repository, a target revision, objective,
audience, owner source, or work item. A composition cites stable IDs and
digests; it does not copy the reusable claim as a second source of truth.

A task-purpose Knowledge Projection is a separate derived record. Publish it
through `docs/reference/**` only when the project-specific view is expected to
remain useful across tasks. Keep one-off Projections and consumer Execution
Contexts in an approved private, runtime, or generated-artifact boundary.
