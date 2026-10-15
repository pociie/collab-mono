# Project Knowledge Index

Use this index to find the smallest source set for a task. Search stable IDs,
tags, retrieval cues, and relationships before reading every page.

## Concepts

No project-wide concept pages have been published yet.

## Systems

| Knowledge ID                                                         | Type       | Status  | Tags                                                                                 | Page                                                                                                          |
| -------------------------------------------------------------------- | ---------- | ------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `knowledge:system:project-knowledge-context-operation`               | `system`   | current | knowledge-reuse, reference-wiki, knowledge-projection, execution-context, agent-loop | [Project knowledge context operation](systems/project-knowledge-context-operation.md)                         |
| `knowledge:system:project-contextual-knowledge-markdown-operation`   | `system`   | current | Markdown, context-facet, projection, knowledge-graph, bias, coverage                 | [Project contextual knowledge Markdown operation](systems/project-contextual-knowledge-markdown-operation.md) |
| `knowledge:system:project-knowledge-repository-gates`                | `system`   | draft   | knowledge-gate, publication, corpus-admission, context-assessment, fitness           | [Project knowledge repository gates](systems/project-knowledge-repository-gates.md)                           |
| `knowledge:system:project-knowledge-agent-consumption`               | `system`   | draft   | agent-context, Codex, Orca, AGENTS, worktree, memory, corpus                         | [Project knowledge agent consumption](systems/project-knowledge-agent-consumption.md)                         |
| `knowledge:snapshot:project-knowledge-retrieval-baseline-2026-08-20` | `snapshot` | draft   | knowledge, RAG, manifest, LightRAG, Codex, Orca, hexagonal                           | [Project knowledge retrieval baseline](systems/project-knowledge-retrieval-baseline.md)                       |
| `knowledge:system:backend-persistence-baseline`                      | `system`   | current | NestJS, persistence, Notion, Obsidian, SQLite, PostgreSQL, Testcontainers            | [Backend runtime and persistence baseline](systems/backend-persistence-baseline.md)                           |

## Decisions

| Knowledge ID                                                | Type               | Status  | Tags                                                                | Page                                                                                           |
| ----------------------------------------------------------- | ------------------ | ------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `knowledge:decision:external-tool-context-adoption-options` | `decision-context` | current | external-tool, automation, runtime, receipt, outbox, product-source | [External tool context adoption options](operations/external-tool-context-adoption-options.md) |

## Operations

