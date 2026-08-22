# Phase 50: Artifact-Package Migration And Compatibility

- Phase ID: `phase-50-artifact-package-migration-and-compatibility`
- Plan status: `planned`
- Plan ref: `../00-roadmap.md`
- Phase revision: `4`
- Predecessor phase: `phase-40-knowledge-context-and-prompt-contract-binding`
- Successor phase: `phase-55-engineering-operation-binding-and-tool-qualification`
- Authority effect: `none`

## Purpose

Migrate Loop packages, agent profiles, knowledge records, and review artifacts
to explicit governance bindings while preserving stable identities and current
runtime compatibility.

## Entry Gate

The accepted domain/context-map, rule, responsibility, order, lifecycle,
documentation, context, and prompt contracts form one compatible candidate
set; all affected semantic-domain, package and consumer owners and active-plan
overlaps are resolved.

### Revision 3 Replan Decision And Entry Amendment

The explicit `approve_replan` resolution for
`hitl:phase-50-r2-integrity-metadata-contract` admits one bounded revision-3
attempt with fingerprint
`sha256:d52b14782f88eb3dc64cbf9fe7e27de2f60bd9ab98dba98e960241f66ec080e1`.
The attempt may make `sha256` and
`sorted-json-without-integrity-digest/v1` immutable integrity-contract
constants for the candidate and measurement receipt, constrain their schemas,
make the independent checker reject every other value before digest
validation, and add fully resealed adversarial coverage for both fields.

The retry budget is one writer and one author-separated validator. Any
revision-3 rejection exhausts this budget and returns Phase 50 to HITL; it does
not permit an equivalent correction attempt. The eight relocation pairs,
stable public IDs, inventory/adoption/family/composition/requirement semantics,
storage budgets, deprecated-root behavior, unavailable measurements, Phase 55,
integration, delivery, and runtime activation remain outside this amendment.
This durable decision records no mutable execution state.

### Revision 4 Replan Decision And Entry Amendment

The explicit `@judangs:bootstrap-domain-steward approve_replan` resolution for
`hitl:phase-50-r3-knowledge-projection-reconciliation` admits one bounded
revision-4 attempt with fingerprint
`sha256:5c1055f849db31a46bc303d7be0036502af83350563701d953d44b2a1989db15`.
The attempt may refresh the Phase 40 knowledge-context source binding,
candidate integrity, full and delta Execution Contexts, bound assessment, and
their dependent Phase 50 candidate, measurement receipt, and plan bindings
after the `P-APM-007` documentation-catalog addition. It may also add one
deterministic regression test proving the stale catalog projection is
invalidated and the refreshed candidate and assessment remain equivalent and
valid.

Revision 3's accepted immutable integrity-metadata contract remains unchanged:
candidate and receipt integrity use only `sha256` with
`sorted-json-without-integrity-digest/v1`, their schemas retain those exact
constants, and the independent checker continues to select its own digest and
canonicalization implementation. The eight relocation pairs, stable IDs,
inventory, adoption, family, composition, requirement, storage, unavailable,
and deprecated-root facts remain semantically unchanged. Phase 55,
integration, delivery, runtime activation, and external effects remain outside
this amendment.

The retry budget is one revision-4 writer and one author-separated validator.
Any revision-4 rejection returns Phase 50 to HITL and permits no equivalent
correction attempt. This durable approval records no mutable execution state.

## Owned Scope

- `loop.yaml` adoption and non-applicability dispositions;
- agent-profile rule, capability, knowledge, prompt, output, validator, and
  lifecycle bindings;
- knowledge applicability/provenance references;
- review subject, result, disposition, and runtime-evidence bindings;
- report-topic narrative refs and legacy reconstruction dispositions;
- complete relocation and retirement of
  `artifacts/loop-architecture/evidence/**` and `artifacts/review/**`;
- versioned compatibility, grandfathering, migration reports, and fixtures.
- mode/pattern/role/execution-surface and reusable-artifact adoption matrix;
- reusable Loop/Agent/Skill/Knowledge/tool-profile selection, exclusion,
  dynamic-gap and promotion dispositions.

## Non-Scope

No package rename, inferred authority, runtime assignment, prompt storage,
automatic retirement, provider mutation, or effective route change.

## Execution Contract

1. Inventory all current Loop packages and agent profiles at exact revisions.
2. Classify whether execution policy, Knowledge Projection, Execution Context,
   prompt contract, and instruction admission are `bound`, `inherited`, or
   `not_applicable` with reason.
3. Migrate a representative low-risk semantic-domain slice before broad
   conversion. Keep its owner contract, schema/vocabulary, checker/fixture,
   hook/runtime consumer, adapter and generated projection compatible as one
   bounded candidate even when their files live under different artifact-role
   directories.
4. Preserve existing IDs and add versioned optional fields during report-only
   adoption.
5. Validate owner, consumer, output, validator, compatibility, and lifecycle
   relationships.
6. Move human-reviewable architecture assessments, review conclusions, and
   history into corresponding `docs/report/<topic>/**` bounded evidence while
   preserving original source refs/digests and supersession.
7. Move current operational review selectors, assignments, lifecycle and result
   refs to `.collab/memory/**`; keep sanitized immutable per-run packets under
   `.collab/artifacts/**` and do not copy runtime-private content into reports.
8. Preserve subject/result separation, source namespace, candidate digest,
   expected-versus-materialized result refs, predecessor disposition, and
   known reconstructability gaps for every legacy review candidate.
