# Completion And Successor Governance

## Purpose

This governance prevents a completed requested scope from being reopened merely
because a stronger future claim, review, collection study, delivery, or runtime
path exists. It separates current-objective completion from successor selection
and keeps external wake conditions from being reported as unfinished
implementation.

## Completion Levels

Classify the current objective before listing any next work.

| Level                      | Meaning                                                                    | Does not imply                                                  |
| -------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `requested_scope_complete` | all authorized in-scope artifacts and proportional validation are complete | independent review, representative evidence, delivery, adoption |
| `candidate_validated`      | deterministic and repository evidence validates one exact candidate        | human or independent acceptance                                 |
| `external_claim_validated` | the separately selected external evidence class supports its bounded claim | source integration or runtime activation                        |
| `adopted`                  | an authorized owner completed the separately selected effect transition    | broader claims or unrelated successors                          |

Passing a higher-level mechanism is never a prerequisite for reporting a lower
level accurately unless the request or selected execution contract explicitly
made it an acceptance criterion.

## Successor Classification

Every possible successor is exactly one of:

- `selected`: explicitly authorized for the current execution revision;
- `dormant`: available but not selected;
- `excluded`: outside the current request;
- `blocked_selected`: selected, but waiting on an external fact or owner;
- `completed`: selected and terminally settled.

Only `selected` and `blocked_selected` successors may appear as remaining work.
A dormant or excluded successor is a future option, not a blocker and not an
incomplete phase.

Examples:

- independent review is dormant until the requester selects an independent
  review or promotion objective;
- representative collection is dormant until a bounded study is selected;
- runtime/provider observation is excluded when runtime implementation is
  excluded;
- writer settlement and exact freeze are dormant until an external reviewer or
  delivery consumer is selected.

## Remaining-Work Rule

Before reporting remaining work, require all of:

1. the work belongs to the current requested scope;
2. its successor or phase is explicitly selected;
3. its required authority is present or its absence is a typed
   `blocked_selected` wake condition;
4. it is not merely evidence for a stronger unrequested claim; and
5. performing it will not reopen or invalidate an already completed objective
   without a new revision.

If none qualify, report the current objective complete and list dormant options
separately. Do not ask the user to continue merely because dormant options
exist.

## Successor Agent Architecture

After completion, route every continuation through the report-only
[Successor Activation Contract](./contract.md)
and reusable `successor-activation-coordinator` before dispatching a successor
actor.

The coordinator classifies `inspect_status`, `generic_continue`,
`explicit_outcome`, and `explicit_successor_selection`. The first two preserve
`selectedSuccessor: none`; they may audit conformance but may not create
remaining work. An explicit outcome may produce a selection candidate, while a
selected successor also requires a new execution revision, exact selection
evidence, one owner, and stage-specific authority.

Use one bounded pipeline of existing owners rather than an all-powerful
successor agent:

- persona curation shapes user-aligned interaction but never impersonates the
  user or supplies a participant response;
- collection readiness, custody verification, owner authorization, facilitation,
  analysis, and publication remain distinct;
- candidate writer, reviewer-eligibility issuer, independent reviewer, and
  acceptance owner remain distinct;
- worktree delivery owns separately authorized Git stages but not content
  acceptance or merge;
- runtime, provider, and hard-gate effects require separate selected plans and
  effect owners.

Known dependencies use a deterministic pipeline. Persona creation uses a
generator-validator boundary. Independent review may fan out only after exact
freeze and eligibility, and its fan-in is a recommendation rather than
acceptance.

## Persona And Human Evidence Boundary

An engineering-user persona is a revision-bound projection of declared task
preferences, explanation style, accessibility needs, relevant interests,
evidence source, consent scope, expiry, and correction history. It is not a
human identity, permission, expertise credential, reviewer qualification, or
acceptance receipt.

A synthetic persona supports only synthetic or adversarial scenario evidence.
An observed self-pilot requires an actual participant response, current consent,
closed data-item scope, custody treatment, and a facilitator that may present
and record but never answer for the participant. Its claim ceiling remains
`descriptive_single_user`.

## Recurrence Regression Rule

The following are contract violations and require a regression fixture:

- a generic continuation selects a successor;
- a planned phase is reported as unfinished execution solely from metadata;
- a dormant option or external evidence upgrade is reported as remaining work;
- a persona or reusable profile is treated as authority or human evidence;
- a freeze is prepared without a selected consumer and zero-writer settlement;
- one actor overlaps writer, eligibility, independent-review, and acceptance roles;
- Git, collection, runtime, provider, or hard-gate effects are inferred from a
  downstream outcome request.

On a repeated unchanged external blocker, retain one typed wake condition and
stop equivalent Task creation. Reassess only when its evidence digest or the
explicit successor selection changes.

## Plan And Execution Reconciliation

A roadmap in `planned` state is ordering context, not evidence that its phases
ran. If implementation artifacts are produced without digest-bound phase
selection and transitions, classify them as one out-of-band implementation
candidate. Do not retroactively invent sequential acceptance or transition
records and do not use their absence to deny that the requested implementation
scope completed.

If formal phased execution is later desired, start a new selected execution
revision from the existing candidate. Its first transition references the
candidate as input; it does not pretend earlier formal transitions occurred.

## Freeze And Writer Settlement

An exact freeze is a consumer-bound handoff, not a continuously maintained
development status. Generate it only after an independent-review, delivery, or
promotion consumer is explicitly selected and the last mutation is settled.

During ordinary implementation:

- an active writer is expected;
- a content manifest may be captured for diagnostics;
- subsequent source edits invalidate that manifest without creating a failure;
- `active writer count = 0` is not an executable task for the same writer that
  must continue editing.

After a freeze, any requested correction creates a new candidate revision and a
new freeze. Avoid freeze/edit/freeze churn before a consumer exists.

## External Evidence And Claim Ceilings

Missing external evidence limits claims; it does not automatically make the
implementation incomplete.

| Missing evidence              | Retained claim ceiling                                    |
| ----------------------------- | --------------------------------------------------------- |
| human cohort                  | no general human-comprehension or reliance claim          |
| multi-user pilot              | single-user descriptive evidence only                     |
| provider/runtime cohort       | no provider false-allow/block, latency, or recovery claim |
| eligible independent reviewer | no independent-validation or independent-acceptance claim |

Preserve these as dormant wake conditions until their corresponding successor
is selected.

## Status Report Contract

Every completion report separates:

1. current objective and completion level;
2. completed in-scope work and validation;
3. selected remaining work, if any;
4. blocked-selected wake conditions, if any;
5. dormant successor options;
6. excluded scope; and
7. claim ceilings.

Never combine items 3 through 7 under a single “remaining work” heading.

## Relationships

- [Pre-Route Workflow Resolution](../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
- [Phase Acceptance Gate Governance](../../../gates/phase-acceptance/phase-acceptance-gate-governance.md)
- [Engineering Calibration And Independent Review Governance](../../assessment/engineering-calibration/engineering-calibration-and-review-governance.md)
- [Worktree Lifecycle Governance](../shared-worktree-coordination/worktree-lifecycle-governance.md)
- [Successor Activation Contract](./contract.md)
- [Successor Activation Operation](./successor-activation-governance-structure.md)
