# Harness Lifecycle Hook Models

## Knowledge Identity

- Knowledge ID: `knowledge:source:harness-lifecycle-hook-models`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `portable lifecycle-hook concepts for agent harnesses, middleware, and delivery actions`
- Owners: `harness engineering knowledge owner and independent architecture reviewer`
- Tags: `harness, hook, prehook, posthook, lifecycle, middleware, agent, tool, cleanup`
- Last reviewed: `2026-08-13`
- Review cadence: `90 days or on a cited provider lifecycle contract change`
- Content revision: `official source comparison observed 2026-08-13`
- Reuse role: `portable source analysis and hook-contract design input`

## Summary

Current agent and automation systems converge on a lifecycle model made from an
event, a selection rule, one or more handlers, a typed input/output envelope,
ordering, failure semantics, and an execution-policy boundary. They do not
converge on one universal event vocabulary or authority model. A portable
harness should therefore model `PreHook` and `PostHook` as timing and evidence
roles, then bind them to provider adapters without copying provider-specific
command or approval semantics into project architecture.

## Scope And Applicability

This analysis covers OpenAI Codex lifecycle hooks, OpenAI Agents SDK lifecycle
callbacks, Claude Code hooks, LangChain agent middleware, and GitHub Action
pre/post entrypoints as observed on 2026-08-13. It supports architecture and
report-only harness design. It excludes claims that these systems are wire-
compatible, that a local hook is trusted, or that a hook may mutate source,
approve an effect, or replace independent validation.

## Source Comparison

| Source model         | Component expression                                                                  | Timing and ordering                                                                                              | Control surface                                                                                              | Bounded lesson                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| OpenAI Codex         | event → matcher group → command handler; user, project, managed, and plugin layers    | session, turn, subagent, compaction, permission, and tool-use events; synchronous or bounded background handlers | `PreToolUse` can deny or rewrite supported calls; `PostToolUse` observes after the effect and cannot undo it | Separate timing from authority, trust project-local configuration, and make post-effect limits explicit.         |
| OpenAI Agents SDK    | run-level and agent-level hook objects around agent, LLM, tool, and handoff lifecycle | async start/end callbacks at run or agent scope                                                                  | callback implementation receives lifecycle context but does not itself define project acceptance authority   | Scope is a first-class dimension: a global run hook and an agent-local hook are different bindings.              |
| Claude Code          | event → matcher group → command/HTTP/MCP/prompt/agent handler                         | session-, turn-, subagent-, and tool-cadence events with event-specific outputs and timeouts                     | some pre events may block; exit and JSON behavior varies by event                                            | Failure and decision behavior must be declared per event, not inferred from a generic exit code.                 |
| LangChain middleware | `before_*`, `after_*`, and `wrap_*` middleware methods                                | before hooks run first-to-last; after hooks reverse; wrappers nest                                               | state updates and declared jumps can alter the agent graph                                                   | Ordering and composition semantics belong in the contract, especially when several hooks share a boundary.       |
| GitHub Actions       | `pre`, `main`, `post` or container pre/post entrypoints with conditions               | job-scoped setup before main and cleanup after main; conditional evaluation has lifecycle-specific context       | action runtime executes scripts; local actions have a documented pre limitation                              | A post hook should declare cleanup/reconciliation conditions and cannot assume the same context as its pre hook. |

## Normalized Harness Components

