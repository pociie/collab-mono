# Architecture Domain Research Contract

## Purpose

`architecture-domain-research-contract/v1` is the provider-neutral,
report-only contract for classifying architecture concerns represented under
`artifacts/**`, binding domain-specific research objectives to immutable local
evidence, comparing composable and opposing traits, preserving cross-domain
dependencies and tensions, and translating accepted findings into bounded work
applications.

The contract does not create another execution loop. It prepares qualified
input for six-mode routing, engineering reuse decisions, Knowledge Projection,
and the existing
[Workflow Pattern Execution](../../../agent-loop/operation/workflow-pattern-execution/workflow-pattern-execution-governance-structure.md)
loop. A valid packet grants no ownership, phase, capability, effect,
instruction-admission, approval, acceptance, integration, publication, or
settlement authority.

## Scope Boundary

Version 1 reads and proposes writes only under `artifacts/**`. The schema fixes
`objective.scope` to `artifacts_only`, fixes `allowedWriteRoots` to
`artifacts/`, and rejects non-artifact source or write paths. Product source,
`docs/**`, `config/**`, `governance/**`, `.collab/**`, provider-private state,
and live runtime mutation are outside this contract.

The catalog classifies artifact architecture. It does not reclassify product
domains or replace their owners.

## Package Layout

```text
architecture-domain-research-contract/
  README.md
  schemas/
    architecture-domain-catalog.schema.json
    architecture-domain-coverage-index.schema.json
    architecture-domain-evaluation-corpus.schema.json
    architecture-domain-research-packet.schema.json
    architecture-domain-semantic-ir.schema.json
    architecture-domain-workflow-projection.schema.json
  vocabularies/
    architecture-domain-catalog.json
    architecture-domain-coverage-index.json
  examples/
    artifact-architecture-research-packet.example.json
    artifact-architecture-domain-semantic-ir.example.json
    artifact-architecture-domain-semantic-ir.candidate.json
    architecture-domain-evaluation-corpus.example.json
    artifact-domain-workflow-projection.example.json
  references/
    current-artifact-architecture-domain-research.md
    architecture-domain-quality-improvement-plan.md
    architecture-domain-quality-review.md
  scripts/
    check_architecture_domain_coverage.cjs
    check_architecture_domain_evaluation.cjs
    check_architecture_domain_research_fitness.cjs
    check_architecture_domain_semantic_ir.cjs
    test_check_architecture_domain_coverage.cjs
    test_check_architecture_domain_evaluation.cjs
    test_check_architecture_domain_research_fitness.cjs
    test_check_architecture_domain_semantic_ir.cjs
    check_architecture_domain_research.cjs
    check_architecture_domain_workflow_projection.cjs
    test_check_architecture_domain_research.cjs
    test_check_architecture_domain_workflow_projection.cjs
```

## Contract Layers

The package keeps eight records or decisions distinct:

1. the domain catalog owns stable domain identities, research objectives,
   evidence kinds, artifact classes, trait dimensions, candidate workflow
   patterns, and cross-domain edges;
2. the coverage index projects every unique portable artifact entry in the
   loop-artifact registry to exactly one primary domain while preserving
   secondary domains, responsibility owner, applicable traits, and limitations;
3. a research packet binds one objective revision, exact source snapshot,
   selected domain assessments, findings, unknowns, conflicts, trait
   assessments, and lossless synthesis;
4. work applications translate accepted claims into bounded candidate work,
   but remain pre-execution and report-only;
5. a workflow projection binds the checked packet, application, accepted
   claims, route state, runtime requirements, and existing workflow candidate;
6. an evaluation corpus covers every domain and required adversarial family
   with a deterministic non-compensatory oracle; and
7. the semantic IR normalizes candidate domain, rule, contract, consumer, and
   context-map edge identities plus a digest-bound compact projection of its
   deterministic on-demand impact indexes; and
8. the existing workflow-pattern execution record owns actual activation,
   waves, handoffs, completion, validation, delivery handoff, and settlement.

