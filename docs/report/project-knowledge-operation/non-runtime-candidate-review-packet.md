# Non-runtime Knowledge Candidate Review Packet

## Review Identity

- Topic: `project-knowledge-operation`
- Prepared: `2026-08-20`
- Candidate state: `candidate-v3 content-addressed scoped working-tree subject; no commit`
- Last reviewed subject manifest: `artifacts/review/project-knowledge-operation/non-runtime-candidate-v2.sha256`
- Current review subject manifest: `artifacts/review/project-knowledge-operation/non-runtime-candidate-v3.sha256`
- Manifest SHA-256: `bound by immutable non-runtime-candidate-v2.metadata.json outside the review subject`
- Review state: `candidate-v1 revise; candidate-v2 revise; corrected candidate-v3 frozen; independent re-review pending`
- Required lenses: `knowledge, privacy, architecture, publication/checker`
- Phase effect: `none; all roadmap phases remain planned`
- Runtime effect: `none; apps, runtime/provider execution, corpus, workspace memory, and Git refs excluded`

## Candidate Lineage And Current Review Subject

Candidate-v2 remains immutable rejected evidence. The current candidate-v3
review subject uses the same 74-path scope with corrected content, represented
by its own frozen manifest in:

- `artifacts/knowledge/**` knowledge lifecycle and migration procedures;
- `artifacts/loop-architecture/**` knowledge contracts, gates, hooks, and indexes;
- `docs/reference/**` project Projections and Batch A legacy migrations;
- `docs/report/project-knowledge-operation/**` evidence ledgers;
- `docs/plan/agent-operation/project-knowledge-operation-hardening/**` planned
  roadmap and per-phase contracts;
- `governance/documentation/**` related deterministic checkers and tests.

That historical review subject remains frozen by a sorted path-and-content
SHA-256 manifest plus one aggregate digest and base commit. The manifest does
not freeze unrelated working-tree state and is not a Git commit. The successor
correction is outside candidate-v2 and must receive a new immutable manifest
revision before another independent review.

## Evidence Package

| Evidence                                                                                                                       | Review use                                      | Limitation                                  |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- | ------------------------------------------- |
| [Problem ledger](problem.md)                                                                                                   | observed gaps, scope, problem IDs               | dated snapshot; not runtime proof           |
| [Solution ledger](solution.md)                                                                                                 | design and implementation trace                 | author-maintained candidate ledger          |
| [Candidate-v1 review results](independent-review-results-v1.md)                                                                | rejected findings and successor dispositions    | immutable prior-candidate evidence          |
| [Candidate-v2 review results](independent-review-results-v2.md)                                                                | reopened/new findings and revise decision       | immutable prior-candidate evidence          |
| [Legacy inventory](legacy-reference-migration-inventory.md)                                                                    | 64-to-49 warning migration and blockers         | classification is not acceptance            |
| [Retrieval baseline](../../reference/systems/project-knowledge-retrieval-baseline.md)                                          | corpus/source and agent-channel observations    | representative, not production distribution |
| [Repository gates](../../reference/systems/project-knowledge-repository-gates.md)                                              | gate separation and rule strength               | draft Projection                            |
| [Migration procedure](../../../artifacts/knowledge/operations/legacy-reference-projection-migration-and-independent-review.md) | evidence-preserving rewrite and review protocol | draft/revise                                |
| [Roadmap](../../plan/agent-operation/project-knowledge-operation-hardening/project-knowledge-operation-hardening-roadmap.md)   | ordered non-runtime work contracts              | planned; no active phase                    |

## Review Questions And Acceptance Criteria

### Knowledge lens

- Are canonical sources, reusable claims, project Projections, derived corpus,
  task context, and historical plans distinguishable?
- Does each material claim preserve source revision, applicability, freshness,
  conflict, uncertainty, and derivation?
- Did Batch A add only recoverable evidence, leaving B/C debt visible?
- Do retrieval and sufficiency remain evidence decisions rather than truth or
  authority decisions?

Acceptance requires no fabricated owner/source/reviewer, no hidden legacy debt,
and exact traceability for every material candidate claim.

### Privacy lens

- Are prompts, transcripts, private reasoning, secrets, credentials, absolute
  local paths, mutable runtime handles, and replayable approvals excluded?
- Are access/sensitivity, deletion/tombstone, source namespace, and local versus
  shared projection boundaries explicit?
- Can a consumer distinguish portable records from adapter-private metadata?

