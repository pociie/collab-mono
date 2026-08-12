# Agent Knowledge-role Architecture Roadmap

- Plan ID: `agent-knowledge-role-architecture`
- Plan status: `completed`
- Owner: `knowledge-role-architecture-owner`
- Predecessor plan: `knowledge-projection-contextualization`
- Selected base: `08add5043c2c1e9298cef1cb9860697d79d813ec`
- Canonical state namespace:
  `.collab/memory/agent-knowledge-role-architecture/`

## Objective

Bind reusable and dynamically synthesized agents to explicit Knowledge
Projection roles, authority boundaries, persona, instructions, decision
tradeoffs, capabilities, outputs, validation, and lifecycle. Make those
bindings usable by `artifacts/loop-architecture/**` without turning prompts,
personas, retrieved claims, or model confidence into authority.

This roadmap orders work only. Each executable phase has its own contract;
mutable status and transitions remain under the canonical state namespace.

## Phase Sequence

| Order | Phase                                        | Contract                                                                                                  |
| ----- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 0     | evidence and target selection                | [phase-0-evidence-and-target-selection.md](./phases/phase-0-evidence-and-target-selection.md)             |
| 1     | reusable knowledge and agent-use governance  | [phase-1-knowledge-and-agent-use-governance.md](./phases/phase-1-knowledge-and-agent-use-governance.md)   |
| 2     | dynamic-agent contract and reusable profiles | [phase-2-dynamic-agent-contract-and-profiles.md](./phases/phase-2-dynamic-agent-contract-and-profiles.md) |
| 3     | loop integration, validation, and adoption   | [phase-3-loop-integration-and-validation.md](./phases/phase-3-loop-integration-and-validation.md)         |

## Plan-wide Invariants

- Responsibility, authority, persona, instructions, knowledge use, capability,
  output, validation, and lifecycle remain distinct.
- Persona and retrieved knowledge never expand authority.
- Dynamic synthesis starts from an explicit registered-profile coverage gap.
- A dynamic agent inherits a reusable responsibility archetype and narrows its
  authority; it does not invent a new permission class.
- Task-specific tradeoffs use ordered criteria, thresholds, and tie breakers;
  opaque scalar scores are advisory only.
- Material agents cannot self-validate their own Projection or authority
  binding.
- Reusable source profiles remain under `artifacts/agents/**`; runtime
  assignments and ephemeral instances remain under `.collab/memory/**`.
- Existing agent profiles remain readable. New fields are additive and new
  checks begin report-only.

## Validation Ladder

1. Markdown format, strict links, and artifact-knowledge fitness.
2. JSON Schema validation and deterministic positive/negative fixtures.
3. Agent-profile and authority-map consistency checks.
4. Loop package, registry, and architecture checks.
5. Central `npm run fitness` and `npm run typecheck` when applicable.
6. Exact-candidate review and worktree settlement before delivery.

## Completion Contract

- The source strategy and selected target architecture are recorded.
- Reusable agent-role, persona, orchestration, and dynamic-composition knowledge
  is published and indexed.
- Loop governance defines Knowledge Projection binding and dynamic synthesis.
- `dynamic-agent-blueprint/v1` has a schema, vocabulary, examples, semantic
  checker, and deterministic tests.
- Project reusable profiles express persona, instructions, knowledge use,
  tradeoffs, authority, outputs, and validation.
- At least one operating loop binds the new contract without claiming runtime
  proof.
- Adoption limits and follow-up pilot needs are explicit.

## Stop And Replan

Stop on owner-source drift, authority expansion, profile incompatibility,
untraceable knowledge use, hidden dynamic instructions, self-validation,
sensitive data, or a checker that claims semantic truth. Repeated identical
findings or unchanged external blockers route to replan rather than equivalent
new tasks.

## Non-scope

- Running model-backed dynamic agents in production.
- Selecting a provider, model, vector database, or prompt framework.
- Automatically promoting an ephemeral agent to reusable status.
- Hard-gating all existing profiles.
- Migrating every agent or loop in one change.
