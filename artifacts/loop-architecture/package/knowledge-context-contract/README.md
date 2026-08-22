# Knowledge Context Contract

## Purpose

This provider-neutral package represents discovered task context, reusable
task-purpose Knowledge Projections, consumer-specific Execution Contexts, and
proposed changes to a knowledge store. It supports search, durable or ephemeral
Projection, bounded delivery, cross-session/worktree handoff, and safe
add/update/supersede/archive workflows without binding common architecture to
`docs/reference/**`, GitHub, Orca, a vector database, or an LLM provider.

It does not retrieve or write content, decide work scope, accept a claim,
reserve a worktree, mutate an issue, or authorize an external effect.

## Guaranteed Local References

- [Knowledge Governance](../../core/knowledge-governance.md)
- [Knowledge Discovery Hook](../../hooks/knowledge-discovery.md)
- [Knowledge Change Publication Hook](../../hooks/knowledge-change-publication.md)
- [Knowledge Context Assessment Contract](../knowledge-context-assessment-contract/README.md)
- [Shared Document Publication Governance](../../core/shared-document-publication-governance.md)
- [Knowledge Vocabulary](vocabularies/knowledge-vocabulary.json)
- [Knowledge Projection Vocabulary](vocabularies/knowledge-projection-vocabulary.json)

Project pages, store indexes, issues, plans, runtime observations, and provider
search results are discovered evidence. They are never guaranteed by this
package.

Need coverage and continue/stop reasoning belong to the sibling assessment
contract. Source-catalog and derived-corpus lineage belong to the sibling store
projection contract. Agent-facing delivery and use observations belong to the
consumption receipt contract; none are inferred from this package's assurance
decision.

## Record Kinds

- `knowledge-context/v1`: one query, catalog snapshot, selected item metadata,
  source-backed claims, composition rationale, exclusions, and unknowns.
- `knowledge-context/v2`: a purpose- and risk-bound composition across one or
  more stores, with claim applicability, retrieval candidates,
  transformations, multidimensional budget use, conflicts, evaluations,
  feedback, safety disposition, and packet integrity evidence.
- `knowledge-projection/v1`: a task-semantic view over immutable source
  snapshots, with claim roles, scoped authority application, normalization,
  derivation, transformations, conflicts, exclusions, phase view, evaluation,
  provenance, and integrity.
- `execution-context/v1`: a consumer-specific selection, order, compression,
  omission map, budget, safety disposition, and validation bound to one
  immutable Projection digest.
- `knowledge-context-adoption/v1`: the additive Phase 40 envelope for
  purpose/mode/coordinator/risk/effect/role/stage/surface profiles, a
  `knowledge-projection/v2`, base/full `execution-context/v2` records, an exact
  digest-bound delta, cache/invalidation policy, and deterministic evaluation.
- `knowledge-change-set/v1`: optimistic knowledge operations, exact targets,
  source refs, conflict domains, and publication/validation state.

V1 remains unchanged and valid. `knowledge-context/v2` also remains unchanged
and valid. The two new record kinds are siblings, not a v3
migration: producers opt into them explicitly, consumers dispatch by `kind`,
and no consumer may infer Projection or delivery evidence from a legacy packet.

## Layout

```text
knowledge-context-contract/
  README.md
  schemas/
    knowledge-context.schema.json
    knowledge-context-v2.schema.json
    knowledge-projection.schema.json
    execution-context.schema.json
    knowledge-change-set.schema.json
    knowledge-context-adoption.schema.json
  vocabularies/
    knowledge-vocabulary.json
    knowledge-vocabulary-v2.json
    knowledge-projection-vocabulary.json
  examples/
    task-context.example.json
    task-context-v2.example.json
    knowledge-projection.example.json
    execution-context.example.json
    knowledge-change-set.example.json
    knowledge-context-adoption.phase-40.candidate.json
    knowledge-context-adoption.phase-40.measurements.json
  fixtures/
    knowledge-context-adoption.phase-40-corpus.json
  scripts/
    check_knowledge_contract.py
    test_check_knowledge_contract.py
    generate_knowledge_context_adoption_candidate.cjs
    check_knowledge_context_adoption.cjs
    test_check_knowledge_context_adoption.cjs
    measure_knowledge_context_adoption.cjs
```

## Role Separation