9. Update all source links, plan/report refs, catalog overrides, generated
   views, registry consumers and checkers to canonical destinations, then
   prove zero consumers of both old roots.
10. Delete `artifacts/loop-architecture/evidence/**` and `artifacts/review/**`
    only after relocation validation and owner acceptance. Do not retain empty
    tombstone directories.
11. Mark pre-contract and non-reconstructable records `partial` or
    `unavailable`; never manufacture missing provenance or claim current-checkout
    reproducibility for a frozen historical subject.
12. Migrate remaining eligible content in bounded semantic-domain and consumer-
    impact slices. Do not schedule `core`, `package`, `hooks`, `registry`, or
    `scripts` as independent semantic migrations.
13. Record non-migrated and blocked packages without inferring deprecation.
14. Bind every representative package/profile to compatible modes, coordinator
    modes, pattern lifecycle, execution surfaces, output/validator owners,
    delivery/settlement policy and required observability or a typed
    non-applicability disposition.
15. Prove that registered same-purpose Loop, Agent, Skill, Knowledge and tool
    profiles are evaluated before dynamic composition; retain exact selected,
    excluded and remaining-gap refs.
16. Keep task-local dynamic loop/agent blueprints in runtime boundaries and add
    promotion candidates only after repeated evidence, independent validation,
    rollback and owner acceptance.
17. Add representative reusable compositions for all six modes without
    fabricating activation, worker participation or runtime capability.
18. Preserve stable rule, domain, contract and context-map edge identities
    through redirects or versioned compatibility. Update all technical
    projections only from their accepted semantic sources.
19. Before each slice is accepted, compare owner contract, provided/consumed
    interfaces, translation boundary, schema/checker, runtime consumer and
    generated route against the same candidate digest.

## Optimization Contract

Migrate one semantic-domain/consumer-impact slice through a one-way
compatibility path. Do not dual-write old and new canonical records. Use stable
IDs, redirects and content-addressed source/destination digests so unchanged
content can be verified without copied payloads or repeated full-history reads.

For each slice compare file/byte/property/payload size, reader count and lookup
hops, parse/hash/check cost, generated-output count, compatibility branching and
operator maintenance before and after. Record where cost moves to adapters,
legacy readers, generated views or future retirement. A candidate cannot pass
because the new root is smaller while dual readers, hidden translations,
unsettled consumers or rollback cost increase without disposition. Cache or
deduplicate only immutable content; mutable selectors and current runtime facts
retain their canonical lifecycle owners.

## Completion Contract

- Every eligible material model consumer has an explicit adoption disposition.
- Omitted fields are distinguishable from not-applicable decisions.
- Stable public package, profile, output, and contract IDs are preserved or
  have an accepted migration path.
- Knowledge availability is not confused with delivery, application, or
  acceptance.
- Review artifacts cannot accept their own candidate.
- Published review evidence is distinguishable from per-run review state, and
  planned result paths are distinguishable from materialized result refs.
- Legacy records preserve truthful gaps and reference their original namespace;
  they need not satisfy fields that did not exist when they were created.
- Both deprecated roots are absent only when exact relocation and zero-consumer
  checks pass; blocked records keep the phase open rather than allowing partial
  destructive cleanup.
- Compatibility fixtures cover legacy readers and new declarations.
- Compatibility fixtures distinguish reusable compatibility, selection,
  activation, completion, acceptance and convergence across the six modes and
  supported execution surfaces.
- A dynamic composition cannot become a registered reusable artifact from one
  task, a role label, a generated file path or successful output alone.
- Each migrated slice is domain-coherent across owner prose, contracts,
  checkers, adapters, consumers and projections; a directory-complete but
  semantically partial migration cannot pass.
- Cross-domain consumers either retain compatible provided/consumed contracts
  and translations or block the affected slice with an explicit disposition.
- The migration portion of `P-EWO-011` proves domain-coherent slices and rejects
  artifact-directory-only completion.
- The Phase 50 portion of `P-EWO-012` proves one-way/no-dual-write migration,
  content-digest parity and before/after property, payload, reader, checker and
  maintenance cost for each accepted semantic slice.

## Validation

Run domain-slice owner/contract/translation parity and package-specific
schemas/checkers/tests first, then profile, registry, knowledge, prompt,
documentation route closure, links, loop fitness, repository fitness, and
package-scoped type checks for generated consumers.

## Retry And Replan

Revision 4 has exactly one writer attempt and one author-separated validation
attempt under the approved fingerprint above, with no automatic correction.
Any rejection returns the phase to HITL. The exhausted revision-3 attempt is
preserved as history and grants no revision-4 retry. Outside this bounded
amendment, one correction is permitted per package fingerprint after evidence
changes; repeated incompatibility, owner ambiguity, or public-ID conflict stops
that package slice without blocking truthful progress on independent packages.

## External Blocker Policy

An active owner plan or unavailable runtime consumer keeps the package on the
legacy path with a named limitation and reassessment trigger.

## Transition And Successor

Phase 55 may be selected only after representative and broad migration
evidence, compatibility validation, unresolved-blocker disposition,
independent review, and resource settlement are accepted.

## Rollback

Revert optional bindings for the affected package set while preserving stable
IDs and migration findings. Do not retire legacy readers as rollback cleanup.

## Evidence

Retain adoption matrix, compatibility fixtures, package-scoped reports,
report/review migration and legacy-gap dispositions, blocked-package
dispositions, candidate identity, reviews, transition, and settlement receipts.