| Component           | Portable meaning                                                              | Required management question                                                             |
| ------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| lifecycle boundary  | named point before or after a bounded operation                               | What exact operation and revision trigger the hook?                                      |
| timing role         | `pre` or `post`, independent of provider event spelling                       | Can the effect still be prevented, or only observed and contained?                       |
| matcher/condition   | deterministic selection over declared metadata                                | Which inputs are trusted and what is the match-all behavior?                             |
| handler reference   | versioned procedure, script, adapter, or reviewer contract                    | Who owns it and which capabilities may it use?                                           |
| input contract      | bounded context and immutable evidence refs                                   | Which values may be read and which sensitive values are excluded?                        |
| outcome contract    | typed continue, hold, stop, request-HITL, or record-only result               | Is the result advisory, report-only, or promoted enforcement?                            |
| ordering            | stable order and pair relation among bindings                                 | Are pre hooks forward ordered and post hooks reversed or explicitly ordered?             |
| failure policy      | timeout, malformed output, handler failure, and unavailable evidence behavior | Does failure continue, hold, or stop, and who owns recovery?                             |
| side-effect policy  | allowed mutations and rollback/settlement boundary                            | Does the hook have no effects, or an explicitly authorized bounded effect?               |
| receipt             | observed time, input digest, binding revision, outcome, and limitations       | Can another session reconstruct what ran without retaining sensitive content?            |
| trust and authority | configuration provenance and positive authorization                           | Who may activate or promote the hook and when does untrusted local config stay disabled? |

## Knowledge Claims

| Claim ID                                   | Epistemic kind | Reusable roles        | Statement                                                                                                                                                                                                                                                | Confidence | Source refs                                                                                                                                                    |
| ------------------------------------------ | -------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `claim:harness-hook:normalized-components` | inference      | interface, constraint | A portable hook binding needs lifecycle boundary, timing, matcher, handler, input/output, ordering, failure, authority, and receipt fields because each compared system exposes a material subset and none supplies the project's whole authority model. | high       | `source:openai:codex-hooks`, `source:openai:agents-lifecycle`, `source:anthropic:claude-hooks`, `source:langchain:middleware`, `source:github:action-metadata` |
| `claim:harness-hook:pre-post-asymmetry`    | fact           | rule, risk            | A pre hook can evaluate before an operation, while a post hook observes an operation that may already have produced effects; a post decision therefore cannot be represented as rollback proof.                                                          | high       | `source:openai:codex-hooks`, `source:anthropic:claude-hooks`, `source:github:action-metadata`                                                                  |
| `claim:harness-hook:ordering-explicit`     | fact           | rule, interface       | Multi-hook order is provider-specific—LangChain reverses after middleware while other systems use their own event/handler order—so a portable contract must declare ordering rather than infer it.                                                       | high       | `source:langchain:middleware`, `source:openai:codex-hooks`, `source:anthropic:claude-hooks`                                                                    |
| `claim:harness-hook:authority-separate`    | inference      | constraint, risk      | Hook execution capability does not establish project acceptance, merge, deployment, or protected-effect authority; those remain separate positive decisions.                                                                                             | high       | `source:local:loop-hooks`, `source:local:engineering-model`, `source:openai:codex-hooks`                                                                       |
| `claim:harness-hook:provider-adapter`      | inference      | procedure, interface  | Project hook definitions should remain provider-neutral and report-only until a separately reviewed adapter maps them to a provider's trusted configuration, failure behavior, and supported events.                                                     | high       | `source:local:loop-hooks`, `source:local:harness-engineering`, `source:openai:codex-hooks`, `source:anthropic:claude-hooks`                                    |

## Sources And Provenance