| Knowledge ID                                                          | Type        | Status  | Tags                                                                                     | Page                                                                                                                       |
| --------------------------------------------------------------------- | ----------- | ------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `knowledge:operation:issue-execution-pre-route-lane`                  | `procedure` | current | github-issue, pre-route, knowledge, readiness, orchestration                             | [Issue execution pre-route lane](operations/issue-execution-pre-route-lane.md)                                             |
| `knowledge:operation:bounded-parallel-lane-planning`                  | `procedure` | current | component, parallel-lane, capacity, worktree, fan-in                                     | [Bounded parallel lane planning](operations/bounded-parallel-lane-planning.md)                                             |
| `knowledge:operation:event-driven-orchestration-runtime`              | `procedure` | current | orca, event-wait, inspector, checkpoint, hitl                                            | [Event-driven orchestration supervision](operations/event-driven-orchestration-supervision.md)                             |
| `knowledge:operation:post-completion-reconciliation-runtime`          | `procedure` | current | completion, pr-review, post-merge, knowledge, settlement                                 | [Post-completion reconciliation](operations/post-completion-reconciliation.md)                                             |
| `knowledge:operation:work-completion-contextual-feedback-operation`   | `procedure` | current | feedback, completion-context, rubric, correction, composition-improvement, RSI           | [Work-completion contextual feedback operation](operations/work-completion-contextual-feedback-operation.md)               |
| `knowledge:operation:knowledge-reference-lifecycle-rubric-operation`  | `procedure` | current | knowledge, reference, rubric, projection, retrieval, feedback, RSI                       | [Knowledge and reference lifecycle rubric operation](operations/knowledge-reference-lifecycle-rubric-operation.md)         |
| `knowledge:operation:agent-workflow-pattern-reliability-runtime`      | `procedure` | current | agent-pattern, handoff, convergence, token, accepted-outcome                             | [Agent workflow pattern reliability and observability](operations/agent-workflow-pattern-reliability-and-observability.md) |
| `knowledge:operation:github-work-item-standardization`                | `procedure` | current | github, issue-type, label, project-field, orca, reconciliation                           | [GitHub work-item standardization](operations/github-work-item-standardization.md)                                         |
| `knowledge:operation:harness-pre-post-hook-management`                | `procedure` | current | harness, prehook, posthook, lifecycle, receipt, github                                   | [Harness PreHook/PostHook management](operations/harness-pre-post-hook-management.md)                                      |
| `knowledge:operation:external-tool-context-runtime`                   | `procedure` | current | orca, git, github, CLI, MCP, capability, context-gap                                     | [External tool context operation](operations/external-tool-context-operation.md)                                           |
| `knowledge:operation:agent-engineering-external-tool-surfaces`        | `procedure` | current | agent-engineering, external-tool, CLI, API, MCP, Orca, GitHub, OpenAI, adapter, skill    | [Agent engineering external tool surfaces](operations/agent-engineering-external-tool-surfaces.md)                         |
| `knowledge:operation:orca-orchestration-execution-adoption`           | `procedure` | draft   | Orca, orchestration, DAG, Run, Task, Dispatch, Codex, worktree, adapter, settlement      | [Orca orchestration execution adoption](operations/orca-orchestration-execution-adoption.md)                               |
| `knowledge:operation:tool-adapter-qualification`                      | `procedure` | draft   | external-tool, adapter, qualification, CLI, API, MCP, readiness, evidence, internal-tool | [Tool adapter qualification](operations/tool-adapter-qualification.md)                                                     |
| `knowledge:operation:runtime-context-lifecycle-convergence`           | `procedure` | current | context-admission, disclosure, worktree, completion, outbox                              | [Runtime context admission and lifecycle convergence](operations/runtime-context-admission-and-lifecycle-convergence.md)   |
| `knowledge:operation:github-organization-integration-flow`            | `procedure` | current | GitHub, organization, team, integration, main, worktree, CI                              | [GitHub organization and integration flow](operations/github-organization-and-integration-flow.md)                         |
| `knowledge:operation:ai-execution-mode-runtime`                       | `procedure` | current | execution-mode, Orca, Codex, agent-architecture, replan                                  | [AI execution mode operation for Collab engineering](operations/ai-execution-mode-operation.md)                            |
| `knowledge:operation:domain-team-work-category-runtime`               | `procedure` | current | GitHub, DDD, domain-team, work-category, Project, scheduling, team-knowledge, mediation  | [Domain team work category operation](operations/domain-team-work-category-operation.md)                                   |
| `knowledge:operation:github-ui-operating-projection`                  | `procedure` | current | GitHub, Project, UI, view, workflow, desired-state                                       | [GitHub UI operating projection](operations/github-ui/README.md)                                                           |
| `knowledge:operation:github-ui-organization-repository`               | `procedure` | current | GitHub, team, repository, CODEOWNERS, access                                             | [GitHub organization and repository UI](operations/github-ui/organization-and-repository.md)                               |
| `knowledge:operation:github-ui-project-fields`                        | `procedure` | current | GitHub, Project, field, role, schedule                                                   | [GitHub Project field dictionary](operations/github-ui/project-fields.md)                                                  |
| `knowledge:operation:github-ui-project-views-workflows`               | `procedure` | current | GitHub, Project, view, workflow, roadmap                                                 | [GitHub Project views and workflows](operations/github-ui/project-views-and-workflows.md)                                  |
| `knowledge:operation:github-ui-change-procedure`                      | `procedure` | current | GitHub, Project, desired-state, reconciliation                                           | [GitHub UI change procedure](operations/github-ui/change-procedure.md)                                                     |
| `knowledge:operation:github-ui-surface-map`                           | `system`    | current | GitHub, UI, surface, mapping, provider                                                   | [GitHub UI surface map](operations/github-ui/surface-map.md)                                                               |
| `knowledge:operation:workflow-loop-agent-responsibility-architecture` | `system`    | current | workflow, loop, agent, responsibility, lifecycle                                         | [Workflow, loop, and agent responsibility architecture](operations/workflow-loop-agent-responsibility-architecture.md)     |
| `knowledge:operation:agent-review-architecture`                       | `system`    | current | agent, review, validator, evaluator, assurance, observability                            | [Agent review architecture](operations/agent-review-architecture.md)                                                       |
| `knowledge:operation:six-mode-prompt-routing-agent-architecture`      | `system`    | current | prompt, routing, execution-mode, authority, agent-architecture, observability            | [Six-mode prompt routing and agent architecture](operations/six-mode-prompt-routing-agent-architecture.md)                 |
| `knowledge:operation:loop-operation-modeling-framework-qualification` | `system`    | draft   | Langium, XState, document-graph, phase, authority, settlement, Unicode                   | [Loop operation modeling framework qualification](operations/loop-operation-modeling-framework-qualification.md)           |
| `knowledge:operation:loop-operation-modeling-agent-cli`               | `procedure` | current | agent, CLI, Langium, XState, six-mode, validation, portable-report                       | [Loop operation modeling CLI for agents](operations/loop-operation-modeling-cli.md)                                        |
| `knowledge:operation:progressive-knowledge-research-graph-readiness`  | `procedure` | current | knowledge-research, competency-question, gap, expert-pool, GraphRAG                      | [Progressive knowledge research and graph readiness](operations/progressive-knowledge-research-and-graph-readiness.md)     |
| `knowledge:operation:claude-code-internals-study`                     | `procedure` | draft   | Claude Code, source-study, domain-expert, adaptive-composition, validation               | [Claude Code internals study operation](operations/claude-code-internals-study-operation.md)                               |
| `knowledge:operation:engineering-loop-algorithm-mechanism`            | `procedure` | current | algorithm, mechanism, rubric, artifact-discovery, context-selection, evaluation          | [Engineering loop algorithm and mechanism operation](operations/engineering-loop-algorithm-mechanism-operation.md)         |
| `knowledge:projection:collab-bounded-parallel-lane-planning`          | `procedure` | current | component, parallel-lane, capacity, worktree, fan-in                                     | [Bounded parallel lane planning](operations/bounded-parallel-lane-planning.md)                                             |
| `knowledge:operation:local-worktree-parallel-management`              | `procedure` | current | Git, GitHub, Orca, worktree, parallel-work, settlement, lifecycle                        | [Local worktree parallel operation](operations/local-worktree-parallel-operation.md)                                       |

