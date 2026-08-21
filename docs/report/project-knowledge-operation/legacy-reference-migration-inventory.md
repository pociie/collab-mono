# Legacy Reference Projection Migration Inventory

## Inventory Identity

- Topic: `project-knowledge-operation`
- Observation date: `2026-08-20`
- Baseline checker: `governance/documentation/reference-knowledge-fitness.mjs`
- Baseline: `22 pages, 64 missing modern publication fields`
- Current candidate: `14 pages, 49 missing fields`
- Scope: `non-runtime docs/reference compatibility migration`
- Authority effect: `none`

## Result

The baseline contained 64 field warnings, not 64 invalid documents. Eight
owner/source-ready pages accounted for 15 warnings and were migrated as a first
candidate. Fourteen pages and 49 warnings remain visible because adding
sections without recovering evidence would fabricate assurance.

`resolved-candidate` below means only that the missing structure was added from
recoverable evidence. It does not mean independently accepted or phase-complete.

## Classification Rules

- Batch A — `direct-candidate`: owner and authoritative source rows exist;
  modern fields can be added without changing claim meaning.
- Batch B — `source-review-required`: owner is recoverable, but source,
  applicability, freshness, or container/child ownership needs review.
- Batch C — `owner-source-recovery-required`: owner or authoritative source
  identity is absent or insufficient.
- Quarantine is reserved for a confirmed privacy, contradiction, copied-owner,
  or unsafe-publication finding; none was inferred from a missing heading alone.

## Page Inventory

| Page                                                                | Baseline missing fields | Readiness                                                               | Batch | Current disposition                                                                                           |
| ------------------------------------------------------------------- | ----------------------: | ----------------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------- |
| `operations/agent-review-architecture.md`                           |                       3 | owner and source table present                                          | A     | resolved-candidate; independent review pending                                                                |
| `operations/external-tool-context-adoption-options.md`              |                       1 | owner, Projection, context, and source table present                    | A     | resolved-candidate; independent review pending                                                                |
| `operations/external-tool-context-operation.md`                     |                       1 | owner, Projection, context, and source table present                    | A     | resolved-candidate; unsupported inherited acceptance corrected to `revise`; exact independent review required |
| `operations/github-organization-and-integration-flow.md`            |                       1 | owner, Projection, context, and source table present                    | A     | resolved-candidate; mutable provider evidence requires refresh                                                |
| `operations/issue-execution-pre-route-lane.md`                      |                       2 | owner, verification, and source table present                           | A     | resolved-candidate; independent migration review pending                                                      |
| `operations/loop-operation-modeling-cli.md`                         |                       2 | owner, verification, and source table present                           | A     | resolved-candidate; checkout capability remains separate                                                      |
| `operations/six-mode-prompt-routing-agent-architecture.md`          |                       3 | owner and source table present                                          | A     | resolved-candidate; runtime calibration remains excluded                                                      |
| `operations/workflow-loop-agent-responsibility-architecture.md`     |                       2 | owner, Projection, and source table present                             | A     | resolved-candidate; baseline observations remain report-only                                                  |
| `operations/bounded-parallel-lane-planning.md`                      |                       3 | owner present; claim/source applicability needs review                  | B     | retained warning; source review required                                                                      |
| `operations/domain-team-work-category-operation.md`                 |                       3 | owner present; stewardship and project-purpose binding needs review     | B     | retained warning; source review required                                                                      |
| `operations/event-driven-orchestration-supervision.md`              |                       3 | owner present; mutable operation evidence needs review                  | B     | retained warning; source review required                                                                      |
| `operations/github-ui/README.md`                                    |                       3 | container owner present; authoritative child/source relation incomplete | B     | retained warning; container/source review required                                                            |
| `operations/post-completion-reconciliation.md`                      |                       3 | owner present; lifecycle applicability needs review                     | B     | retained warning; source review required                                                                      |
| `systems/backend-persistence-baseline.md`                           |                       3 | owner present; dated system baseline needs freshness review             | B     | retained warning; source/freshness review required                                                            |
| `operations/github-ui/change-procedure.md`                          |                       4 | owner and review cadence not established locally                        | C     | retained warning; owner/source recovery required                                                              |
| `operations/github-ui/organization-and-repository.md`               |                       4 | owner and review cadence not established locally                        | C     | retained warning; owner/source recovery required                                                              |
| `operations/github-ui/project-fields.md`                            |                       4 | owner and review cadence not established locally                        | C     | retained warning; owner/source recovery required                                                              |
| `operations/github-ui/project-views-and-workflows.md`               |                       4 | owner and review cadence not established locally                        | C     | retained warning; owner/source recovery required                                                              |
| `operations/github-ui/surface-map.md`                               |                       4 | owner and review cadence not established locally                        | C     | retained warning; owner/source recovery required                                                              |
| `operations/runtime-context-admission-and-lifecycle-convergence.md` |                       3 | publication owner is unresolved                                         | C     | retained warning; owner recovery required                                                                     |
| `work-items/issue-63-engineering-operating-model.md`                |                       4 | snapshot owner/source table/review cadence unresolved                   | C     | retained warning; owner/source recovery required                                                              |
| `work-items/open-issue-triage-2026-08-11.md`                        |                       4 | snapshot owner/source table/review cadence unresolved                   | C     | retained warning; owner/source recovery required                                                              |

## Batch A Author Pre-review

The author checked all eight pages for:

- stable knowledge identity, owner, purpose, and source presence;
- no provider/query-mode terminology promoted into domain language;
- no raw prompt, transcript, credential, absolute local path, mutable runtime
  handle, or replayable approval added;
- explicit `authorityEffect: none` or equivalent non-authority language;
- no invented independent reviewer or acceptance;
- preservation of existing unknowns, dated observations, and limitations.

Result: `author-pre-review-pass-with-limitations`. This is not independent
knowledge, privacy, architecture, publication, or phase acceptance.

## Wake Conditions

- Batch B wakes when a named owner validates source authority, applicability,
  and freshness for the exact page revision.
- GitHub UI child pages wake when a durable owner, authoritative source map,
  and review cadence are established at child or inherited-container level.
- Runtime-context and work-item snapshots wake when ownership and intended
  publication lifecycle are recovered; archival may be preferable to migration.
- Any privacy or copied-ownership finding reroutes the page to quarantine review.

## Validation Evidence

The reference checker reduced the report-only migration debt from 64 to 49
warnings while retaining zero-warning suppression. The exact candidate still
requires formatting, link, cross-store, loop, phase-plan, and repository fitness
validation plus independent review before acceptance.

## Non-Authority Boundary

This inventory is a dated report. It does not activate Phase 37, assign owners,
accept migrated pages, suppress warnings, select a provider, or authorize
runtime/source effects.
