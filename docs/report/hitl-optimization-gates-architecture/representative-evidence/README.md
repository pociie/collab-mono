# Representative Evidence Projection

This directory is the only repository-tracked destination reserved for future
representative-calibration results. It may contain minimized aggregate metrics,
rubric findings, coverage, uncertainty, and limitations only after the exact
source run has completed disclosure and re-identification review.

It must not contain participant rows, identities, prompts, transcripts, private
reasoning, credentials, replayable approvals, source contents, provider logs,
protected telemetry, raw event records, or high-cardinality trace payloads.
Those records stay in an authorized managed system or with their authoritative
external owner. Temporary joins and sanitization buffers remain local,
untracked, purpose-bound, and are deleted at settlement.

No evidence is currently collected or published. Bounded single-user consent
is recorded outside this directory. A local-private managed-record policy and
opaque system identity are now specified, but the environment is not
provisioned, custody is not verified and the canonical run remains
pre-collection. The directory is a report-only
filesystem contract; its existence grants no collection, publication, review,
acceptance, runtime, provider, or gate authority.

Before adding a result, require all of the following:

1. an authorization receipt bound to the exact plan, cohort, data-item set,
   owner, basis, managed-record system, validity window, and limitations;
2. cohort closure plus exact measurement, denominator, missingness, oracle,
   provenance, quality, and candidate joins;
3. correction, withdrawal, deletion, temporary-data, and source-tombstone
   reconciliation;
4. disclosure and re-identification decisions by roles independent of the
   candidate owner and evidence publisher; and
5. a sanitized aggregate digest and explicit claim ceiling.

For a single-user self-pilot, the companion operation must also bind the exact
participant, accessible presentation route, open-ended consent teach-back,
actual managed response, within-user analysis and rights settlement. A
one-person aggregate remains attributable and does not become publishable or
representative merely by omitting the name.

The current binding and metric catalog live in
[`phase-50-representative-calibration-plan.json`](../phase-50-representative-calibration-plan.json).
The current single-user lifecycle and exact wake condition live in
[`phase-50-single-user-self-pilot-operation.json`](../phase-50-single-user-self-pilot-operation.json).
The content-free specification/provisioning/verifier boundary and current
non-authoritative `not_ready` disposition live in
[`phase-50-managed-record-custody-readiness.json`](../phase-50-managed-record-custody-readiness.json).