The additive `architecture-domain-semantic-ir/v1` layer normalizes domain,
material-rule, contract, consumer, and explicit context-map edge identities.
Its thirteen forward/reverse indexes and source invalidation closures are
derived on demand from one typed directed impact graph. The tracked candidate
stores only their count, row/ref/byte observations, algorithm version, and
digest; these are projections rather than separately authored ownership facts.
The synthetic `.example.json` remains the pending baseline. The additive
`.candidate.json` preserves the same frozen 14 domain identities, 112 Phase 00
material-rule candidates, and 13 catalog edge candidates while recording one
exact proposed disposition for every item. A candidate `bound` relation means
only that direct semantic-identifier and catalog evidence supports the proposed
IR relation; it is not owner acceptance. Unsupported primary mappings,
secondary mappings, contracts, translations, owners, consumers, delivery,
enforcement, and rule-to-edge closure remain explicit per-target
`proposed_deferment` records.

Semantic-IR validation reports structural validity, referential validity,
freshness, qualification readiness, and external semantic acceptance as five
separate axes. A structurally valid pending candidate remains
`qualificationReady: false` and `semanticAcceptance: required_external`;
neither the schema nor checker accepts domain meaning, owner authority, a phase
transition, successor activation, or runtime adoption.

`sourceSnapshot.artifactBindings` are versioned cross-root evidence, not claims
about mutable working-tree paths. The checker performs provider-neutral local
Git object reads at the exact full `sourceSnapshot.repositoryCommit`, then
computes each declared raw or canonical digest from those historical bytes. An
unavailable commit, unavailable path at that commit, or digest mismatch fails
freshness without changing the accepted semantic-IR artifact bytes.
Revision-2 checker/schema byte measurements are derived from accepted commit
`2fcf9c55723ca5bbc1e00756ed88c7ff749326c9` when validating the exact accepted
candidate. Newly generated or non-accepted candidates measure current
checker/schema bytes, so evolving implementation cost remains truthful without
rewriting the accepted artifact or its downstream identity.

The candidate keeps canonical content artifact-only. Cross-root Phase 00 and
Phase 05 evidence is represented by portable evidence IDs, versions, and raw
SHA-256 digests under a `digest_only_read_only` envelope. Locators are supplied
only at validation time and are never stored in the tracked IR. A missing
readback is reported separately from schema, reference, or semantic acceptance;
when locators are supplied, the checker reads without mutation and rejects any
digest drift.

Candidate population digests keep identity and disposition distinct. Shared
deferment-policy definitions resolve each target's policy without repeating
the same policy payload 139 times. Owner-pending rows are derived from target
dispositions, while Phase 10 binds the unresolved deferment count and set
digest instead of copying the complete ref list. The frozen material-rule and
edge digests remain unchanged, while the domain,
rule, edge, and deferment disposition digests bind the exact proposal reviewed
later. The recorded byte, property, graph-vertex, undirected-link, and
source-closure measurements are observed Phase 00 baselines, never budgets or
acceptance thresholds. `P-EWO-011` and `P-EWO-012` remain separately identified
as proposed-partial, non-enforcing dispositions until independent review and
owner acceptance bind the exact candidate.

## Guaranteed And Discovered Evidence

Guaranteed local evidence consists of this package's catalog, schemas,
checker, fixtures, reference guide, and the registered artifact contracts they
link at the bound repository revision. Objective facts, live consumers,
runtime capabilities, owner decisions, worktree state, review results, and
accepted outcomes are discovered evidence. They must be supplied by an exact
source snapshot or the separately owning runtime contract; package existence
never supplies them.

## Domain And Trait Model

The catalog defines 14 artifact-architecture domains:

- architecture language and responsibility boundaries;
- knowledge, context, and evidence;
- six-mode routing and workflow-pattern selection;
- workflow, loop, and dynamic composition;
- agent responsibility, knowledge use, and instruction quality;
- authority, admission, human gates, and assurance;
- runtime capability, tools, providers, and environment;
- work coordination, phase control, and change propagation;
- execution, handoff, result reconciliation, and review;
- runtime state, lifecycle, convergence, and recovery;
- worktree, source control, integration, and delivery;
- artifact identity, memory, privacy, and retention;
- quality gates, evaluation, reuse decisions, and promotion; and
- observability, feedback, improvement, and retirement.

