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
[Workflow Pattern Execution](../../../work/workflow-pattern-execution/workflow-pattern-execution-governance-structure.md)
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

The accepted Phase 05 Git objects, receipts, and package-era source locators
are preserved only in
[`examples/phase-05-semantic-ir-binding.example.json`](examples/phase-05-semantic-ir-binding.example.json).
They are historical checker input and cannot act as current semantic owners or
restore the removed package root.

## Package Layout

```text
architecture-domain-research-contract/
  README.md
  schemas/
    artifact-governance-final-evaluation.schema.json
    architecture-domain-policy.schema.json
    architecture-domain-coverage-index.schema.json
    architecture-domain-evaluation-corpus.schema.json
    architecture-domain-research-packet.schema.json
    architecture-domain-semantic-ir.schema.json
    architecture-domain-workflow-projection.schema.json
  vocabularies/
    artifact-governance-final-evaluation-factor-policy.json
    architecture-domain-policy.json
    architecture-domain-coverage-index.json
  examples/
    artifact-governance-final-evaluation.phase-70.example.json
    artifact-architecture-research-packet.example.json
    artifact-architecture-domain-semantic-ir.example.json
    artifact-architecture-domain-semantic-ir.candidate.json
    architecture-domain-evaluation-corpus.example.json
    artifact-domain-workflow-projection.example.json
  records/
    architecture-domain-quality-review/
      README.md
      current-artifact-architecture-domain-research.md
      architecture-domain-quality-improvement-plan.md
      architecture-domain-quality-review.md
  scripts/
    check_artifact_governance_final_evaluation.cjs
    test_check_artifact_governance_final_evaluation.cjs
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
  fixtures/
    artifact-governance-final-evaluation-fixtures.json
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
8. the additive Phase 70 final evaluation projects the exact 14-domain,
   112-rule, and 13-edge populations into a bounded offline report and keeps
   evaluation facts separate from recommendation eligibility; and
9. the existing workflow-pattern execution record owns actual activation,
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
Revision-2 checker/schema byte measurements are derived from the accepted
commit named by the Phase 05 historical binding example when validating the
exact accepted candidate. Newly generated or non-accepted candidates measure current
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
[Prompt Engineering Contract](../../../execution-preparation/prompt-assistance/README.md) and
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

## Phase 70 Final Evaluation Contract

`artifact-governance-final-evaluation/v1` is the bounded, provider-neutral,
offline final-evaluation projection for Phase 70 revision 3. The Architecture
Domain Research Contract remains its semantic owner because the evaluation is
an exact projection of this package's catalog and semantic IR. Engineering
Optimization, Six-Mode Offline Evaluation, and Operational Observability remain
read-only composed evidence owners; the Phase 70 record does not duplicate or
supersede them.

The owner-authorized revision-6 correction keeps that revision-3 evaluation
boundary and its population, fixture, coverage, authority, and runtime-hold
claims unchanged. The revision-4 and revision-5 mechanisms still apply:
whole-schema-graph preflight rejects every unsupported assertion before
instance validation, unexpected private property names never enter findings or
command output, one immutable exact-key deferment/policy index replaces per-row
linear searches, default and explicit change scopes use one shared
actual-plus-expected identity/dependency union, full and scoped findings are
independently derived, and every supported schema declaration is validated
before instance validation. Revision 6 additionally binds `exampleBytes`, the
canonical integrity digest, public generated output, and tracked example bytes
to one canonical-formatted fixed point.

The checked example binds the accepted Phase 70 plan, base commit and tree, the
current semantic IR and catalog raw digests, the evaluation corpus, coverage
index, engineering baseline and checker-execution model, six-mode offline
candidate, runtime-parity candidate, routing catalog, factor catalog, fixture
corpus, schema, and checker. Runtime, provider, and live-consumer evidence is
deliberately represented as `input_unavailable`; repository or checker state
cannot replace it.

The tracked example binds the current corrected checker raw digest. A stale
checker source binding or stale cache-key digest rejects; candidate Git commit,
tree, parent, raw file digests, full-index patch digest, and stable patch ID
remain separately frozen delivery evidence and are not inferred by the
example.

### Final-Evaluation Invariants

- `authorityEffect` is `none`, `reportOnly` and
  `runtimeHoldPreserved` are true, and `externalDelivery` is false. Promotion,
  retirement, acceptance, runtime readiness, settlement, and delivery effects
  are fixed to none or false.
- The three populations equal exactly 14 catalog domains, 112 material-rule
  candidates, and 13 context-map edge candidates. Each identity occurs once
  and carries a digest of its exact semantic-IR source row and disposition.
- Every row remains `artifacts_only`, preserves primary and secondary domains,
  contract, translation, consumer, and source evidence where applicable, and
  resolves to either an externally accepted semantic owner or a complete typed
  deferment. A directory, artifact role, generated view, provider, tool, or
  runtime layer cannot substitute for a semantic owner.
- Tier 0 has one positive and one negative fixture for authorization, least
  privilege, privacy and secret retention, semantic identity and closure,
  evidence integrity, destructive retirement or deletion, rollback and
  recreation, and recoverability. Any failed Tier-0 oracle rejects the whole
  candidate.
- Evaluation facts and recommendation classifications are distinct objects.
  `promotion_candidate` and `retirement_candidate` are eligibility checks only;
  their complete prerequisites still grant no effect. Missing runtime, provider,
  readback, consumer, validation, or settlement evidence keeps affected items
  `blocked_unavailable` or `retain_report_only`.
- Progressive-disclosure routes close separately for file, rule, domain, edge,
  contract, owner, limitation, and runtime consumer. Each ends at one canonical
  owner, complete deferment, or typed unavailable limitation without loading
  runtime-private data by default.
- Unavailable cold or warm evidence contains missing join identities and no
  numeric baseline, candidate, delta, speedup, efficiency, or promotion claim.
  Exact comparison is permitted only when objective, input, candidate, command,
  runtime/tool revision, platform, repetition count, and unit match.
- The privacy walk rejects prompt bodies, transcripts, private reasoning,
  secrets and credentials, provider responses, personal data, absolute local
  paths, mutable runtime handles, and private key names or values. Findings use
  RFC 6901 pointers. An unexpected property is reported at its containing
  structural pointer, so its untrusted name—including a private key name—is
  never copied into a reason, pointer, standard output, or standard error.
  High-cardinality execution identities remain outside metric labels.

### Covering Algorithm And Budgets

The factor catalog contains ten lexicographically ordered binary factors and
four explicitly enumerated risk triples. It fixes seed
`phase70-r3-covering-array-v1` and algorithm
`binary-linear-covering-array/v1`. Each factor has a unique nonzero five-bit
column mask. The checker visits the 32 five-bit basis assignments in numeric
order and selects a factor level from mask parity. This algebraic construction
covers all 180 pairwise level interactions and all eight interactions for each
declared independent risk triple without materializing the 2^10 Cartesian
factor space. Factor IDs, level IDs, case IDs, masks, risk subsets, and proofs
are equality-checked with deterministic tie-breaking.

Tier-0 fixtures (16), targeted regressions (15), and covering rows (32) total
63 cases. The checked schema has 22 top-level properties, 218 reachable
declared properties, and depth 12; the example is about 361 KiB. These remain
below the contract ceilings of 512 cases, 12 factors, 16 levels per factor, 32
top-level properties, 256 reachable properties, depth 16, and 2 MiB. The
checker recomputes every budget instead of trusting the example.

### Mechanism, Complexity, And Equivalence

The evaluation path uses Node built-ins and one bounded validator for the JSON
Schema subset declared by this package. Before validating an instance,
the validator traverses the complete local schema graph, resolves RFC 6901
fragment references, and rejects unknown assertions, unsupported applicators,
non-object schemas, unsupported assertion siblings, and unresolved refs. It
also checks declaration types, ranges, and shapes for numeric, string, and
array bounds, `pattern`, `enum`, `required`, `properties`, `$defs`, `oneOf`,
`items`, `uniqueItems`, `additionalProperties`, `$ref`, and annotations. A
malformed supported declaration produces sorted schema findings and never
reaches an unsafe instance operation. The tracked schema and all of its local
refs use only the tested supported subset; for example, an added
`multipleOf: 2` assertion rejects instance `3` instead of being ignored. The
checker reads only explicit files. Evaluation performs no directory scan,
subprocess, retry, network access, provider call, or recursive Cartesian
expansion. The public example generator resolves the already-installed
integration formatter through `NODE_PATH` and calls its asynchronous JavaScript
API with explicit canonical JSON settings; it creates no subprocess and
performs no network or install effect. Its canonical formatted serialization is
used for byte measurement, integrity binding, `--print-generated-example`, and
tracked regeneration. Immutable inputs are keyed by raw SHA-256 and parsed once
per digest. One closure-private exact-key map indexes
all 139 deferments and four policies, and every population row performs at
most two exact lookups. The map is exposed only through a frozen getter
interface. Schema, factors, and population/dependency projections remain
bounded indexes, canonical digests are reused, and findings are sorted by RFC
6901 pointer, ID, and reason.

The work bound is `O(D+R+E+C+J)+bounded_coverage`: one pass over domain, rule,
edge, case, and exact keyed-join rows plus the fixed 32-row coverage proof. The
example reports 14 domains, 112 rules, 13 edges, 31 fixture rows, 32 covering
rows, 139 keyed population joins, 13 JSON parses, five indexes, 311 bounded
hash observations, and at most 139 resident population rows. Wall, CPU, RSS,
runtime, and provider measurements remain typed unavailable in the tracked
fixture rather than fabricated.

The focused mechanism counter records 143 exact-index insertions, one exact
index build, 139 population rows, and 278 exact lookups for the tracked IR. An
adversarial regression adds 2,048 unrelated deferments and 2,048 unrelated
policies and proves that only the 4,096 index-build insertions grow; row and
lookup counts remain fixed. Dependency buckets are visited once with set
membership and a cursor queue, so neither deferment resolution nor affected
closure hides an `N*M` scan.

Full and change-scoped checking share the same global Tier-0, privacy,
authority, population-identity, and coverage checks. One shared scope primitive
builds actual and expected identity/dependency indexes once, admits identities
from their union, rejects absent identities and duplicate or cross-kind
ambiguity deterministically, and expands the affected closure through domain,
rule, edge, consumer, translation, and contract dependency buckets. The
default proof derives one representative per connected union component, so its
three stored roots expand to all 139 rows rather than sampling three rows.
Full and scoped findings are independently computed and normalized for valid
rows, arbitrary row corruption, actual-only insertion, expected-only deletion,
and replacement identities. Disposition, ordering, and coverage digests bind
both actual and expected projections; findings are computed rather than
defaulted from the candidate record. The example binds those digests and the
cache-key digest and requires two deterministic no-write passes. Cache identity
includes schema, catalog, semantic IR, factors, fixtures, objective, phase,
source, and checker digests; current authority, provider capability, effect
outcome, worktree ownership, independent validation, and settlement are never
cached.

### Lifecycle And Effect Boundary

The tracked example is a deterministic contract fixture, not a generated run
report. A passing checker can accept it only as offline report-only evidence.
The source writer commits the additive candidate; an author-separated validator
must then repeat the complete no-write ladder against the exact immutable
commit, tree, full-index patch digest, and stable patch ID. Only the separately
owned coordinator step may later materialize local evaluation,
recommendation, validation, and settlement outputs.

No result in this package releases the runtime hold, approves a recommendation,
accepts Phase 70, completes the roadmap, activates a runtime control, retires
or deletes a surface, integrates a branch, pushes, opens a pull request, or
delivers externally. Promotion, retirement, rollback, recreation, acceptance,
integration, and settlement remain separately authorized lifecycle decisions.

### Final-Evaluation Validation

```sh
node --test \
  artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/test_check_artifact_governance_final_evaluation.cjs

