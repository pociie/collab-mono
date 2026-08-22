# Semantic Rule Responsibility Contract

## Purpose

`semantic-rule-responsibility-catalog/v1` is the provider-neutral, report-only
Phase 10 contract for material semantic rules, responsibility ownership,
tracked-file admission, and independently reported conformance. It projects the
exact accepted Phase 05 semantic IR into a common identity/revision/digest,
owner, authority, lifecycle, retention, and provenance envelope with
discriminated record payloads.

A valid catalog grants no ownership acceptance, phase transition, runtime
enforcement, effect permission, integration, publication, or successor
activation. Semantic acceptance remains an independent owner decision.

## Boundary And Frozen Input

The tracked candidate binds source commit
`2fcf9c55723ca5bbc1e00756ed88c7ff749326c9`, tree
`16f828fcca6287793a02942167d6cbfa3c49a30d`, and the exact repository-formatted
Phase 05 candidate. It preserves:

- 14 semantic domains;
- 112 material rules;
- every represented secondary-domain relation, including the explicit zero
  count when Phase 05 declares them unavailable;
- 13 deferred context-map edges; and
- 139 exact per-target deferments.

Canonical content remains under `artifacts/**`. Cross-root evidence is
digest-only, read-only, and supplied through untracked runtime locators. Raw
prompts, transcripts, private reasoning, credentials, absolute local paths,
runtime handles, and provider-private locators are forbidden.

## Package Layout

```text
semantic-rule-responsibility-contract/
  README.md
  schemas/
    semantic-rule-responsibility-catalog.schema.json
    semantic-rule-record.schema.json
    responsibility-binding.schema.json
    tracked-file-admission.schema.json
    conformance-record.schema.json
  vocabularies/
    canonical-root-vocabulary.json
    property-semantics.json
  examples/
    artifact-semantic-rule-responsibility-catalog.candidate.json
  fixtures/
    invalid-*.patch.json
  scripts/
    generate_semantic_rule_responsibility_candidate.cjs
    check_semantic_rule_responsibility.cjs
    test_check_semantic_rule_responsibility.cjs
```

The small record schemas are stable projections of shared `$defs` in the
aggregate schema. The common envelope is stored once per record and owner prose
is never copied into high-cardinality rule rows.

## Record Model

Every record envelope carries stable identity, revision, content digest,
semantic-owner disposition, authority `none`, independent lifecycle axes,
retention/publication boundary, and exact source provenance. Four payload kinds
remain distinct:

1. semantic-rule records bind source semantic identity, primary and secondary
   domains, provided/consumed contracts, cross-domain edges, translation owner,
   consumers, normative level, enforcement state, semantic disposition,
   compatibility, supersession, exception, operational responsibilities, and
   projection/deferment refs;
2. responsibility bindings name one subject, one bound owner or typed
   `owner_pending`, consumers, required state, omission and not-applicable
   meaning, compatibility default, and retirement condition;
3. tracked-file admissions declare purpose, semantic owner, state class,
   lifecycle, authority, privacy/retention, canonical root, registry
   disposition, and deprecated-root relocation/deletion/no-recreation owners;
4. conformance records keep `declared`, `delivered`,
   `structurally_checked`, `runtime_observed`, `effect_enforced`, and
   `outcome_accepted` evidence independent.

Compatibility, selection, activation, completion, acceptance, and convergence
are separate lifecycle axes. A file, directory, package role, schema, checker,
hook, generated view, provider, tool, or runtime layer cannot become the
semantic owner of the rules it projects.

## Requirements Language

The catalog uses the BCP 14 convention. `MUST`/`MUST NOT` are unconditional
inside the stated scope. `SHOULD`/`SHOULD NOT` require recorded rationale and
consequences for a departure. `MAY` is optional and never grants permission for
an otherwise unauthorized effect. Normative force and enforcement state remain
separate.

## Ownership And Omission

Each Phase 05 material rule receives exactly one semantic-owner responsibility
binding. Existing Phase 05 `owner_pending` dispositions remain bound to their
exact accepted per-rule deferments; the generator does not invent a new owner.
Shared work-context, narrative, admission, deprecated-root, engineering
operation, provider readback, normalized receipt, and conformance boundaries
use explicit non-overlapping owner refs.

`property-semantics.json` covers every property declared by the aggregate
schema. Each row states the semantic owner, consumers, required/conditional
state, omission meaning, explicit not-applicable meaning, compatibility
default, and retirement condition. Omitted, unknown, unavailable, and
not-applicable are never conflated.

`docs/report/<topic>/solution.md` is the canonical topic narrative ledger. It
cannot overwrite runtime facts or acquire review, acceptance, execution,
integration, or publication authority. The retired roots `resources/**` and
`.collab.artifact/**` are tombstones with explicit relocation, deletion, and
no-recreation responsibility; they never admit new content.

## Conformance

The candidate can report each material rule only at `declared`. Higher levels
remain unavailable because Phase 05 does not supply exact runtime consumers,
delivery, structural-check, runtime-observation, effect-enforcement, or outcome
acceptance evidence. The checker requires exact source, consumer, evidence, and
owner refs before a higher level can be supported.

## Conflict, Omission, And Optimization Accounting

The catalog records separate rule, domain, owner-source, consumer, checker, and
generated-view matrix axes. Each axis carries conflict and omission counts, an
affected-set digest, owner disposition, and invalidation condition. Accepted
deferments preserve unresolved facts without turning absence into approval.

Byte, object-property, array-item, duplication, lookup-hop, and typed impact
fan-out values are observations, not thresholds. Indexes are memoized on demand
rather than stored as a second ownership truth. The checker compares every
known identity's incremental closure to the same deterministic full graph and
the generator must reproduce the tracked bytes exactly.

## Validation

Run the package checks first:

```sh
node artifacts/loop-architecture/package/semantic-rule-responsibility-contract/scripts/generate_semantic_rule_responsibility_candidate.cjs --check
node artifacts/loop-architecture/package/semantic-rule-responsibility-contract/scripts/check_semantic_rule_responsibility.cjs --check-generation
node artifacts/loop-architecture/package/semantic-rule-responsibility-contract/scripts/test_check_semantic_rule_responsibility.cjs
```

The adversarial corpus rejects duplicate aliases, hidden secondary domains,
unsupported conformance promotion, deprecated-root admission, owner-role
inference, deferment loss, and authority widening. After focused checks, run
Loop structure, strict links, and repository fitness. Independent semantic-owner
review remains required for acceptance of the exact candidate commit and tree.