Opposing traits are modeled as dimensions with explicit combination rules,
not as unlabeled preferences. For example, `policy` constrains `mechanism`,
`provider_neutral` semantics connect to `provider_bound` adapters, and
`deterministic` validation complements rather than replaces `semantic`
review. A packet records `left_pole`, `right_pole`, `balanced`,
`context_dependent`, `unavailable`, or `conflicting`, and then explains the
cross-domain composition.

## Research Workflow

1. Resolve the six-mode structural decision and record the exact objective,
   revision, artifact-only boundary, success criteria, and missing or
   conflicting facts.
2. Bind the exact catalog digest and an immutable artifact source snapshot.
   Every source carries its content digest, evidence kind, and bounded role.
3. Select only domains material to the objective. For each, select catalog
   research-objective IDs and collect required evidence kinds.
4. Produce findings with claim identity, source refs, confidence,
   applicability, and limitations. Preserve unknowns and conflicts as their
   own records.
5. Assess applicable trait dimensions, then record cross-domain dependency,
   constraint, reinforcement, tension, conflict, validation, observation, or
   delivery relationships.
6. Reconcile every claim as accepted, rejected, deferred, or unresolved. The
   checker requires lossless coverage of findings, unknowns, and conflicts;
   only a selected `fan_out_fan_in` pattern names this boundary fan-in.
7. Translate accepted claims into ordered work applications with exact
   domains, inputs, outputs, artifact-only write paths, owners, independent
   validators, validation criteria, stop conditions, and one pattern
   candidate.
8. Bind a prompt-engineering contract for every model-backed consumer. Store
   references, digests, method IDs, Knowledge Projection refs, and budgets
   only.
9. Recheck all seven independent gates: ownership, phase, capability, effect,
   instruction admission, independent validation, and settlement.
10. After a separate route and admission decision, hand the candidate to the
    existing workflow-pattern execution loop. Do not infer activation from a
    valid research packet.

## Governance And Guardrails

Governance owners decide domain applicability, materiality, semantic meaning,
thresholds, exceptions, acceptance, publication, integration, and promotion.
Deterministic guardrails own closed shape, identities, digests, evidence
relationships, privacy exclusions, lossless synthesis, artifact-only write
claims, and none-effect output. Neither side may compensate for the other: an
owner decision cannot make malformed evidence valid, and a passing guardrail
cannot grant governance authority.

## Deterministic Invariants

The checker verifies:

- closed catalog and packet schemas plus canonical SHA-256 integrity;
- catalog class, evidence-kind, trait, pattern, domain, objective, edge, and
  artifact-reference resolution;
- artifact-only portable paths and exact content digests for every source;
- required evidence-kind coverage for every selected domain;
- finding-to-objective and evidence-to-snapshot bindings;
- applicable, unique trait dimensions and cross-domain composition coverage;
- lossless claim, unknown, and conflict synthesis;
- accepted-claim-only work derivation, ordered dependencies, artifact-only
  write paths, and owner-validator separation;
- exact model-consumer to prompt-contract binding coverage;
- all seven gate identities while forbidding the packet from claiming that an
  externally owned gate is satisfied;
- validator separation from assessment, synthesis, and work owners;
- limited validation when unknown or material conflict remains; and
- absence of tracked prompt bodies, private reasoning, transcripts,
  raw provider responses, provider-private locators, personal data,
  credential-like values, absolute local paths, or runtime terminal handles.

For the semantic IR it also verifies exact compatibility populations,
closed domain/rule/contract/edge references, complete declared secondary-domain
sets, provided/consumed contract direction, translation-owner dispositions,
deterministic compact-index integrity, typed directed source-change closure,
and full/change-scoped result ordering. A source reaches only its direct rules
and their primary or explicit secondary domains; reaching a domain does not
walk back to sibling rules. A direct domain, contract, or edge change reaches
its declared bounded dependents, while a reached proposed-deferred edge cannot
bridge to an unrelated domain. The catalog edge trigger directly reaches all
thirteen edge candidates. Directories, artifact/document roles, runtime layers,
providers, tools, and generated views cannot be used as semantic domain or
owner evidence.
Candidate checks additionally require one per-target deferment for every
unresolved domain facet, rule mapping or facet, and edge contract or
translation identity. Each deferment names its reason, non-enforcement
boundary, evidence, reassessment owner, wake condition, and invalidation
condition. The thirteen forward/reverse indexes and source closures are
derived from one memoized typed impact graph per report, and full and
change-scoped validation share deterministic result order across every known
source, rule, domain, contract, edge, consumer, and trigger identity.