Acceptance requires no runtime-private material in tracked artifacts and no
loss of access/deletion constraints through Projection or corpus derivation.

### Architecture lens

- Does domain language contain only knowledge need, claim disposition,
  applicability, conflict, freshness, sufficiency, and continue/stop rationale?
- Are provider, query mode, endpoint, workspace, storage/index, model, and
  transport details confined to adapter/composition metadata?
- Do artifact knowledge, project reference, plan, report, generated corpus, and
  runtime memory retain distinct owners and lifecycles?
- Does any checker or review result accidentally grant phase, publication,
  execution, merge, or runtime authority?

Acceptance requires provider-neutral domain/application contracts and no
cross-layer authority collapse.

### Publication and checker lens

- Do strict rules cover only deterministic identity, index, privacy, and
  structural traceability?
- Are semantic truth, applicability, freshness, independence, sufficiency, and
  legacy migration still report-only unless separately promoted?
- Are false-positive, waiver, rollback, and rule-promotion paths explicit?
- Do all check results bind exact subjects and checker/policy revisions?

Acceptance requires zero blocking violations and an explicit disposition for
every retained warning; a score cannot compensate for a blocker.

## Historical Candidate-v2 Author Pre-review Result

| Lens                | Decision                | Evidence and limitation                                                                                  |
| ------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------- |
| knowledge           | `pass-with-limitations` | claim/source and store-role separation checked; external reviewer pending                                |
| privacy             | `pass-with-limitations` | tracked candidate inspected for prohibited data classes; no independent privacy reviewer                 |
| architecture        | `pass-with-limitations` | no runtime edits; provider-specific runtime debt only documented; no independent architecture acceptance |
| publication/checker | `pass-with-limitations` | warnings reduced without suppression; full final validation still must bind frozen candidate             |

The author could not convert these decisions into independent acceptance. The
later candidate-v2 independent review returned `revise`, so this table remains
historical author evidence rather than the current disposition.

Validation on the mutable working-tree candidate passed 28 focused contract
tests, six JSON Schema examples, the 11-case offline dataset, artifact and
reference fitness, cross-store and gate-policy fitness, seven-phase plan
validation, strict links for all four scoped document roots, loop architecture,
`git diff --check`, and wider repository fitness. These receipts must be rerun
or digest-bound after candidate freeze; current success is not independent
acceptance.

## Independent Review Record Slots

Each reviewer must record reviewer identity and eligibility source, lens,
candidate digest, policy/checker revisions, decision
`accepted | accepted-with-limitations | revise | quarantine`, findings and
fingerprints, residual uncertainty, and review time. Missing or unavailable
review is a typed blocker, not an implicit pass.

Candidate-v2 slots are settled as immutable review evidence:

- knowledge review: `revise`; `PKO-KNOW-004` open and `PKO-KNOW-007` new;
- privacy review: `revise`; `PRIV-NRC-002`, `PRIV-NRC-003`, and
  `PRIV-NRC-004` reopened;
- architecture review: `revise`; `ARCH-PKO-001` open and `ARCH-PKO-003` new;
- publication owner decision: `not requested`; candidate-v2 was not accepted.

## Successor Correction State

The mutable successor corrects the candidate-v2 findings without changing the
immutable v1/v2 manifests, metadata, or review-result files. Its portable
checkers reject unknown fields before semantic evaluation, scan every nested
string for private mechanism, secret-shaped, and local-path content, apply a
tombstone to every projected item for its source, and require the runtime-memory
source, Projection, and workspace-memory bindings to name one exact namespace,
subject, and digest.

Author validation currently passes 53 focused contract tests, all six Draft
2020-12 schema/example pairs, and all four strict example checker runs. This is
not a frozen candidate or independent acceptance. All seven roadmap phases
remain `planned`, no phase is selected, and no transition, runtime, provider,
corpus, workspace-memory, Git-ref, publication, or phase-acceptance effect was
issued.

## Stop And Re-review Conditions

Stop on candidate drift, runtime path changes, provider selection, private-data
discovery, invented evidence, unresolved global identity collision, or a
reviewer conflict of interest. Re-review only the changed subject, but invalidate
any conclusion whose evidence or dependency digest changed.

## Outcome Boundary

An accepted review remains evidence for the relevant phase owner. It does not
select a phase, issue a transition, publish a corpus, change runtime, merge a
branch, or accept residual operational risk. Those decisions remain separate.