| Source ID                          | Authority        | Locator                                                                                                                                                | Revision or observation         | Supports                                                                          | Limitations                                                                                    |
| ---------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `source:openai:codex-hooks`        | primary-external | [OpenAI Codex Hooks](https://learn.chatgpt.com/codex/hooks) and [configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference) | observed 2026-08-13             | events, matcher groups, command handlers, trust, async, pre/post effect semantics | Provider behavior may change; command hooks are not this project's operational hook documents. |
| `source:openai:agents-lifecycle`   | primary-external | [OpenAI Agents SDK lifecycle reference](https://openai.github.io/openai-agents-python/ref/lifecycle/)                                                  | observed 2026-08-13             | run/agent scope and agent, LLM, tool, handoff callbacks                           | Python SDK callback API, not a cross-provider schema.                                          |
| `source:anthropic:claude-hooks`    | primary-external | [Claude Code Hooks reference](https://code.claude.com/docs/en/hooks)                                                                                   | observed 2026-08-13             | event/matcher/handler model, event-specific decisions, timeout and handler types  | Provider-specific handler and exit behavior must not be generalized without an adapter.        |
| `source:langchain:middleware`      | primary-external | [LangChain custom middleware](https://docs.langchain.com/oss/python/langchain/middleware/custom)                                                       | observed 2026-08-13             | before/after/wrap taxonomy and composition order                                  | Framework graph middleware, not shell-hook or project authority policy.                        |
| `source:github:action-metadata`    | primary-external | [GitHub Actions metadata syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax)                                   | observed 2026-08-13             | pre/main/post lifecycle, conditional setup/cleanup, local-action limitation       | CI action lifecycle rather than an agent harness.                                              |
| `source:local:loop-hooks`          | owner-document   | [Loop Hooks](../../loop-architecture/hooks/README.md)                                                                                                  | repository candidate 2026-08-13 | report-only checkpoint meaning and receipt requirements                           | Describes operational protocols, not provider runtime loading.                                 |
| `source:local:harness-engineering` | owner-document   | [Harness Engineering Governance](../../loop-architecture/package/harness-engineering/harness-engineering-governance-structure.md)                      | repository candidate 2026-08-13 | package ownership and report-only boundary                                        | Project implementation may evolve.                                                             |
| `source:local:engineering-model`   | owner-document   | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)                                                               | repository candidate 2026-08-13 | authority, evidence, recoverability, and promotion tiers                          | Decision support only; no runtime authority.                                                   |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `harness architecture curator against five independent primary product/framework sources and local owner contracts`
- Method: `official-source feature comparison, terminology normalization, contradiction preservation, and local authority-boundary review`
- Residual uncertainty: `provider event sets and trust/handler behavior are version-sensitive; no provider-specific runtime adapter has been promoted for this project`

## Transformation And Evaluation

The source pages were observed through their rendered official documentation,
then summarized into a lossy comparison matrix. Product spellings were retained
only where they establish timing or control differences. The normalized
component list is a derived synthesis, not a claim of API compatibility. The
evaluation favored authority integrity, reconstructable receipts, failure
containment, and provider replacement over feature-count parity.

## Relationships

- [Harness Engineering Governance](../../loop-architecture/package/harness-engineering/harness-engineering-governance-structure.md)
- [Loop Hooks](../../loop-architecture/hooks/README.md)
- [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)
- Project Projection: `knowledge:operation:harness-pre-post-hook-management`
- Plan: [GitHub work-item Phase 30](../../../docs/plan/github-work-item-standardization/phases/30-repository-enforcement-and-migration.md)

## Retrieval Cues

`PreHook`, `PostHook`, `lifecycle hook`, `Codex hooks`, `Claude hooks`,
`LangChain middleware`, `runs.pre`, `runs.post`, `hook matcher`, `hook receipt`,
`hook ordering`, `hook authority`, `harness components`.

## Unknowns And Conflicts

- Codex and Claude currently expose similar event names but their supported
  handler types, tool coverage, trust, and decision behavior are not assumed
  equivalent.
- GitHub Action pre/post behavior informs setup/cleanup modeling but not agent
  prompt, tool, or approval semantics.
- This project has not selected a provider runtime adapter or approved a
  command hook allowlist, timeout budget, or protected-effect policy.

## Invalidation And Refresh

Refresh when a cited provider changes lifecycle events, ordering, handler
types, trust, output decisions, timeout behavior, or when this repository
promotes a provider adapter. Stale provider facts remain historical evidence
and must not drive activation.

## Non-Authority Boundary

This source analysis cannot install or enable a hook, run a handler, mutate a
tool request, grant permissions, dispatch work, accept a contribution, merge a
pull request, or authorize any external effect.

## Change History

- 2026-08-13: Added the initial five-source lifecycle-hook comparison,
  normalized component model, provider-adapter boundary, and portable claims.