## Optimization Accounting

The candidate records exact observed—not budgeted—measurements for the Phase 00
baseline and its final repository-formatted form: tracked bytes, physical lines, recursive
object properties, recursive array items, derived index rows/refs/bytes,
derivable-copy counts, lookup hops, exhaustive fan-out distribution,
selectivity checks, shifted storage-to-derivation cost, and checker/schema
maintenance deltas. The checker recomputes every value from the current files;
changing a recorded number without changing the measured source produces
`optimization_measurement_drift`.

Candidate generation uses the repository formatting wrapper, then repeats
format, physical measurement, internal digesting, and regeneration until the
formatted bytes reach a fixed point. The generator writes those final bytes
once. Regeneration must equal the tracked file byte-for-byte, and a second
repository-format pass must be a no-op. `--print-candidate-binding` prints the
full raw file digest, canonical internal digest, tracked byte and physical-line
counts, baseline deltas, population/disposition/deferment digests, and compact
index-projection digest from the same final bytes.

Phase 05 Revision 4 is an object-validation parity correction, not a new
semantic model revision. The candidate therefore retains semantic IR, phase,
domain-model, and context-map revision `2`, while its existing fifth
`digest_only_read_only` external evidence binding points to the authoritative
Revision-4 executing transition at
`sha256:646c0aad81af634d1a06cf6f5c0b0b151e41f3b659d1ec1f62d1b2b513db4f53`.
The current fixed point is 291,782 tracked bytes and 8,217 physical lines
(baseline deltas +87,145 bytes and +1,826 lines), with raw digest
`sha256:97305d8244bb8148a8722bbd8567cb280f03ef7aa7e0b8a4ee4587e45f82bbbf`
and internal digest
`sha256:33dc4e18e10545bf74dae5ed40bf664e1d1b7368de21120cebc66719317756b1`.

High-cardinality index rows remain available through `--print-indexes`. The
candidate does not store them. Its compact projection must match the same
on-demand result or validation reports `compact_index_projection_drift`.

The checker does not prove semantic truth, source applicability, research
completeness, independence in practice, runtime capability, pattern
activation, quality, authority, acceptance, publication, integration, or
settlement.

## Role Separation

The same role separation applies whether one coordinator performs several
bounded stages or a selected multi-agent pattern distributes work.

| Responsibility           | Owns                                                                                | Must not own                                  |
| ------------------------ | ----------------------------------------------------------------------------------- | --------------------------------------------- |
| scope and snapshot owner | objective boundary, catalog binding, exact shared evidence baseline                 | domain findings or acceptance                 |
| domain researcher        | one bounded domain, selected questions, claims, unknowns, conflicts, and traits     | another domain or result acceptance           |
| contradiction reviewer   | counterevidence, source and framing correlation, material conflict                  | repair or consensus                           |
| synthesis owner          | lossless classification and cross-domain relationships                              | validation or acceptance                      |
| work-application owner   | ordered candidate inputs, outputs, owners, paths, stops, and pattern hypothesis     | pattern activation or gate satisfaction       |
| independent validator    | exact packet, catalog, source, privacy, relationship, and negative-case validation  | authoring, repair, acceptance, or integration |
| runtime and gate owners  | capability probes, admissions, effects, phase transitions, delivery, and settlement | retroactive validation of malformed research  |

Agent count does not establish independence. Record correlation in source,
framing, model, tool, organization, and ownership. Use independent lanes only
after selecting `fan_out_fan_in`; otherwise preserve the selected pattern's
own work-unit identity.

## Prompt And Dynamic-Composition Boundary

Reusable instructions, generated loops, and dynamic agents use the
[Prompt Engineering Contract](../prompt-engineering-contract/README.md) and
`knowledge:ai:prompt-design-quality-engineering`. Start with the smallest
method set and bind one contract per materially distinct model-backed
consumer. Prompt bodies, messages, transcripts, chain-of-thought, private
deliberation, credentials, personal data, absolute paths, and runtime handles
stay outside tracked artifacts.