| Role                   | Owns                                                                 | Must not own                      |
| ---------------------- | -------------------------------------------------------------------- | --------------------------------- |
| retriever              | catalog snapshots, candidates, source reads                          | task scope or publication         |
| applicability analyst  | target constraints, prerequisites, exclusions, and failure concerns  | source authority or acceptance    |
| contradiction reviewer | sealed first-pass challenge and material conflict records            | consensus authority or repair     |
| Projection composer    | task semantics, roles, applicability, derivation, phase view, digest | claim truth or owner-source edits |
| context assembler      | consumer ordering, excerpts, compression, omissions, budget          | Projection mutation or authority  |
| author                 | private draft and change-set proposal                                | shared target mutation            |
| validator              | source, freshness, privacy, relationship, budget, and safety review  | content repair or publication     |
| publication owner      | target claim, base-drift reconciliation, adapter write, receipt      | implicit work or effect authority |

Agent count is not evidence independence. Record source-family, framing,
model/tool, and organizational correlation; preserve sealed first-pass
findings and dissent before fan-in. A worker is not ready merely because a
process exists: accepted task input, usable capability, and result delivery
must all be observed.

## Context Invariants

1. The repository target and catalog snapshot are immutable full identities.
2. Selected IDs equal the materialized item IDs and `totalItems`.
3. Every fact or observation claim cites a source present in the same item.
4. `exclude_stale` composition contains no stale selected item.
5. Content refs use portable locators and `sha256:` digests.
6. Exclusions and unknowns remain visible; context-size pressure never turns
   omitted material into falsehood.
7. `authorityEffect` is always `none`.

V2 additionally requires:

1. Every item binds to one captured store snapshot, and selected retrieval
   candidates exactly match selected item identities and origin stores.
2. Selected claims exist in selected items and retain applicability,
   limitations, uncertainty, and in-item source references.
3. Item, token, byte, per-item, and conflict-reserve use stays within the
   declared budget; measured token/byte use equals the ordered excerpt sums,
   and ordered excerpt claims exactly match selected claim order.
4. Lossy transformations identify inputs, output digest, tool revision,
   assumptions, and limitations; inputs resolve to packet claims or items.
5. Unresolved material conflicts cannot yield an unqualified `accepted`
   assurance decision.
6. Grounding and budget evaluations are always explicit; high/critical risk
   also requires safety, privacy, and freshness dimensions.
7. Retrieved content is untrusted data, tool authority stays
   `application_owned`, ranking has no authority effect, and feedback proposes
   change rather than mutating knowledge.
8. Provenance input digests equal catalog snapshot digest order. Packet
   integrity is `sha256:` over UTF-8 JSON with sorted keys and compact
   separators after removing `integrity.packetDigest`, as named by
   `canonicalization:sorted-json-without-packet-digest/v1`.
9. Failed evaluation or quarantined injection requires `quarantine`; an
   unqualified `accepted` result cannot contain limited evaluations or
   injection disposition.

## Projection Invariants

1. Source and derived claims have distinct origin and identity. Derived claims
   remain informative in origin and cannot become normative source facts.
2. Epistemic kind, task role, source authority class, normativity, lifecycle,
   freshness, applicability, and overrideability stay separate.
3. Every claim, authority binding, derivation input, transformation input and
   output, conflict, section, and non-overridable constraint resolves locally.
4. The derivation graph is acyclic. View sections agree with claim roles and
   the view phase agrees with the task phase.
5. Every Projection claim is either selected in the phase view or explicitly
   excluded. Every applicable normative prohibited constraint is declared in
   `nonOverridableClaimRefs`.
6. Unresolved material conflict or failed evaluation cannot produce an
   unqualified accepted Projection.
7. Provenance input digests exactly match source snapshot order. Integrity is
   `sha256:` over sorted compact UTF-8 JSON after removing
   `integrity.projectionDigest`.
8. `authorityEffect` remains `none`; the checker never decides semantic truth.

## Execution-context Invariants

1. The context binds one Projection ID, digest, claim inventory, assurance
   decision, revision, risk class, conflict inventory, and unknown inventory.
   The checker requires the actual Projection record and cross-validates all
   bindings; a self-asserted digest is insufficient. Selected claims and
   explicit omissions partition the claim inventory, while treatment records
   cover every conflict and unknown.
