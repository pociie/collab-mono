# Requirement Context Handoff Contract

## Purpose

This contract preserves what a user, software Agent, or human Agent means when
one message becomes another subject's working context. It is independent of
`single_task`, Loop, orchestration, Workflow Pattern, Agent Architecture,
Agent Swarm, transport, and provider. Those structures may consume this
contract, but none is required for a direct handoff.

The Meta Loop owns semantic-boundary reconciliation. Knowledge owners retain
Ubiquitous Language, Bounded Context, vocabulary, definition, excluded
meaning, and Context Map ownership. A reusable Gate decides whether the
resolved context may be consumed. The sender and receiver own their statements
and acknowledgement. No field on an Agent Profile, Agency, Architecture, or
Swarm becomes the owner of domain meaning.

The `agentArchitectureRef` recorded by `agent-loop/v2` describes one reusable
operator/validator topology for producing and checking this Meta Loop's
artifact. It is not the communication topology of the sender and receiver and
is not a prerequisite for them to use a coordination pattern. A runtime may
bind any separately qualified compatible execution mechanism while preserving
the same Meta Loop inputs, outputs, Gate, and independent-validation
obligations; the source/receiver architecture remains external.

## Interaction Subjects

The envelope distinguishes three interaction-subject kinds:

- `user` is the origin or final recipient of a request;
- `software_agent` is a model-backed or deterministic execution subject; and
- `human_agent` is a human acting in a declared reviewer, decision, domain, or
  mediation role.

A `human_agent` uses the same source trace, requirement, language, translation,
unknown, conflict, correction, and acknowledgement rules as a
`software_agent`. Human participation does not by itself establish authority.
When a human owns a decision, the separate authority/decision contract is
referenced as evidence; this Meta Loop and its Gate do not create it.

## Two-Stage Interpretation

Natural-language understanding cannot be reduced to a deterministic parser.
The runtime therefore keeps message bodies private and performs two stages:

1. a model-assisted adapter extracts typed statement candidates with exact
   source ordinal and source-message digest; and
2. `requirement-context-resolution` deterministically validates identities,
   corrections, conflicts, semantic translation, context slices, unknowns,
   receiver acknowledgement, privacy, and non-authority.

The candidate categories are objective, outcome, constraint, non-goal,
quality, acceptance, evidence, assumption, unknown, and question. Extraction
must not silently turn uncertainty into a requirement or a request into an
implementation method. Each correction names the statement it supersedes.

## Concern And Language Isolation

Each material statement binds both a `concernRef` and an exact semantic
identity:

- source and target Bounded Context;
- vocabulary ref and revision;
- term ID and meaning ref;
- excluded meanings that must remain excluded; and
- Context Map relationship, mapping kind, loss class, and meaning evidence
  when a context boundary is crossed.

The resolver groups statements only by exact concern and target semantic
coordinate. Equal spelling in two Bounded Contexts is a language-mixing risk,
not evidence that the concepts are identical. Distinct concerns remain
distinct context slices even when one receiver needs both. Cross-context
identity is forbidden unless a Knowledge-owned relationship and translation
evidence establish it; material or unknown loss holds consumption.

## Boundary Lifecycle

Invoke the same Meta Loop at every material semantic boundary:

```text
request ingress
  -> subject assignment
  -> subject handoff or contribution
  -> aggregation input
  -> material-change or routing reassessment
  -> final response
```

This is a coverage set, not a prescribed Workflow. A direct software-Agent to
software-Agent message, a software-Agent to human-Agent HITL request, a
human-Agent response, a Swarm contribution, and an orchestration handoff all
use the same contract.

For assignment, handoff, contribution, and aggregation boundaries, transport
may deliver an eligible envelope while its status is
`await_acknowledgement`. A receiver acknowledgement is not a bare boolean. The
receiver produces a projection bound to the exact resolution digest and names
how it understood each statement's meaning, Bounded Context, context slice,
excluded meanings, uncertainty, and intended next action. The
`receiver-understanding-alignment` algorithm compares that projection with the
sender-resolved requirement set. Delivery, projection, semantic alignment,
ownership transfer, acceptance, and permission to act remain distinct facts.
Alignment proves only observable agreement between the declared projections;
it cannot inspect private cognition or guarantee later behavior. Application,
verification, and accepted-outcome evidence remain necessary.