Compare registered agent and loop coverage first. A dynamic blueprint is
eligible only for a finite residual gap, inherits and narrows registered
responsibility and authority, expires, and remains report-only until a
separate lifecycle decision.

A prompt binding stays `required` until a separate validator supplies evidence
for `validated_external`; the packet cannot manufacture prompt validation from
a digest-shaped value.

## Validation

```sh
node artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_research.cjs \
  --catalog-only --pretty

node artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_research.cjs \
  --pretty \
  artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-research-packet.example.json

node --test \
  artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/test_check_architecture_domain_research.cjs

node artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_research_fitness.cjs \
  --pretty

node artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_semantic_ir.cjs \
  --pretty \
  artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.example.json

node artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_semantic_ir.cjs \
  --pretty \
  artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json

node artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_semantic_ir.cjs \
  --pretty --print-candidate-binding \
  artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json

# Optional read-only cross-root readback; repeat once per declared evidence ID.
node artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_semantic_ir.cjs \
  --external-evidence external-evidence:phase00-final-inventory=<runtime-local-inventory.json> \
  artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json

node --test \
  artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/test_check_architecture_domain_*.cjs
```

The fitness entrypoint composes catalog, exact registry coverage, research
packet, workflow projection, and evaluation-corpus checks. It remains
report-only and grants no execution or acceptance effect. The fixtures cover
all fourteen domains plus stale or missing evidence, conflict, route drift,
capability absence, correlation gaps, metamorphic equivalence, privacy attack,
unsafe retention, and integrity drift.

## Governance Fitness

- Framework: loop, knowledge, AI execution, agent composition, prompt,
  tool-integration, source-control, artifact, privacy, evaluation,
  observability, and lifecycle governance.
- Package owner: architecture-domain catalog and research-contract publication
  owner.
- Run owner: objective and research-scope owner, followed by distinct domain,
  synthesis, validation, runtime, and gate owners as applicable.
- Control strength: strict local schema and deterministic checker for the
  tracked candidate; report-only adoption and routing effect.
- Promotion: representative multi-domain packets, false-positive and
  false-negative review, runtime input parity, privacy review, rollback,
  independent validation, and a separate owner lifecycle decision.
- Waiver: exact contract revision, owner, reason, expiry, compensating
  validation, and no exception to artifact scope, privacy, or authority
  separation.

## Candidate Evidence (Not Default Context)

These report-only candidates remain explicit-review/history surfaces. Their
presence, registration, or successful deterministic validation does not make
them normative, current, accepted, or integration-ready.

- [Current artifact architecture domain research](references/current-artifact-architecture-domain-research.md) — research reference
- [Architecture domain quality improvement plan](references/architecture-domain-quality-improvement-plan.md) — candidate plan
- [Architecture domain quality review](references/architecture-domain-quality-review.md) — review evidence

## Guaranteed Local References

- [Pre-Route Workflow Resolution](../../core/pre-route-workflow-resolution.md)
- [Engineering Decision Rubric Contract](../engineering-decision-rubric-contract/README.md)
- [Knowledge Context Contract](../knowledge-context-contract/README.md)
- [Prompt Engineering Contract](../prompt-engineering-contract/README.md)
- [Dynamic Agent Composition Contract](../dynamic-agent-composition-contract/README.md)
- [Dynamic Loop Composition Contract](../dynamic-loop-composition-contract/README.md)
- [Workflow Pattern Execution](../../../agent-loop/operation/workflow-pattern-execution/workflow-pattern-execution-governance-structure.md)
- [Operational Observability Contract](../operational-observability-contract/README.md)

## Adoption And Compatibility

Version 1 is additive. Existing knowledge, routing, decision-rubric, dynamic
composition, workflow execution, delivery, and observability contracts remain
unchanged. Consumers adopt the packet by exact ref and digest. The catalog or
packet cannot become a runtime hard gate without versioned migration,
representative evaluation, rollback, independent acceptance, and runtime
parity evidence.