2. Ordered excerpts reproduce selected claim order exactly. Declared use equals
   measured claim, excerpt, token, and byte totals and remains within budget.
3. Compression inputs resolve to selected claims and exactly match the claim
   refs of the bound output excerpt. Lossy compression retains limitations.
4. Projection binding, budget, and safety validation are always present;
   high/critical risk also requires privacy validation.
5. Material omission, limited validation, failed validation, quarantined
   injection, rejected compression, limited/quarantined Projection, or omitted
   conflict/unknown cannot be hidden by a stronger acceptance decision.
6. Provenance binds only the Projection digest. Integrity removes
   `integrity.contextDigest` before canonical hashing.
7. Retrieved content stays untrusted, tool authority stays
   `application_owned`, and `authorityEffect` stays `none`.

## Phase 40 Adoption Invariants

The additive adoption record does not replace or reinterpret any existing v1
or v2 record. It binds all profile axes to exact domain/rule/contract closure,
keeps all Phase 20 material findings as typed unavailable dispositions, and
preserves the accepted `2/32/8` split through projection, compression, full
delivery, and delta reconstruction.

Its seven instruction layers are ordered from framework authority to runtime
narrowing. Tool/output/evaluation content remains untrusted data; later layers
may narrow but never widen authority. Selection, delivery, materialization,
application, and reassessment have distinct revision-bound receipt identities;
the two runtime stages stay typed unavailable in this report-only candidate.
Static profile cache keys never include or cache current authority, capability,
worktree/HEAD/tree, admission, or lifecycle truth.

The causal-evidence projection contains portable fact and hypothesis refs,
authored narrative refs, exact or unavailable join dispositions, and explicit
boundaries preventing a `causationId` or review recommendation from becoming
authority or sufficient causal proof. Deprecated roots are relocation inputs
only, reasoning evidence remains `policy_refs_only_activation_off`, and prompt
bodies, transcripts, private reasoning, secrets, credentials, runtime handles,
and reasoning-evidence payloads are prohibited.

## Change-Set Invariants

1. `add` has no expected target digest; update/supersede/archive does.
2. `supersede` names a different replacement knowledge ID.
3. Every operation has sources, exact conflict domains, an author assignment,
   and an opaque worktree evidence ref.
4. Published changes name a target claim, independent validator, publication
   owner, and receipt; authoring and validation identities differ.
5. Catalog and target drift require recomposition, not overwrite.
6. Publication state has no authority effect outside the knowledge store.

## Check

```sh
python3 artifacts/loop-architecture/package/knowledge-context-contract/scripts/check_knowledge_contract.py \
  --projection <knowledge-projection.json> \
  --context <knowledge-context-or-projection-or-execution-context.json> \
  --change-set <knowledge-change-set.json> \
  --format markdown
```

The Phase 40 additive candidate is checked separately with Node 22.23.1:

```sh
node artifacts/loop-architecture/package/knowledge-context-contract/scripts/check_knowledge_context_adoption.cjs
node --test artifacts/loop-architecture/package/knowledge-context-contract/scripts/test_check_knowledge_context_adoption.cjs
node artifacts/loop-architecture/package/knowledge-context-contract/scripts/generate_knowledge_context_adoption_candidate.cjs --check
node artifacts/loop-architecture/package/knowledge-context-contract/scripts/measure_knowledge_context_adoption.cjs --check
```

The checker is deterministic and report-only. It reads supplied JSON only and
validates the package's supported JSON Schema subset before checking semantic
cross-field invariants. It performs no store lookup, filesystem mutation, Git
operation, provider request, index update, semantic-truth judgment, or
authority transition. Use `--strict` to fail on warnings.

`execution-context/v1` validation requires `--projection` with the exact bound
Projection record. Checking the execution record alone intentionally reports a
missing immutable binding rather than trusting its embedded identity/digest.

## Governance And Guardrails

- Keep store adapters in composition; do not add provider details to the
  contract.
- Keep detailed project prose in its owning knowledge store, not this package.
- Carry only bounded claims and metadata needed for the task.
- Never store raw prompts, private reasoning, credentials, unredacted output,
  personal data, terminal handles, absolute paths, or replayable approvals.
- Begin automated ranking and freshness checks report-only; promote separately.
