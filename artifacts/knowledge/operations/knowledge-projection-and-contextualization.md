# Knowledge Projection And Contextualization

## Knowledge Identity

- Knowledge ID: `knowledge:operation:knowledge-projection-contextualization`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `task-purpose transformation of reusable knowledge into validated views and bounded consumer contexts`
- Owners: `knowledge curator, projection composer, and context assembler`
- Tags: `knowledge-projection, contextualization, task-semantics, derivation, normalization, execution-context`
- Last reviewed: `2026-08-23`
- Review cadence: `180 days or on projection, execution-context, authority, or transformation-contract change`
- Content revision: `knowledge-projection-contextualization/v2`
- Reuse role: `portable Projection model, transformation policy vocabulary, and validation procedure`

## Summary

Knowledge Projection selects and transforms source-backed reusable knowledge
for one declared task purpose without rewriting the source or granting new
authority. A Projection is the durable or ephemeral task knowledge view. An
Execution Context is a later, consumer-specific selection, ordering, and
compression of a validated Projection. Keeping them separate allows one
Projection to support planning, execution, validation, different agents, and
different context budgets while preserving provenance and omissions.

## Scope And Applicability

Use this model for research, planning, design, implementation, debugging,
review, testing, migration, operation, documentation, and decision support. It
applies to manual, lexical, sparse, dense, hybrid, graph, or agent-assisted
retrieval. It is particularly useful when tasks cross sources, require
derived implications, use lossy summarization, or need different phase and
consumer views.

It does not determine project authority, legal precedence, product scope,
runtime capability, publication permission, or semantic truth. Those remain
with owner sources and application policy.

## Knowledge Claims

| Claim ID                                      | Kind           | Reusable roles        | Statement                                                                                                                                                                                                                                      | Confidence | Source refs                                                                                               |
| --------------------------------------------- | -------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------- |
| `claim:projection:separate-layers`            | inference      | rationale, rule       | Reusable knowledge, task knowledge Projection, durable project view, and consumer Execution Context need distinct identities and lifecycles to prevent task-specific compression from rewriting reusable knowledge.                            | high       | `source:w3c:prov-o`, `source:local:task-context-reuse`, `source:local:reference-wiki`                     |
| `claim:projection:orthogonal-dimensions`      | inference      | rule, rationale       | Epistemic kind, task role, source class, normativity, lifecycle, applicability, overrideability, and origin answer different questions and should not be collapsed into one type field.                                                        | high       | `source:nist:ai-rmf`, `source:local:knowledge-governance`, `source:local:engineering-operating-model`     |
| `claim:projection:task-first`                 | inference      | procedure, rule       | Task objective, work kind, phase, targets, consumers, capabilities, expected output, risk, and failure concerns should be framed before retrieval so selection has an explicit applicability boundary.                                         | high       | `source:nist:ai-rmf`, `source:local:task-context-reuse`, `source:local:plan-efficiency`                   |
| `claim:projection:derived-distinct`           | fact           | evidence, rule        | Provenance can represent an entity derived through an activity from other entities, allowing source and derived knowledge to remain distinguishable and reconstructable.                                                                       | high       | `source:w3c:prov-o`                                                                                       |
| `claim:projection:authority-multidimensional` | inference      | constraint, rationale | Source family and retrieval relevance are insufficient for precedence; governing scope, normative force, applicability, freshness, overrideability, and authorized owner also matter.                                                          | high       | `source:nist:ai-rmf`, `source:local:engineering-operating-model`, `source:local:knowledge-governance`     |
| `claim:projection:compression-downstream`     | inference      | procedure, constraint | Compression should occur after a Projection is validated and should retain the source Projection digest, omitted claims, reasons, budget, and transformation lineage.                                                                          | high       | `source:w3c:prov-o`, `source:lost-middle`, `source:local:knowledge-contract`                              |
| `claim:projection:score-not-gate`             | inference      | constraint, risk      | Relevance, authority fit, applicability, freshness, redundancy, ambiguity, and conflict may support ranking or diagnosis, but one aggregate score must not override safety, policy, or unresolved conflict gates.                              | high       | `source:beir`, `source:owasp:rag-security`, `source:local:knowledge-governance`                           |
| `claim:projection:durable-reference`          | inference      | rule, procedure       | A project reference page is appropriate when a project-purpose Projection is expected to remain useful across tasks; one-off generated contexts should stay private or runtime-bound.                                                          | high       | `source:local:reference-wiki`, `source:local:project-structure`                                           |
| `claim:projection:runtime-join`               | owner-decision | procedure, constraint | A material execution should bind the selected Projection and Execution Context to its exact consumer, tool-policy selection, and session-memory cursor, then record each context transition without transferring authority among those owners. | high       | `source:local:ai-execution-envelope`, `source:local:runtime-session`, `source:local:knowledge-governance` |

