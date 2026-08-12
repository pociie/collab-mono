# Agent Knowledge-role Research Source Strategy

## Purpose

Define how this plan acquires and validates evidence about agent roles,
orchestration, instructions, dynamic composition, and knowledge use.

## Source Order

1. Current repository owner contracts and observed behavior.
2. Official framework or vendor documentation for implementation semantics.
3. Original peer-reviewed or author-published research for architecture claims.
4. The user-supplied WikiDocs page as contextual synthesis when accessible.
5. Secondary explanations only as discovery inputs, never sole authority for a
   material claim.

## Selected External Evidence

| Source                                                             | Use in this plan                                                                                                           | Boundary                                                            |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| OpenAI Agents SDK: Agents, orchestration, handoffs, and guardrails | distinguish instructions, tools, context, manager composition, handoff, and validation                                     | SDK behavior is not universal policy                                |
| Anthropic, _Building Effective Agents_                             | workflow-versus-agent choice; routing, orchestrator-workers, evaluator-optimizer; start with the simplest adequate pattern | practice guidance, not project authority                            |
| Google ADK official multi-agent guidance                           | deterministic sequential/parallel/loop workflows versus adaptive transfer; role descriptions for routing                   | product examples require provider-neutral translation               |
| ReAct                                                              | evidence-supported reason/action interaction                                                                               | research result does not grant tool authority                       |
| CAMEL                                                              | role-playing as a cooperation mechanism                                                                                    | persona and role prompting do not prove authorization               |
| MetaGPT                                                            | structured roles and SOP-like collaboration                                                                                | software-team metaphor is not a complete governance model           |
| AutoGen                                                            | configurable agents and interaction patterns                                                                               | flexible conversation is not itself an acceptance contract          |
| AgentVerse                                                         | dynamic composition as a research direction                                                                                | dynamic recruitment still requires local constraints and validation |

## Requested WikiDocs Source

- URL: `https://wikidocs.net/336719`
- Observed: `2026-08-12`
- Browser/text retrieval: Cloudflare verification response
- Public API observation: `/napi/pages/336719/` returned `401 Unauthorized`
- Treatment: requested but unavailable; no content is paraphrased or attributed
- Follow-up trigger: authenticated or user-provided content becomes available

## Claim Validation

- A source supports a bounded claim, not an entire architecture by association.
- Product-specific terminology is translated into project vocabulary and marked
  as an architectural inference.
- Claims about authority, safety, or lifecycle require repository owner
  contracts in addition to external sources.
- Agent agreement and repeated derivative sources do not count as independent
  evidence.
- Conflicting primary sources remain explicit when their scopes differ.

## Freshness

Official SDK pages and product guidance are checked again when their selected
version or orchestration primitives change. Research papers are stable sources
for the stated experiment, not guarantees about current models. The WikiDocs
source is revisited only when access conditions change.

## Publication Rule

Reusable findings are published under `artifacts/knowledge/**` with stable IDs,
claim-level source links, applicability, limitations, and relationships. The
plan and any project-specific operating bindings cite those knowledge IDs
instead of copying the full theory.
