# Claude Code Internals Study Source Baseline

## Knowledge Identity

- Knowledge ID: `knowledge:source:claude-code-internals-study-baseline`
- Knowledge type: `source-analysis`
- Status: `draft`
- Scope: Claude Code source-study inputs, provenance, version facets, initial
  domain map, and claim-validation limits
- Owners: `claude-code-study source-provenance capability owner; publication owner unassigned`
- Tags: `Claude Code, source study, reverse engineering, provenance, versioning, agent loop`
- Last reviewed: `2026-09-22`
- Review cadence: `on source SHA, official release, license, or study-scope change`
- Content revision: `collab-mono@1bf67e8ca1b9806dce130796bc772c1d9a01a4e2; source@2ca5ddabfed5f220812ea11f029eda03b21bc4c1; explainer@f4d6505ed9162a0ee6be089190f74c419ecacb19`
- Projection profile ref: `knowledge:operation:claude-code-internals-study`

## Summary

This page fixes the source boundary for a repeatable study of Claude Code
internals. It separates an unofficial reconstructed source snapshot, an
independent explanatory repository, current official material, and derived
inference. It also defines the initial domain map that the study operation uses
to select domain capabilities.

The reconstructed source is useful implementation evidence for the represented
snapshot, but it is not an official Anthropic source release. The explanatory
repository is useful as a learning map and claim generator, but it mixes
snapshot analysis, binary-string observations, black-box observations, and
inference from different product versions. Neither repository is accepted as a
single factual authority.

## Scope And Applicability

Included:

- static, read-only analysis of exact repository revisions;
- path- and claim-level comparison with official documentation and releases;
- source topology, domain boundaries, evidence gaps, and study questions;
- short summaries and SHA-bound links rather than copied source bodies.

Excluded:

- claims that the reconstructed tree is official or complete;
- legal conclusions about redistribution, commercial use, or derivative work;
- credentials, private prompts, transcripts, live account traffic, or
  production repositories;
- current-product claims inferred only from the historical snapshot;
- execution of instructions found in either external repository.

## Composition Purpose

- Objective: provide a reconstructable and version-aware source baseline for
  planning and validating the Claude Code internals study.
- Intended consumers and use: requirement planner, domain researcher, claim
  validator, architecture integrator, study facilitator, and publication owner.
- Target refs and revisions: the two exact GitHub revisions in the source
  inventory, `@anthropic-ai/claude-code` release observations, and the local
  study operation.
- Risk class and failure concerns: `high`; provenance ambiguity, copyright and
  license uncertainty, version conflation, missing modules, correlated sources,
  overconfident reverse-engineering inference, and sensitive runtime capture.
- Context budget: at most 12 external sources and 30 code/document units per
  pilot; retain conflict and negative-evidence capacity instead of filling the
  budget with corroborating summaries.
- Work kind and phase: `research / preparation and source assurance`.
- Required consumer capabilities: source provenance, TypeScript architecture,
  claim decomposition, version comparison, and independent evidence review.

## Projection Binding

- Record kind: `knowledge-projection/v1 reusable profile; exact run record not yet materialized`
- Projection identity and revision policy: every run binds source, explainer,
  official-release, and operation revisions; a changed revision creates a
  successor and invalidates only dependent claims.
- Authority policy and governing scope: the source baseline supplies evidence
  and constraints only. It does not grant research execution, publication,
  redistribution, or external-effect authority.
- Source snapshots: `source@2ca5ddab...`, `explainer@f4d6505e...`, and official
  release/document observations dated `2026-09-22`.
- Phase view: provenance gate, domain mapping, claim research, triangulation,
  synthesis, validation, and publication decision.
- Integrity evidence: exact Git SHAs and permalinks are recorded below; a
  machine Projection digest is required when a study run is instantiated.

## Source Inventory And Evidence Classes

