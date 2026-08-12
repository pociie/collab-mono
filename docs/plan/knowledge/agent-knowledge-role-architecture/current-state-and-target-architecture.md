# Agent Knowledge-role Architecture: Current State And Target

## Record Status

- Observed: `2026-08-12`
- Baseline HEAD: `08add5043c2c1e9298cef1cb9860697d79d813ec`
- Predecessor: `knowledge-projection-contextualization`
- Evidence class: planning analysis
- Authority effect: `none`

This record selects the problem frame used by the roadmap. It does not grant an
agent permission, assign a runtime worker, accept a Projection, or advance a
phase.

## Accepted Foundation

The predecessor separates owner sources, reusable knowledge, durable project
views, task-purpose Knowledge Projections, and consumer-specific Execution
Contexts. It also separates epistemic kind, task role, authority, normativity,
applicability, derivation, conflict, and transformation lineage.

The existing agent architecture separately defines reusable responsibility
classes, authority modes, project role profiles, loop-local composition, user
selection, and runtime assignment. Runtime assignment remains mutable state
under `.collab/memory/**`.

## Observed Gap

The two foundations are not yet joined by a provider-neutral contract:

| Concern        | Current representation                  | Gap selected by this plan                                                 |
| -------------- | --------------------------------------- | ------------------------------------------------------------------------- |
| responsibility | reusable responsibility class           | no explicit Knowledge Projection duty                                     |
| authority      | authority mode and non-authority list   | no binding from permitted decisions to usable claim roles and normativity |
| persona        | implicit in role prose                  | persona can be mistaken for permission or expertise                       |
| instructions   | profile purpose and procedure fragments | no reconstructable instruction assembly or tradeoff policy                |
| knowledge use  | context curator selects evidence        | no phase, claim-role, conflict, unknown, and budget contract per agent    |
| dynamic agents | loop-specific discovery constraints     | no evidence-backed synthesis record or inheritance rule                   |
| validation     | generic independent review              | no independent validation of knowledge use and synthesized authority      |
| lifecycle      | source profiles and runtime assignments | no expiry, promotion, or reuse policy for ephemeral agents                |

## Target Axes

Every registered or dynamic agent is described through orthogonal axes:

1. **responsibility**: the outcome the agent owns;
2. **authority envelope**: decisions and actions it may take;
3. **non-authority**: decisions and effects it must not claim;
4. **persona**: communication and epistemic stance only;
5. **instruction contract**: objective, procedure, stop rules, and prohibited
   shortcuts;
6. **knowledge-use contract**: Projection phase, allowed claim roles,
   authority handling, conflicts, unknowns, derivations, exclusions, and
   delivery budget;
7. **decision policy**: ordered tradeoff criteria, thresholds, tie breakers,
   reversibility, and escalation;
8. **capability envelope**: tools, skills, execution surface, and model bounds;
9. **output and validation contract**: typed outputs, evidence, independent
   reviewer, and acceptance owner;
10. **runtime lifecycle**: assignment identity, expiry, observation, and
    promotion disposition.

Persona, model capability, retrieved similarity, and agent agreement have
`authorityEffect: none`.

## Target Dynamic-agent Pipeline

```text
Task semantics
  -> registered-profile coverage check
  -> explicit uncovered responsibility
  -> reusable archetype inheritance
  -> bounded authority and non-authority
  -> Knowledge Projection binding
  -> persona and instruction assembly
  -> ordered tradeoff policy
  -> capability/output/validation binding
  -> ephemeral runtime assignment
  -> evidence and independent validation
  -> expire, revise, or propose reusable promotion
```

An ad hoc prompt is not a dynamic-agent definition. The synthesis record must
explain why existing agents are insufficient, which reusable meanings are
inherited unchanged, which task-specific fields are added, and who may validate
or promote the result.

## Orchestration Decision

- Prefer deterministic workflow composition when routing and validation rules
  are known.
- Use an LLM coordinator only for bounded decomposition or routing where task
  shape cannot be predicted economically.
- Use manager-style composition when one owner must synthesize outputs and
  retain final authority.
- Use handoff only when the receiving specialist may legitimately become the
  active owner within a declared boundary.
- Use parallel perspectives only when independence, latency, ambiguity, or
  risk justifies the coordination cost.
- Keep curator and validator distinct for material Knowledge Projection or
  dynamic-agent changes.

## Source-access Decision

The user-supplied WikiDocs page `https://wikidocs.net/336719` returned a
Cloudflare verification page through normal and text-proxy access, while its
documented API required authentication. This plan records the page as a
requested but unavailable contextual source. It does not infer its content.
Architecture claims are instead grounded in accessible primary sources and
official implementation guidance; the page remains a freshness trigger for a
future authenticated review.

## Compatibility Decision

- Extend the existing role-profile meaning additively.
- Add a sibling `dynamic-agent-blueprint/v1` contract rather than encoding
  dynamic agents as unstructured prompt text.
- Keep reusable profiles in `artifacts/agents/**` and runtime assignments in
  `.collab/memory/**`.
- Keep source knowledge and project-specific agent bindings separate.
- Do not change existing authority modes or infer new permissions.
- Begin all new semantic checks as report-only.

## Residual Limits

This slice can prove document, schema, fixture, and deterministic checker
behavior. It cannot prove model expertise, runtime agent quality, production
retrieval, prompt-injection resistance, provider isolation, latency, cost, or
real-task improvement without later runtime pilots and evaluations.
