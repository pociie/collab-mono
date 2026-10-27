# Discovery Coverage Protocol

## Purpose

Turn one listing request into an inspectable search boundary before querying
sources. This protocol controls represented coverage; it cannot guarantee a
platform-wide enumeration.

## Coverage Dimensions

Bind required and optional values for:

- platforms and access boundary;
- exact and nearby location tiers;
- non-overlapping numeric weekly-hour bands plus `other_in_scope` and
  `unknown` fallbacks;
- query families, including titles that omit the location name;
- job-category families and duration rules; and
- user-supplied seed URLs.

Materialize every required Cartesian cell. Each cell ends as `searched`,
`unsupported`, `blocked`, or `not_applicable` with observation time, evidence
reference and reason. An empty or silently omitted cell is a failure.

## Discovery And Recall

Primary discovery records query family, ordering, filters and source surface.
The recall pass must differ materially by using another query vocabulary,
category lane, latest ordering, platform browse surface, direct URL path or
independent source family. Reopening only discovered URLs is source validation,
not recall auditing.

Digest the primary and recall method descriptors. A recall pass binds both
digests, one typed difference class and its evidence. A boolean
`independentMethod` assertion without different fingerprints is insufficient.

Record new eligible yield for every recall pass. `bounded_complete` requires a
final independent pass with zero new eligible listings, at least one searched
cell for every required dimension value, and no blocked or unsupported required
cell. Otherwise settle as `selected_snapshot` or
`unknown` and retain the exact limitation.

## Seed Candidates

Register seed URLs before discovery and match them by canonical URL or listing
id. Every seed ends as `included`, `closed`, `outside_location`,
`outside_schedule`, `duplicate`, `source_unavailable`, or
`insufficient_evidence`. General search cannot erase or silently subsume a
seed.

## Stop And Recovery

Repeat a lane only after a changed query, source revision, access state or
failure fingerprint. Stop on unchanged access denial, privacy risk, exhausted
budget or ambiguous scope. Preserve a resume condition instead of claiming
empty results prove absence.
