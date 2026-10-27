# Job Listing Research Report Production Contract

## Purpose

`job-listing-research-report-run/v1` is the report-only result for one bounded
public job-listing research request. It binds the requested location,
platform, duration, weekly-hour and category surface to discovery evidence,
independent recall auditing, direct-source status verification, a frozen
listing dataset, a reference-conformance profile, and inspection of the actual
PDF candidate.

`authorityEffect: none`

## Owned Semantics

This Loop owns:

- request-derived coverage dimensions and required coverage cells;
- explicit disposition of every user-supplied seed listing;
- listing identity, deduplication, location and schedule normalization;
- distinction between discovery evidence and direct-source open-status proof;
- bounded completeness language and independent recall-audit evidence;
- the frozen listing dataset supplied to report authorship;
- reference roles, measurable design requirements and typed deviations;
- HTML-to-PDF derivation evidence and actual-PDF validation results; and
- one terminal settlement with limitations and resume conditions.

It does not own source truth, platform availability, employer decisions,
applications, employer contact, login or access-control bypass, external
publication, PDF renderer capability, PDF/UA certification, report acceptance,
or reusable-artifact promotion.

## Completeness Contract

The result uses one of three claims:

- `bounded_complete`: every declared required coverage cell completed without
  a blocked or unsupported cell, every seed candidate was disposed, and an
  independent final recall pass found zero new eligible listings;
- `selected_snapshot`: the report contains the verified listings found inside
  the declared search boundary but does not claim a complete market count;
- `unknown`: missing or conflicting evidence prevents even a bounded snapshot
  claim.

Only `bounded_complete` may use an absolute count label. Other results must use
language equivalent to "confirmed listings" or "selected snapshot". Platform
or web search results are discovery evidence; they are not proof that all
available listings were enumerated.

## Coverage And Recall Invariants

- Required platform, location, schedule-band and query-family cells have an
  explicit `searched`, `unsupported`, `blocked`, or `not_applicable` state.
- Weekly-hour bands do not overlap. Known hours map to exactly one numeric band
  or to an explicit `other_in_scope` fallback; unknown hours map to `unknown`.
- Short-term inclusion is a duration exception and never silently satisfies a
  weekly-hour target.
- A listing title need not contain the location. Address and body evidence are
  eligible location sources.
- Every supplied seed URL has an `included` or typed exclusion disposition.
- Recall audit uses a materially different query, category, ordering, direct
  platform browse, or other discovery method from the primary pass.

## Listing Evidence Invariants

Every included listing binds a canonical id and URL, platform, observation
time, open-status cue, immutable source-snapshot digest, direct evidence
reference, conflict state, raw and normalized location, duration kind, raw and
normalized schedule, compensation when published, inclusion reason,
uncertainties, and source lineage. Included listings must be directly observed
as open within the request freshness window. A status enum without that receipt
is insufficient. Missing hours remain unknown; they are never inferred from a
label such as full-time or weekend.

Cross-platform or reposted duplicates retain source lineage but resolve to one
canonical listing. Closed, deleted, inaccessible, conflicted, out-of-scope and
duplicate candidates remain in the disposition evidence rather than silently
disappearing.

## Report And PDF Invariants

The accessible HTML manuscript is canonical semantic source. The PDF is a
derived distribution candidate. A report-production profile is frozen before
rendering and classifies each reference as `principle`, `visual_target`, or
`accessibility_standard`.

Every required reference rule declares its measurement, threshold or expected
state, allowed deviation and evidence. A failed required rule blocks a passing
settlement unless a typed waiver records its owner, reason, user impact and
expiry. The expiry must not precede the request's `asOf` instant. Required
metric results are compared with the actual-PDF audit using the declared
comparison and allowed deviation; a self-declared `pass` cannot override the
measurement.

Validation inspects the actual PDF bytes and rendered pages. It covers text
extraction, every page, clipping, links, metadata, document language, table
structure, minimum body and table font sizes, text contrast, numeric-column
alignment and per-listing observation-time visibility. Tags alone do not prove
PDF/UA conformance, and an unavailable qualified PDF/UA tool remains explicit.

One typed tool receipt binds the exact PDF digest, extracted-text digest,
tool/version and invocation-evidence digest, page count and ordered rendered
page digests. The checker verifies that represented binding. The read-only
independent validator must corroborate the invocation and rendered outputs;
the receipt alone does not prove that the tool ran or that the source is true.

The request, publication profile and frozen dataset use canonical-JSON SHA-256
digests. The dataset digest covers all listing rows, the included and uncertain
identity sets, and the freeze time. The report binds those three digests plus
the canonical HTML and PDF byte digests. Runtime completion also supplies the
accepted request/profile digests and real HTML/PDF files plus extracted PDF
text and the typed PDF-validation tool receipt to the checker. The extracted
text and receipt are byte-bound and checked for the declared count label,
listing titles, limitations, source PDF, page count and rendered-page sequence;
opaque, self-inconsistent or missing references do not satisfy completion.

Discovery control composes the native
`progressive-knowledge-acquisition/v1` result and its source review. The
research objective must name this job-listing requirement and consumer, bind
the accepted request digest, and terminate `sufficient`/`continue` with all
competency questions covered, no unresolved gap and no unfinished research
task. Final review composes the native Agent Review architecture in
`single_independent_reviewer` mode, binds its subject to the exact PDF digest,
the exact reference/audit bundle digest, keeps the reviewer read-only and
distinct from the candidate owner, and treats the result as recommendation-only
evidence. Local role labels do not replace either native contract.

## Privacy And Evidence Boundary

Reusable source contains no live listing, personal contact data, query session,
credential, cookie, runtime handle, prompt body, transcript or private
reasoning. Runtime bundles may retain public business data needed for the
report, but omit private individuals' phone numbers, emails and account ids.
Mutable discovery state stays in runtime-private storage; sanitized immutable
evidence follows the runtime-artifact contract.

The checker scans the whole sanitized bundle for Korean and common
international phone formats, email addresses and common account-id tokens.
This conservative deterministic gate may require redaction of a public contact
string before the bundle can be retained.

## Terminal Results

The Loop returns `complete`, `partial`, `held`, or `rejected`. `complete`
requires a frozen dataset, passed required source checks, settled seed URLs,
recall evidence, a profile-conformant actual PDF audit, and no unresolved
mandatory failure. A changed source, request, profile, candidate digest or
validation criterion invalidates downstream evidence.

Correction is bounded to two attempts. Every retry binds its predecessor
candidate digest, predecessor failure fingerprint and a changed input class.
An unchanged failure fingerprint stops as `held` or `rejected`; it is not
retried as if new evidence existed.