## Sources

| Knowledge ID                                                       | Type              | Status | Tags                                                                   | Page                                                                                                                  |
| ------------------------------------------------------------------ | ----------------- | ------ | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `knowledge:source:claude-code-internals-study-baseline`            | `source-analysis` | draft  | Claude Code, source-study, provenance, versioning, reverse-engineering | [Claude Code internals study source baseline](sources/claude-code-internals-study-source-baseline.md)                 |
| `knowledge:source:claude-code-internals-study-evidence-method-map` | `source-analysis` | draft  | Claude Code, evidence, prerequisites, methods, deep-analysis           | [Claude Code internals study evidence and method map](sources/claude-code-internals-study-evidence-and-method-map.md) |

## Work Items

| Knowledge ID                                                 | Type                 | Status  | Tags                                                                                  | Page                                                                                                          |
| ------------------------------------------------------------ | -------------------- | ------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `knowledge:work-item:issue-63`                               | `work-item-research` | current | engineering-governance, operating-model, issue-63                                     | [Issue 63 engineering operating model](work-items/issue-63-engineering-operating-model.md)                    |
| `knowledge:snapshot:open-issues:2026-08-11`                  | `snapshot`           | current | github, triage, priority, dependencies                                                | [Open issue triage snapshot](work-items/open-issue-triage-2026-08-11.md)                                      |
| `knowledge:reference:job-application-ai-service-engineer-v5` | `work-item-research` | current | job-application, AI service engineer, question-fit, project-abstraction               | [롯데이노베이트 AI 서비스 엔지니어 지원서 v5 작업 맥락](work-items/job-application-ai-service-engineer-v5.md) |
| `knowledge:reference:job-application-ai-service-engineer-v6` | `work-item-research` | current | job-application, AI service engineer, report-design, company-analysis, interview-prep | [롯데이노베이트 AI 서비스 엔지니어 지원서 v6 참고 맥락](work-items/job-application-ai-service-engineer-v6.md) |

## Retrieval Rules

- Follow direct relationships first, then tags and retrieval cues.
- Prefer `current` pages. Include `draft` or stale snapshots only with an
  explicit reason and mark their limitations in the context packet.
- Verify the cited owner document, issue, PR, commit, or observed date before
  relying on a material claim.
- Record missing coverage as an unknown or knowledge change request; do not
  fabricate a page from conversational memory.
- Begin with the consumer, intended use, target revision, and failure concerns;
  relevance without purpose and applicability is insufficient.
- Treat `artifacts/knowledge/**` as the reusable store and these pages as
  project-purpose compositions. Link selected claim IDs and revisions rather
  than copying general theory.
- Preserve candidate exclusions, transformations, measured budget, conflicts,
  evaluation, and feedback so another task can reconstruct or reject the view.
