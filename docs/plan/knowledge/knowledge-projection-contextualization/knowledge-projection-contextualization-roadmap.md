# Knowledge Projection And Contextualization Roadmap

- Plan ID: `knowledge-projection-contextualization`
- Plan status: `completed`
- Owner: `knowledge-projection-publication-owner`
- Predecessor plan: `knowledge-context-architecture`
- Selected base: `1e4989bc73700507052c1868bbcea8dbdd49a941`
- Canonical state namespace:
  `.collab/memory/knowledge-projection-contextualization/`

## Objective

Evolve the accepted knowledge-context foundation into an explicit, reusable
projection pipeline. Separate owner sources, reusable knowledge, durable
project-purpose views, task knowledge projections, and consumer-specific
execution contexts without changing their authority. Make task semantics,
knowledge roles, normativity, derivation, normalization, transformation,
conflict resolution, compression, and validation reconstructable through
provider-neutral records.

This roadmap orders work only. Each phase document is an independent execution
contract. Attempts, workers, blockers, transition decisions, and mutable phase
state remain under the canonical state namespace.

## Phase Sequence

| Order | Phase                                       | Contract                                                                                                  |
| ----- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 0     | baseline and compatibility decision         | [phase-0-baseline-and-compatibility.md](./phases/phase-0-baseline-and-compatibility.md)                   |
| 1     | projection knowledge and normative guidance | [phase-1-projection-knowledge-and-governance.md](./phases/phase-1-projection-knowledge-and-governance.md) |
| 2     | projection and execution-context contracts  | [phase-2-projection-and-execution-contracts.md](./phases/phase-2-projection-and-execution-contracts.md)   |
| 3     | reference adaptation and validation         | [phase-3-reference-adaptation-and-validation.md](./phases/phase-3-reference-adaptation-and-validation.md) |

## Selected Architecture

```text
Canonical / Owner Sources
          │
          ▼
Reusable Knowledge Store
artifacts/knowledge
          │
          ▼
Knowledge Projection
task purpose + phase + authority/application decisions
          │
    ┌─────┴────────────────┐
    ▼                      ▼
Durable Project View       Ephemeral Task View
docs/reference             private/runtime artifact
    │                      │
    └──────────┬───────────┘
               ▼
Execution Context
consumer-specific ordered and compressed delivery
               │
               ▼
Execution → evidence → evaluation → feedback/change set
```

## Plan-wide Invariants

- Owner sources retain truth, decision, scope, and effect authority.
- `artifacts/knowledge/**` stores sanitized reusable knowledge; it does not
  become canonical merely because it is indexed or retrieved.
- `docs/reference/**` publishes durable project-purpose projections, not every
  generated task context or mutable run state.
- A knowledge projection and an execution context have distinct identities,
  revisions, digests, lifecycle, and validation.
- Epistemic kind, task role, source class, normative force, lifecycle status,
  applicability, and overrideability are separate dimensions.
- Derived claims never silently become source facts. Every derivation retains
  input claim refs, a rule or method ref, confidence, and verification state.
- Retrieval score and agent agreement never grant authority or compensate for
  unresolved material conflict, unsafe content, or non-overridable policy.
- `knowledge-context/v1`, `knowledge-context/v2`, and
  `knowledge-change-set/v1` remain readable and unchanged.
- All new checks begin report-only. Hard enforcement requires separate
  evidence and an authorized promotion decision.

## Compatibility Decision

Do not add fields to `knowledge-context/v2`. Add sibling record kinds
`knowledge-projection/v1` and `execution-context/v1` to the existing
provider-neutral package. A future migration may retire the combined v2 packet
only after real producers and consumers prove that the split is useful and
compatible. Missing projection-only meaning in legacy packets remains
`unknown`; adapters must not infer it.

## Agent Architecture

Use bounded fan-out only when novelty, risk, ambiguity, or source conflict
requires it. The available roles are task-semantic analyst, source scout,
authority/applicability analyst, terminology analyst, derivation analyst,
adversarial conflict reviewer, projection curator, context compressor,
independent validator, and publication owner. One worker may cover compatible
roles, but curator and validator remain distinct for material changes.

## Validation Ladder

1. Markdown format and strict link checks.
2. Knowledge/reference page fitness.
3. Schema, examples, checker unit tests, and adversarial fixtures.
4. Loop package, registry, and architecture checks.
5. Central `npm run fitness` and `npm run typecheck` where environment health
   permits.
6. Independent read-only review of the exact candidate fingerprint.

## Completion Contract

- The target architecture and gap analysis are recorded as planning evidence.
- Reusable Projection theory is published and indexed.
- A normative contextualization guideline defines `MUST`, `SHOULD`, `MAY`, and
  `MUST NOT` behavior.
- Both new record kinds have schemas, vocabularies, valid examples,
  deterministic semantic checks, and negative fixtures.
- `docs/reference` explains durable Projection placement and binds one example
  to a Projection profile without duplicating reusable theory.
- Independent review records acceptance or exact limitations.

## Stop, Retry, And Rollback

Stop on dirty ownership ambiguity, governing digest or HEAD drift, breaking
legacy behavior, source-versus-derived conflation, a universal precedence rule
that permits task text to override non-overridable policy, sensitive content,
or a checker that claims semantic truth. Retry only a changed candidate or
changed external blocker within phase limits. Roll back by removing or
superseding this plan's new record kinds and documents; never rewrite accepted
v1/v2 history or reset unrelated work.

## Non-Scope

- Production retrieval, vector database, embedding, model, tokenizer, or agent
  runtime integration.
- Automatic publication into `docs/reference`.
- Choosing project-specific legal, security, retention, or decision owners.
- Migrating every existing reference page.
- Promoting report-only checks to hard enforcement.
