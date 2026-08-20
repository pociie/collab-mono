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
is recorded outside this directory, but managed custody is not established and
the canonical run remains pre-collection. The directory is a report-only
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

The current binding and metric catalog live in
[`phase-50-representative-calibration-plan.json`](../phase-50-representative-calibration-plan.json).