## Sources And Provenance

| Source ID                                  | Authority        | Locator                                                                                                                          | Revision or observation                             | Supports                                                                                                                   | Limitations                                                                     |
| ------------------------------------------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `source:w3c:prov-o`                        | primary-external | [W3C PROV-O](https://www.w3.org/TR/prov-o/)                                                                                      | W3C Recommendation, 2013-04-30; observed 2026-08-12 | `claim:projection:separate-layers`, `claim:projection:derived-distinct`, `claim:projection:compression-downstream`         | General provenance vocabulary, not a local Projection contract.                 |
| `source:nist:ai-rmf`                       | primary-external | [NIST AI RMF 1.0](https://doi.org/10.6028/NIST.AI.100-1)                                                                         | January 2023; observed 2026-08-12                   | `claim:projection:orthogonal-dimensions`, `claim:projection:task-first`, `claim:projection:authority-multidimensional`     | Risk guidance; local owners decide exact authority and acceptance.              |
| `source:lost-middle`                       | primary-external | [Lost in the Middle](https://aclanthology.org/2024.tacl-1.9/)                                                                    | TACL 2024; observed 2026-08-12                      | `claim:projection:compression-downstream`                                                                                  | Model behavior varies; does not prescribe a specific context budget.            |
| `source:beir`                              | primary-external | [BEIR benchmark](https://openreview.net/forum?id=wCu6T5xFjeJ)                                                                    | NeurIPS 2021; observed 2026-08-12                   | `claim:projection:score-not-gate`                                                                                          | Retrieval benchmarks do not measure truth, authority, or local usefulness.      |
| `source:owasp:rag-security`                | primary-external | [OWASP RAG Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html)                   | observed 2026-08-12                                 | `claim:projection:score-not-gate`                                                                                          | Security guidance is not an applicability or decision authority.                |
| `source:local:task-context-reuse`          | owner-document   | [Task-context knowledge reuse](./task-context-knowledge-reuse.md)                                                                | `task-context-knowledge-reuse/v1`                   | `claim:projection:separate-layers`, `claim:projection:task-first`                                                          | Predecessor procedure combines task view and delivery context.                  |
| `source:local:reference-wiki`              | owner-document   | [Project Reference Wiki](../../../docs/reference/README.md)                                                                      | current branch revision                             | `claim:projection:separate-layers`, `claim:projection:durable-reference`                                                   | Project placement policy, not portable theory.                                  |
| `source:local:knowledge-governance`        | owner-document   | [Knowledge Governance](../governance/knowledge-governance.md)                                                     | current branch revision                             | `claim:projection:orthogonal-dimensions`, `claim:projection:authority-multidimensional`, `claim:projection:score-not-gate` | Provider-neutral and report-only; it does not own application decisions.        |
| `source:local:engineering-operating-model` | owner-document   | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)                                         | current branch revision                             | `claim:projection:orthogonal-dimensions`, `claim:projection:authority-multidimensional`                                    | Decision support only; no runtime or acceptance authority.                      |
| `source:local:plan-efficiency`             | owner-document   | [Plan Execution Efficiency Governance](../../agent-loop/document/plan-execution-readiness/plan-execution-efficiency-governance.md)                     | current branch revision                             | `claim:projection:task-first`                                                                                              | Plan context policy, not a retrieval implementation.                            |
| `source:local:knowledge-contract`          | owner-document   | [Knowledge Context Contract](../../agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md)                               | `knowledge-context/v2` candidate                    | `claim:projection:compression-downstream`                                                                                  | Combined packet; new sibling record kinds remain report-only.                   |
| `source:local:project-structure`           | owner-document   | [Project Structure](../../../docs/architecture/project-structure.md)                                                             | current branch revision                             | `claim:projection:durable-reference`                                                                                       | Repository-specific documentation placement.                                    |
| `source:local:ai-execution-envelope`       | owner-document   | [AI Execution Envelope Contract](../../agent-loop/spec/ai-execution-envelope/contract-overview.md#context-tool-and-memory-join) | current branch revision                             | `claim:projection:runtime-join`                                                                                            | Report-only join contract; runtime parity and authority remain separate.        |
| `source:local:runtime-session`             | owner-document   | [Runtime Work Session Governance](../../agent-loop/work/session-handoff-resume/runtime-work-session-governance.md)                               | current branch revision                             | `claim:projection:runtime-join`                                                                                            | Owns canonical session facts and projections, not reusable knowledge selection. |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `independent Phase 1 exact-candidate reviewer`
- Method: `accepted candidate fingerprint 19b6ca16a0b6c1f7c366ea013d56b71d50575f52f0eebd04e747cd9b810e6047 after claim-role, orthogonality, ownership, phase-sequencing, formatting, link, fitness, and diff checks`
- Residual uncertainty: `real retrieval, derivation quality, tokenizer accounting, consumer usefulness, production policy, and later candidate changes remain unproven`
- Additive v2 review note: `the context/tool/memory join is locally
contract-aligned and checker-backed, but independent runtime-parity
acceptance remains pending`

## Projection Model

### Task semantic frame

Record the objective, work kind, phase, targets, scopes, consumers, intended
use, required capabilities, expected output, risk class, and failure concerns
before selection. Common work kinds include `research`, `planning`, `design`,
`implementation`, `debugging`, `review`, `testing`, `migration`, `operation`,
`documentation`, and `decision_support`. Common phases are `planning`,
`execution`, and `validation`.

### Orthogonal claim dimensions

- **Epistemic kind:** whether the statement is a fact, inference, observation,
  procedure, or decision context.
- **Knowledge role:** how the statement is used in this Projection, such as a
  constraint, rule, decision, rationale, example, evidence, interface, risk,
  exception, or assumption.
- **Source authority class:** what provenance family owns or reports the source;
  it does not by itself decide normative force or freshness.
- **Normativity:** the scoped force applied to the claim: normative, advisory,
  or informative. It is independent of source authority and lifecycle.
- **Lifecycle and freshness:** publication/review state and recency relative to
  the declared freshness policy; neither is a synonym for authority.
- **Applicability:** included and excluded scopes, prerequisites, targets,
  versions, valid time, limitations, and uncertainty.
- **Overrideability:** whether a statement is non-overridable, owner-only, or
  overridable in that scope.
- **Origin:** whether the claim is copied from a source claim or derived.

A fact is not automatically a constraint; a procedure can also be a rule; an
implementation observation may be current without being normative.

### Transformations

Use explicit transformation kinds:

| Kind              | Typical semantic effect | Default posture                                                         |
| ----------------- | ----------------------- | ----------------------------------------------------------------------- |
| selection         | preserving              | allowed with disposition evidence                                       |
| filtering         | preserving              | allowed with exclusion reason                                           |
| reordering        | preserving              | allowed with order rationale                                            |
| grouping          | preserving              | allowed when claim identity remains                                     |
| deduplication     | refining                | allowed when distinct applicability is not erased                       |
| normalization     | refining                | allowed with vocabulary and term mapping                                |
| summarization     | lossy                   | conditional on lineage, limitations, and validation                     |
| contextualization | refining or deriving    | conditional on explicit task frame and applicability                    |
| derivation        | deriving                | conditional on input claims, rule, confidence, and verification         |
| generalization    | deriving and lossy      | conditional; requires material review                                   |
| compression       | lossy                   | downstream of accepted Projection; preserve omissions and delivery refs |

### Derived claims

A derived claim records its statement, inference kind, task roles, input claim
refs, derivation rule or method, confidence, assumptions, limitations,
verification state, and reviewer when material. It remains derived even after
review. Acceptance means the inference is usable in the declared scope, not
that it became a source fact.

### Authority application

Bind each material authority decision to a scoped policy. Preserve source
class, normativity, applicability, freshness, overrideability, decision owner,
and evidence. Non-overridable legal, security, privacy, and accepted owner
constraints cannot be weakened by task text, rank, majority, or model output.
Current code may be authoritative evidence of implementation state while still
conflicting with an accepted target policy.

### Phase-aware views

- Planning emphasizes owner boundaries, decisions, dependencies, alternatives,
  risks, and unknowns.
- Execution emphasizes interfaces, procedures, constraints, examples, target
  revisions, and stop conditions.
- Validation emphasizes invariants, acceptance criteria, negative cases,
  safety, regression risks, and evidence requirements.

One Projection may expose several named views, or separate Projections may be
created when targets, authority policy, or lifecycle differ.

### Execution context

Create an Execution Context only from an identified Projection revision and
digest. Record consumer capability, selected claim order, excerpts, delivery
constraints, declared/measured budget, compression transformations, omitted
claims and reasons, conflict/unknown preservation, safety disposition,
validation, and context digest.

### Runtime context transition

Before a material non-communication tool call, bind the Projection and
Execution Context to the exact objective/target revision, consumer, selected
tool policy, authority ceiling, and canonical session event cursor through
`context-tool-memory-binding/v1`. This is a join record, not a new knowledge,
tool, memory, or authority owner.

After each bounded step, `loop-step-receipt/v1` records the before/after
context digests, transformation refs, selected and omitted claims, tool
attempt and settlement, memory candidates, checkpoint cursor, limitations,
and next decision. A tool result enters context as a sourced observation. It
enters episodic memory only through the canonical ledger, and it enters
reusable semantic or procedural memory only through validation and the
destination owner's publication process.

Reassemble or invalidate context when the objective, target, governing claim,
capability, authority, privacy classification, or event cursor changes. A
compressed context keeps omission and transformation lineage. An invalidated
context cannot continue merely because a previous model response appeared
coherent.

## Multi-perspective Agent Pattern

Use a risk-selected pipeline rather than one agent per field:

1. A task-semantic analyst frames the task without retrieving conclusions.
2. Source, authority/applicability, terminology, and adversarial scouts may run
   in parallel with bounded, source-diverse inputs.
3. A derivation analyst is added only when new implications are required.
4. One curator composes the Projection and preserves dissent.
5. One context assembler performs consumer-specific compression.
6. A distinct validator tests the exact Projection or Execution Context.
7. One publication owner may publish a durable view after settlement.

Agent count is not evidence independence. Record source-family, framing,
model/tool, prior-output exposure, and organizational correlation. No vote
resolves semantic truth or authority.

## Evaluation

Evaluate Projection and delivery separately. Useful dimensions include
applicability, source coverage, grounding, contradiction coverage,
normalization fidelity, derivation validity, transformation fidelity,
redundancy, ambiguity, freshness, safety, privacy, budget, omission risk, and
context positioning. Record evaluator and dataset revisions and limitations.

Candidate signals may include relevance, authority fit, applicability,
freshness, redundancy, ambiguity, and conflict risk. Keep them as a vector
where possible. If a combined score is displayed, retain the formula and
component measurements and mark `authorityEffect: none`.

## Relationships

- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:ai:rag-knowledge-system-lifecycle`
- `knowledge:ai:llm-application-engineering`
- `knowledge:operation:evidence-cross-validation`
- `knowledge:governance:repository-policy`

## Retrieval Cues

`knowledge projection`, `task knowledge view`, `contextualization`, `task
semantics`, `knowledge role`, `normativity`, `derived claim`, `normalization`,
`phase-aware context`, `execution context`, `context compression`, `omission`.
`context tool memory binding`, `context transition`, `loop step receipt`,
`context invalidation`.

## Unknowns And Conflicts

There is no universally correct task taxonomy, authority precedence, context
budget, or utility formula. A durable project reference may be more reusable
inside one repository than a portable artifact page, but this does not make it
a general source. Derived claims can be valuable while remaining uncertain.
Large contexts can improve recall and simultaneously increase ambiguity,
privacy exposure, cost, and position sensitivity.

## Invalidation And Refresh

Refresh on Projection or Execution Context contract change, new provenance or
RAG-security guidance, repeated inference-promotion errors, reference-placement
drift, new application authority policy, or production pilot evidence.

## Non-Authority Boundary

This page cannot authorize source access, scope, policy override, task
mutation, tool use, publication, acceptance, deployment, or any external
effect. It does not prove that a generated Projection or context is correct.

## Change History

- 2026-08-23: Added the digest-bound runtime join between Projection,
  Execution Context, selected tool policy, and canonical session memory, plus
  step-level transition and publication boundaries.
- 2026-08-12: Separated task knowledge Projection from consumer Execution
  Context and defined task, role, authority, transformation, derivation, and
  phase-aware reuse concepts.