node \
  artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/check_artifact_governance_final_evaluation.cjs \
  --input artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/examples/artifact-governance-final-evaluation.phase-70.example.json \
  --pretty

node \
  artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/check_artifact_governance_final_evaluation.cjs \
  --print-generated-example
```

This checker has `repository_dependency`, not `stdlib_only`, dependency
semantics because byte-identical repository formatting uses the root Prettier
dependency. It adds no dependency. Run `npm ci --ignore-scripts` in a clean
checkout, select the repository Node from `.nvmrc`, and invoke `node` through
that environment. Never bind `NODE_PATH`, `node_modules`, or an executable to
another worktree or a personal absolute path.

The adversarial and metamorphic suite exercises direct APIs and CLI behavior,
population omissions, duplicates, insertions, deletions and replacement IDs,
malformed declarations for every supported schema keyword, owner/deferment gaps,
catalog/seed/case/proof fraud, pairwise and three-way gaps, every Tier-0
polarity, unavailable numeric leakage, cold/warm identity mismatch, privacy and
RFC 6901 paths, recommendation authority leaks, cache invalidation,
full/change-scoped nonzero equivalence, deterministic output, and benign
near-matches. Passing proves only the declared offline structure and local
invariants. The public-generation regression invokes that final command twice
and compares both byte streams directly with the tracked example; it does not
overwrite `exampleBytes`, reseal integrity, or write the example during the
test.

## Validation

```sh
node artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/check_architecture_domain_research.cjs \
  --catalog-only --pretty

node artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/check_architecture_domain_research.cjs \
  --pretty \
  artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/examples/artifact-architecture-research-packet.example.json

node --test \
  artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/test_check_architecture_domain_research.cjs

node artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/check_architecture_domain_research_fitness.cjs \
  --pretty

node artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/check_architecture_domain_semantic_ir.cjs \
  --pretty \
  artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/examples/artifact-architecture-domain-semantic-ir.example.json

node artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/check_architecture_domain_semantic_ir.cjs \
  --pretty \
  artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/examples/artifact-architecture-domain-semantic-ir.candidate.json

node artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/check_architecture_domain_semantic_ir.cjs \
  --pretty --print-candidate-binding \
  artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/examples/artifact-architecture-domain-semantic-ir.candidate.json

# Optional read-only cross-root readback; repeat once per declared evidence ID.
node artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/check_architecture_domain_semantic_ir.cjs \
  --external-evidence external-evidence:phase00-final-inventory=<runtime-local-inventory.json> \
  artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/examples/artifact-architecture-domain-semantic-ir.candidate.json

node --test \
  artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/test_check_architecture_domain_*.cjs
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

- [Current artifact architecture domain research](records/architecture-domain-quality-review/current-artifact-architecture-domain-research.md) — historical research record
- [Architecture domain quality improvement plan](records/architecture-domain-quality-review/architecture-domain-quality-improvement-plan.md) — historical candidate plan
- [Architecture domain quality review](records/architecture-domain-quality-review/architecture-domain-quality-review.md) — historical review record

## Guaranteed Local References

- [Pre-Route Workflow Resolution](../../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
- [Engineering Decision Rubric Contract](../../../assessment/engineering-evaluation/decision-rubric/contract.md)
- [Knowledge Context Contract](../../../execution-preparation/context-resolution/knowledge-context/contract.md)
- [Prompt Engineering Contract](../../../execution-preparation/prompt-assistance/README.md)
- [Dynamic Agent Composition Contract](../../../../agents/spec/dynamic-agent-composition/contract.md)
- [Dynamic Loop Composition Contract](../../../spec/dynamic-loop-composition/contract.md)
- [Workflow Pattern Execution](../../../work/workflow-pattern-execution/workflow-pattern-execution-governance-structure.md)
- [Operational Observability Contract](../../../observation/execution-supervision/operational-observability/contract.md)

## Adoption And Compatibility

Version 1 is additive. Existing knowledge, routing, decision-rubric, dynamic
composition, workflow execution, delivery, and observability contracts remain
unchanged. Consumers adopt the packet by exact ref and digest. The catalog or
packet cannot become a runtime hard gate without versioned migration,
representative evaluation, rollback, independent acceptance, and runtime
parity evidence.
