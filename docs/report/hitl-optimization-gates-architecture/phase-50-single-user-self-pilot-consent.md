# Phase 50 Single-User Self-Pilot Consent And Selection Record

## Record status

- record kind: `sanitized-owner-decision`
- participant: `engineering-user:judangs`
- collection-decision owner: `engineering-user:judangs`
- data steward: `engineering-user:judangs`
- evidence ref: `evidence:explicit-user-self-pilot-consent-2026-08-20`
- decision: `consented_and_selected_pending_custody`
- valid from: `2026-08-20T00:00:00Z`
- valid until: `2026-09-19T00:00:00Z`
- claim ceiling: `descriptive_single_user`
- authority effect: `none`

This record is a bounded, sanitized projection of the engineering user's
explicit request to treat the identified consent items as accepted and to
continue the work. It is not a transcript, replayable approval token,
independent verdict, custody verification, publication decision, or runtime
authority.

## What judangs consents to

The consent applies only to a single-user self-pilot that evaluates:

1. whether HITL explanations and decision requests are understood;
2. whether uncertainty, limitations, counterevidence and reliance boundaries
   reduce overconfidence;
3. whether declared optimization preferences remain stable across bounded,
   counterbalanced engineering tasks; and
4. whether the resulting presentation and correction workflow improves the
   participant's engineering experience.

The selected cohorts are limited to:

- `cohort-definition:consented-human-reviewers-by-task-and-accessibility`; and
- `cohort-definition:consented-pilot-by-task-scope-purpose-impact`.

The provider/runtime cohort is not selected.

## Permitted data-item allowlist

| Data item                                                  | Disposition                  | Consent boundary                                                                    |
| ---------------------------------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------- |
| `cohort-data-item:design-consent-eligibility-and-sampling` | `managed_record`             | eligibility, consent state, task order and sampling limitations only                |
| `cohort-data-item:measurement-oracle-and-adjudication`     | `managed_record`             | rubric answer state, predeclared oracle, correction and adjudication metadata only  |
| `cohort-data-item:sanitized-aggregate-evidence`            | `derived_sanitized_evidence` | minimized within-person metrics, coverage, uncertainty and limitations after review |
| `cohort-data-item:temporary-transform-buffer`              | `ephemeral_local`            | purpose-bound local transformation only; delete at session settlement               |

`cohort-data-item:authority-identity-and-provider-source` is not needed for this
self-pilot and is not selected. `cohort-data-item:prohibited-payload-catalog`
is a deny catalog, never an allowed collection item.

## Prohibited handling

Do not place raw responses, prompts, transcripts, private reasoning,
credentials, secrets, replayable approvals, sensitive identity attributes,
provider logs, protected telemetry, high-cardinality traces, or concrete
private storage locators in tracked repository artifacts. A persona or agent
must not answer, repair, infer or backfill judangs's response.

Only sanitized aggregate evidence may later enter
[`representative-evidence/`](representative-evidence/README.md), and only after
disclosure and re-identification review. Until a managed-record system and a
distinct custody verifier are evidenced, no self-pilot question/response
collection starts.

## Participant controls

Judangs may at any time:

- correct a response or preference projection;
- narrow the purpose, task set or allowed data items;
- pause or withdraw from the self-pilot;
- request deletion of purpose-bound raw or ephemeral material; and
- decline publication while retaining a private descriptive result.

A correction appends a new sanitized state and preserves correction lineage.
Withdrawal stops new collection, invalidates unsupported derived results and
routes temporary data to deletion and rights reconciliation. Expiry has the
same stop effect until consent is renewed.

## Non-effects and remaining gate

This decision selects the report-only representative-calibration successor and
satisfies participant consent for the bounded single-user scope. It does not:

- prove managed-record custody;
- appoint an independent custody verifier or independent reviewer;
- authorize representative or cross-user claims;
- approve publication or source acceptance;
- authorize runtime/provider execution or hard-gate promotion; or
- authorize integration or merge.

The canonical run therefore enters `awaiting_collection_authorization`, not
`collection_in_progress`. Its blocking condition is an opaque managed-record
system reference plus independently verified custody, retention, access,
audit, incident, correction, withdrawal and deletion metadata.

## Git delivery authorization

The same user request explicitly authorizes staging the exact in-scope changed
paths, committing them, pushing the existing feature branch, and adding the
result to the existing Draft PR. It does not authorize PR merge, integration,
branch-policy mutation, runtime activation, provider mutation, or hard-gate
promotion.