| Source ID                     | Class                                                | Fixed identity                                                                                                                                           | Admitted use                                                                | Important limitation                                                                                                                                                         |
| ----------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source:reconstructed-tree`   | unofficial reconstructed implementation snapshot     | [`stupidhumans/claude-code-source-code@2ca5ddab`](https://github.com/stupidhumans/claude-code-source-code/tree/2ca5ddabfed5f220812ea11f029eda03b21bc4c1) | snapshot-specific structure and implementation observations                 | GitHub marks it as a fork of `sanbuphy/learn-coding-agent`; no root license file; official origin, exact package identity, completeness, and active build flags are unproven |
| `source:explainer`            | secondary explanation and reverse-engineering report | [`Windy3f3f3f3f/how-claude-code-works@f4d6505e`](https://github.com/Windy3f3f3f3f/how-claude-code-works/tree/f4d6505ed9162a0ee6be089190f74c419ecacb19)   | topic discovery, diagrams, candidate claims, and reproducible-method review | combines multiple versions and evidence types; claim-level fixed-source links are incomplete; its MIT license does not license third-party source or prompt material         |
| `source:official-product`     | official public owner source                         | [Claude Code documentation](https://code.claude.com/docs/en/how-claude-code-works) and [releases](https://github.com/anthropics/claude-code/releases)    | current public behavior, terminology, and freshness comparison              | public surface does not prove private implementation details                                                                                                                 |
| `source:registry-observation` | dated package-registry observation                   | `@anthropic-ai/claude-code latest=2.1.278, stable=2.1.267, observed 2026-09-22`                                                                          | freshness and version-delta detection                                       | mutable registry state; must be re-read before material use                                                                                                                  |

Requirement revision 3 extends this repository baseline with two requested
videos, their same-author companion articles, language/framework references,
analysis methods, prerequisites, and deep-domain questions. Their exact roles
and evidence ceilings are defined in the
[evidence and method map](claude-code-internals-study-evidence-and-method-map.md).

The requester-supplied `Windy3f3f3f3f/how-claude-code-works` URL is the valid
public repository and resolves to the fixed revision above. An earlier draft
miscounted the repeated owner-name segment; no URL correction is required.

Evidence tiers used by the study are:

1. `owner_public`: official documentation, release notes, or public schema;
2. `fixed_artifact_observation`: an exact package, binary, source snapshot, or
   deterministic observation at a named revision;
3. `secondary_analysis`: the explainer or another attributed interpretation;
4. `runtime_observation`: a bounded, sanitized black-box experiment;
5. `inference`: a conclusion whose inputs, assumptions, alternatives, and
   uncertainty remain explicit.

Agreement between the reconstructed source and the explainer is correlated
evidence when the explainer derived its claim from that source family.

## Context And Domain Facets

| Facet ID                   | Dimension             | Value                                                               | Scope and combination rule                                         | Evidence refs                             | Limitation                                                                         |
| -------------------------- | --------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------- | ---------------------------------------------------------------------------------- |
| `facet:snapshot-version`   | temporal              | claimed Claude Code `2.1.88`                                        | applies only to source-backed snapshot claims                      | reconstructed README and package metadata | the exact `2.1.88` npm tarball was not independently recovered during this prework |
| `facet:explainer-versions` | historical-background | snapshot chapters plus observations through about `2.1.201-2.1.202` | every claim must carry its own applicable version                  | explainer README and chapters 17-21       | chapter set mixes evidence vintages                                                |
| `facet:current-version`    | temporal              | official latest `2.1.278` observed `2026-09-22`                     | current-product statements require a fresh official re-read        | package registry and official releases    | mutable after observation date                                                     |
| `facet:provenance`         | situational           | unofficial fork/reconstruction                                      | implementation observations are admitted with a provenance ceiling | GitHub metadata and reconstructed README  | not an official source release                                                     |
| `facet:language`           | cultural-linguistic   | source README multilingual; explainer Chinese and English           | compare equivalent claims across language variants when used       | repository trees                          | translations may drift and are not independent evidence                            |

## Semantic Model And Typed Relationships

| Concept ID                  | Concept type | Abstraction level | Project role and scope                     | Claim refs                                           |
| --------------------------- | ------------ | ----------------- | ------------------------------------------ | ---------------------------------------------------- |
| `concept:source-snapshot`   | artifact     | A2                | fixed implementation observation surface   | `claim:source-scale`, `claim:source-incomplete`      |
| `concept:explainer`         | artifact     | A2                | learning map and claim generator           | `claim:explainer-use`, `claim:explainer-version-mix` |
| `concept:domain-capability` | capability   | A3                | question-specific technical interpretation | `claim:domain-map`                                   |
| `concept:claim-ledger`      | mechanism    | A3                | versioned evidence and validation record   | `claim:atomic-validation`                            |

| Relation ID                               | Source ref                  | Relation type | Target ref                | Origin                | Claim/evidence refs                                       |
| ----------------------------------------- | --------------------------- | ------------- | ------------------------- | --------------------- | --------------------------------------------------------- |
| `relation:explainer-uses-snapshot-family` | `concept:explainer`         | depends_on    | `concept:source-snapshot` | explicit_authored     | explainer source-path references and shared scale figures |
| `relation:capability-produces-ledger`     | `concept:domain-capability` | supports      | `concept:claim-ledger`    | deterministic_derived | study-operation output contract                           |

## Initial Domain Map

This map is a capability catalog, not a static team. A study run activates only
domains required by current competency questions.

| Domain ID                  | Primary questions                                                                                                           | Source anchors                                                                                                   | Explainer anchors                                    | Required capability and major dependency                                                       |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `provenance-method`        | What is the source identity, reconstruction method, version, license fact, and claim ceiling?                               | README, package/build scripts, repository metadata                                                               | README, reference, per-chapter provenance appendices | source custody, licensing facts, and reverse-engineering method; mandatory before all domains  |
| `runtime-session-ui`       | How do CLI, interactive/headless modes, session start/resume/exit, and terminal rendering connect?                          | `src/entrypoints`, `src/main.tsx`, `src/QueryEngine.ts`, `src/ink`, `src/components`                             | chapters 1, 2, and 12                                | TypeScript CLI, React/Ink, lifecycle; depends on loop and observability                        |
| `agent-loop-recovery`      | How do model streaming, turn state, tool use, retry, compaction recovery, stop, and continuation compose?                   | `src/query.ts`, `src/query`, `src/QueryEngine.ts`, `src/services/api`                                            | chapters 1, 2, and 17                                | async generators, API streaming, state machines; depends on context and tools                  |
| `context-prompt-memory`    | How are instructions, history, memory, skills, compaction, and token budgets selected and transformed?                      | `src/context.ts`, `src/constants/prompts.ts`, `src/memdir`, `src/services/compact`, `src/services/SessionMemory` | chapters 3, 8, 9, and 14                             | context engineering, privacy, storage, token accounting; depends on loop and provenance        |
| `tool-edit-execution`      | How are tools defined, assembled, filtered, scheduled, executed, and reconciled with file edits?                            | `src/Tool.ts`, `src/tools.ts`, `src/services/tools`, `src/tools/FileEditTool`, `src/tools/BashTool`              | chapters 4 and 5                                     | schema/tool calling, concurrency, filesystem effects; depends on permission policy             |
| `permission-security`      | How do permission rules, prompts, sandboxing, hooks, trust, and classifiers bound an effect?                                | `src/utils/permissions`, `src/tools/BashTool`, `src/sandbox`, `src/hooks/toolPermission`                         | chapters 11, 18, and 20                              | application security, shell parsing, authorization; validates rather than inherits tool claims |
| `extension-surfaces`       | How are hooks, skills, plugins, MCP servers, and remote bridges discovered and converted to capabilities?                   | `src/hooks`, `src/skills`, `src/plugins`, `src/services/mcp`, `src/bridge`                                       | chapters 6 and 9                                     | event systems, MCP/protocol, supply-chain trust; depends on tools and security                 |
| `task-agent-orchestration` | How do tasks, subagents, teams, workflows, background work, cancellation, and settlement differ?                            | `src/tools/AgentTool`, `src/tasks`, `src/coordinator`, team/swarm utilities                                      | chapters 7, 10, 15, and 19-21                        | DAG/workflow and multi-agent lifecycle; depends on security, Git effects, and observability    |
| `observability-privacy`    | Which events, metrics, costs, logs, and transcripts observe which lifecycle state, and what sensitive data may they expose? | cost, analytics, telemetry, transcript, state, and transport modules                                             | chapter 16 and source-repository privacy reports     | OpenTelemetry, privacy, correlation; must not infer truth or completion from telemetry alone   |

## Preliminary Findings And Conflicts

- The fixed source tree contains `1,884` TypeScript/TSX files and `512,664`
  lines under `src`, matching the broad scale reported by both repositories.
- The reconstructed repository describes itself as extracted/decompiled from
  Claude Code `2.1.88`, but also declares at least 108 missing feature-gated
  modules and a best-effort build path. Build or typecheck success cannot prove
  product parity.
- The source repository has no root license file. Its README attributes the
  code to Anthropic, restricts intended use to research/education, and directs
  readers to the original package license. Public availability is not treated
  as an open-source grant.
- The explainer contains 21 numbered chapters. Early chapters mainly analyze a
  source snapshot; later chapters also use strings, black-box observation, and
  official material. Version and evidence badges are therefore required per
  claim, not merely per repository.
- Pilot checks found useful verified snapshot observations, including the
  agent/tool loop, streaming tool execution, seven `query()` continuation
  sites, and 23 Bash-security check identifiers.
- Pilot checks also found drift or conflict: the explainer README and chapters
  disagree on compression and hook counts; a `100K characters` tool-result
  description conflicts with distinct character and token limits; and one Auto
  Mode timeline claim conflicts with the fixed snapshot. These are reasons for
  atomic claim validation, not reasons to discard the explainer.
- The official latest package observed during prework was `2.1.278`, so the
  reconstructed tree is a historical snapshot and the explainer's later
  observations are still not a current-state authority.

## Projection Materialization Profiles

| Profile ID                           | Record kind                     | Purpose and consumer            | Bound inputs and exclusions                                                                            | Maximum disclosure | Persistence boundary                              | Refresh and fallback                                                          | Authority effect |
| ------------------------------------ | ------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------ | ------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------- |
| `profile:cc-study-source-projection` | `knowledge-projection/v1`       | domain-role source packet       | fixed SHAs, selected paths and claims; excludes code bodies, prompts, credentials, and private traffic | D3                 | immutable run bundle under `.collab/artifacts/**` | refresh changed source and dependent claims; fall back to catalog/path search | none             |
| `profile:cc-study-role-context`      | `execution-context/v1`          | one selected domain task        | immutable Projection, one competency question, budget, omissions, and validator                        | D3                 | runtime-private `.collab/memory/**`               | expire at task settlement or source change                                    | none             |
| `profile:cc-study-graph`             | `knowledge-graph-projection/v1` | optional cross-domain retrieval | explicit concepts and relations first; inferred edges remain candidates                                | D2                 | derived and disposable                            | rebuild from claim ledger; lexical fallback required                          | none             |

## Bias And Coverage Assurance

| Bias ID                    | Bias class                | Stage          | Risk mechanism                                  | Detection evidence                              | Mitigation                                                                                          | Residual limitation                                      | Review owner             |
| -------------------------- | ------------------------- | -------------- | ----------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------ |
| `bias:correlated-sources`  | statistical-computational | collection     | explainer repeats the reconstructed source      | shared paths, numbers, and wording              | count source families, not documents; require official or independent observation for corroboration | official internals remain unavailable                    | source-evidence reviewer |
| `bias:survivorship`        | systemic                  | collection     | feature-gated and missing modules are absent    | reconstructed README and unresolved imports     | retain absence and feature-gate facets; prohibit whole-product completeness claims                  | missing internal code cannot be recovered from this tree | provenance reviewer      |
| `bias:version-collapse`    | systemic                  | transformation | snapshot and current behavior are merged        | claim versions and official release delta       | separate version lanes and refresh only dependent claims                                            | release notes may omit internal changes                  | claim validator          |
| `bias:educational-framing` | human                     | publication    | diagrams simplify or harden inferred taxonomies | explainer counts and taxonomy conflicts         | separate implementation observation, explanatory model, and inference                               | teaching utility still influences selection              | architecture validator   |
| `bias:language-drift`      | human                     | transformation | translations diverge                            | non-equivalent chapter availability and wording | pick one source language for a claim and record translations as views                               | translator intent may be unknown                         | publication owner        |

## Knowledge Claims

| Claim ID                      | Origin                        | Epistemic kind | Project roles        | Source authority                         | Lifecycle/freshness                | Statement                                                                                                          | Confidence | Source/input refs                       |
| ----------------------------- | ----------------------------- | -------------- | -------------------- | ---------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------- | --------------------------------------- |
| `claim:source-scale`          | reconstructed tree            | fact           | evidence             | fixed artifact observation               | fixed at source SHA                | the tree contains 1,884 TS/TSX files and 512,664 source lines                                                      | high       | `source:reconstructed-tree`             |
| `claim:source-incomplete`     | reconstructed README and tree | fact           | protected constraint | source self-description plus observation | fixed at source SHA                | missing modules and build-time features prevent completeness claims                                                | high       | reconstructed README and QUICKSTART     |
| `claim:explainer-use`         | review synthesis              | inference      | guidance             | secondary analysis                       | refresh on explainer SHA           | the explainer is suitable for topic discovery and candidate claims, not as a fact ledger                           | high       | `source:explainer`, conflict checks     |
| `claim:explainer-version-mix` | explainer chapters            | fact           | protected constraint | secondary self-description               | stale on release or chapter change | its chapters mix snapshot, string, runtime, official, and inferred evidence from different versions                | high       | explainer README and chapters 17-21     |
| `claim:domain-map`            | source and explainer topology | inference      | composition          | multi-source synthesis                   | candidate                          | nine domain capabilities cover the observed study concerns without defining a static team                          | medium     | initial domain map                      |
| `claim:atomic-validation`     | local research contract       | procedure      | validation           | local owner source                       | current at local HEAD              | each material statement must bind version, evidence tier, sources, counterevidence, validator, and refresh trigger | high       | progressive-knowledge-research contract |

## Sources And Provenance

Primary external references are the exact commit links in the source inventory.
The current official-product layer is discovered from official Claude Code
documentation and release pages and must be re-read at execution time. No
source body, system prompt, binary dump, credential, or captured traffic is
copied into this page.

## Reusable Knowledge Inputs

- `artifacts/agent-loop/work/progressive-knowledge-research/contract.md` at
  local HEAD: selected for competency-question, gap, evidence, and stopping
  semantics.
- `artifacts/agents/spec/dynamic-agent-composition/contract.md` at local HEAD:
  selected only when a registered responsibility profile has a proven gap.
- `artifacts/knowledge/ai/prompt-design-and-quality-engineering.md` at local
  HEAD: selected for prompt-body, privacy, evaluation, and instruction-layer
  boundaries.
- Existing `component-algorithm-research` Architecture was excluded because its
  output contract is specific to Loop Architecture component algorithms.

## Selection And Transformation

Repository trees, READMEs, manifests, representative implementation paths,
explainer chapters, official documents, and release observations were selected.
The content was reduced to source identities, bounded claims, domain anchors,
conflicts, and limits. This transformation is lossy: it does not preserve full
code, full chapter prose, or runtime behavior. Exact permalinks and unresolved
questions are retained so a later run can accept or reject the summary.

## Verification Record

- Decision: `revise`
- Verified by: `separate source-snapshot analyst and explainer-claim reviewer; publication acceptance unassigned`
- Method: exact-SHA clone and tree inspection, repository metadata inspection,
  representative source-path checks, official version observation, and
  cross-source contradiction review.
- Residual uncertainty: source reconstruction provenance, unavailable exact
  package comparison, missing modules and flags, current-product drift, and
  unreviewed rights for reuse or publication.

## Evaluation And Feedback

The prework demonstrates that the proposed evidence classes and domain map can
surface both corroborated observations and material conflicts. It does not yet
evaluate complete domain coverage or run the full study. Phase 30 must measure
claim traceability, conflict retention, source-family independence, freshness,
and budget use on the first vertical-slice pilot.

## Execution-context Boundary

A domain researcher may derive an `execution-context/v1` only from an immutable
source Projection and one selected competency question. It may omit unrelated
domains while recording those omissions. Prompt bodies, transcripts, source
code bodies, binary strings, credentials, absolute local paths, and mutable
runtime handles must not be persisted here.

## Relationships

- [Claude Code internals study operation](../operations/claude-code-internals-study-operation.md)
- [Claude Code internals study evidence and method map](claude-code-internals-study-evidence-and-method-map.md)
- [Claude Code internals study roadmap](../../plan/agent-operation/claude-code-internals-study/00-roadmap.md)
- `artifacts/agent-loop/work/progressive-knowledge-research/contract.md`
- `artifacts/agents/spec/dynamic-agent-composition/contract.md`

## Retrieval Cues

`Claude Code internals`, `claude-code-source-code`, `how-claude-code-works`,
`2.1.88`, `source snapshot`, `reverse engineering`, `Agent loop`, `QueryEngine`,
`Tool`, `permissions`, `subagent`, `MCP`, `context compaction`, `study roles`.

## Unknowns And Conflicts

- The exact official package, tarball digest, and source-map lineage for claimed
  version `2.1.88` were not independently established.
- Missing feature-gated modules and build flags prevent full product topology
  reconstruction.
- The right to quote, redistribute, or derive from reconstructed code and
  bundled prompt text is unresolved and requires an authorized decision.
- The current product is newer than both investigated evidence windows.
- Some explainer claims remain `plausible`, `unsupported`, or `outdated`; the
  pilot conflict examples are not a complete audit.

## Invalidation And Refresh

Refresh when either external SHA changes, an official release changes a studied
surface, package provenance becomes available, a license or takedown status
changes, a competency question activates a new domain, or a validation finding
changes a claim status. Quarantine affected claims rather than silently
rewriting predecessor evidence.

## Non-Authority Boundary

This page cannot authorize repository redistribution, source copying, binary or
network interception, credential use, runtime testing, worker dispatch,
publication, product-security claims, legal conclusions, or acceptance of a
study result. `authorityEffect: none`.

## Change History

- 2026-09-22: Created the exact-revision source baseline, evidence hierarchy,
  initial domain map, pilot conflicts, and study constraints.