If the two projections differ, coordination names the exact missing, changed,
introduced, uncertain, rejected, or action-mismatch refs. Clarification is
bounded. Repeating the same unresolved fingerprint without material change or
exhausting the round budget stops the handoff instead of manufacturing another
equivalent acknowledgement exchange.

## Gate And Hook

[`gate:execution_preparation:semantic_context_fidelity`](../../../gates/execution-preparation/semantic-context-fidelity/gate.json)
opens semantic consumption only when the resolution is digest-bound and the
receiver alignment is `aligned` or `aligned_with_qualifications`, with every
mandatory statement, meaning, context, exclusion, uncertainty, and next-action
criterion satisfied. These criteria are non-compensatory: success on one axis
cannot offset a material failure on another.

The reusable
[`semantic-context-handoff` Hook](../../../gates/hooks/semantic-context-handoff/hook.json)
captures proposal, evaluation, and receiver-acknowledgement checkpoints. Hook
receipts prove timing and subject identity only. The Gate owns the reusable
condition; this Meta Loop owns reconciliation; the transport owns delivery;
the receiver owns acknowledgement; external contracts own authority and
acceptance.

| Alignment evidence                                                                                               | Gate disposition           | Receiver behavior                                                             |
| ---------------------------------------------------------------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------- |
| exact statement, meaning, context, exclusion, uncertainty, and next-action alignment                             | `open`                     | may consume this exact digest under separately admitted work/effect contracts |
| receiver projection pending or exact missing/uncertain/action-mismatch refs remain                               | `held` / `require_context` | request clarification for only the unresolved refs                            |
| changed/introduced meaning, wrong Bounded Context or context slice, excluded-meaning loss, or receiver rejection | `closed`                   | return to source or named meaning owner                                       |
| unchanged unresolved fingerprint or exhausted coordination rounds                                                | `closed`                   | stop the handoff and surface the non-convergent boundary                      |

Changing the source message, sender/receiver, requirement/correction,
concern/context, vocabulary/Context Map, translation, conflict/unknown,
receiver projection, intended action, or coordination fingerprint invalidates
the disposition and requires a new decision digest. No coordination or
transport receipt can reopen it by implication.

## Privacy And Runtime Boundary

Tracked artifacts contain schemas, policy, algorithms, synthetic tests, and
aggregate metric definitions. Message text, prompt bodies, full transcripts,
private reasoning, credentials, personal data, local paths, provider handles,
and replayable authority remain runtime-private. A portable decision carries
only opaque refs, content digests, typed statement indexes, context slices,
and reason codes.

## Quality And Observation

Use
[`requirement-context-handoff-quality-rubric/v1`](./vocabularies/requirement-context-handoff-quality-rubric.json).
Source traceability, objective/outcome coverage, language identity, correction
fidelity, unknown/conflict preservation, translation, receiver-projection
identity, statement/meaning/context/exclusion alignment, next-action agreement,
privacy, and non-authority are non-compensatory. Comparative observations such
as clarification convergence, false alignment, or throughput are meaningful
only with statement-oracle, accepted-outcome, and rework joins. Low
clarification by itself may indicate a silent omission.

## Non-Authority

The extracted candidates, resolution, receiver projection, alignment decision,
Gate state, Hook receipt, translation, and receiver acknowledgement all have
`authorityEffect: none`. They grant no
assignment, capability, phase, effect, human decision, acceptance,
integration, publication, or settlement authority.

## External Evidence

- [OpenAI orchestration guidance](https://developers.openai.com/api/docs/guides/agents/orchestration)
  separates handoff ownership transfer from manager-owned specialist calls and
  recommends explicit, bounded transfer context.
- [OpenAI prompting guidance](https://developers.openai.com/api/docs/guides/prompting)
  recommends task-specific user inputs and typed, validated interfaces around
  model behavior.
- [A2A specification](https://a2a-protocol.org/latest/specification/) binds
  messages to explicit context/task identities, distinguishes messages from
  durable artifacts, and represents input-required continuation explicitly.
- [NASA Systems Engineering Handbook](https://www.nasa.gov/reference/system-engineering-handbook-appendix/)
  calls for traceable requirements with rationale, assumptions, relationships,
  constraints, and verification.
- [EARS](https://doi.org/10.1109/RE.2009.9) provides a small structural syntax
  for reducing ambiguity and vagueness in natural-language requirements.
- [Domain-Driven Design Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf)
  defines model meaning within a Bounded Context and explicit relationships
  between contexts.

These sources inform the design and do not grant repository authority.
