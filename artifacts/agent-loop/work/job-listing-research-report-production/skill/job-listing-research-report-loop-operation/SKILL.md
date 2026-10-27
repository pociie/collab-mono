---
name: job-listing-research-report-loop-operation
description: Use when researching current public job listings for a bounded location, platform, schedule or duration scope and producing a comparison report or searchable PDF that needs seed-URL disposition, independent recall auditing, freshness verification, reference conformance and actual-PDF validation. Do not use for applications, employer contact, login bypass, generic PDF styling, job-application essays or app-screen visual parity.
---

# Job Listing Research Report Loop Operation

Operate one evidence-bound listing research and PDF-report cycle without
claiming completeness beyond the declared search boundary.

Owning Loop:
`artifacts/agent-loop/work/job-listing-research-report-production/loop.yaml`

## Core Rules

- Freeze the request date, timezone, coverage dimensions, inclusion rules,
  seed URLs, freshness window and publication profile before discovery. Retain
  separately accepted request and profile digests.
- Treat search results as discovery evidence and a current direct page as
  open-status evidence.
- Keep short-term duration exceptions separate from weekly-hour fit.
- Preserve unknown hours, blocked cells, conflicts and excluded candidates.
- Author from one frozen dataset; rendering cannot change meaning.
- Inspect the actual PDF bytes and every rendered page. Tags alone are not a
  PDF/UA claim.
- Grant no application, contact, publication, acceptance or promotion effect.

## Workflow

1. Validate `job-listing-report-request/v1` and the publication profile.
2. Build all required platform × location × schedule-band × query-family ×
   category-family cells using the
   [discovery coverage protocol](references/discovery-coverage-protocol.md).
3. Register user-supplied URLs as mandatory seed candidates before general
   discovery.
4. Compose an admitted `progressive-knowledge-acquisition/v1` result and source
   review whose objective names this requirement and consumer and whose
   terminal state is `sufficient`/`continue`, then collect public candidates
   within those lanes. Record
   unavailable, blocked and unsupported cells instead of retrying unchanged
   failures.
5. Run a method-independent recall pass. If bounded completeness is not proven,
   use snapshot language.
6. Apply the
   [listing verification protocol](references/listing-verification-protocol.md),
   normalize evidence and freeze the dataset.
7. Freeze reference roles and measurable rules, then author canonical semantic
   HTML from only the frozen dataset.
8. Derive the PDF without semantic edits and apply the
   [PDF publication validation protocol](references/pdf-publication-validation.md).
9. Validate the exact frozen run bundle with
   `scripts/check_job_listing_report.mjs`, supplying the actual HTML/PDF,
   extracted text, PDF-validation tool receipt and accepted input digests. Bind
   a native Agent Review
   `single_independent_reviewer` result to the PDF digest and return `complete`,
   `partial`, `held` or `rejected` with limitations.

## Validation

- Run the request, profile and run-bundle checker against the exact candidate.
- Run `scripts/test_job_listing_report.mjs` for representative and adversarial
  behavior.
- Run the repository Skill shape and Loop package checks.
- Exercise trigger-positive, trigger-negative, ambiguous and coexistence cases
  from `fixtures/skill-trigger-cases.json`.

## Stop

Stop or downgrade the result when a required source is unavailable, a seed URL
has no disposition, current-open evidence is stale or indirect, a schedule
cannot be normalized honestly, an independent recall pass is absent, a
required reference rule fails without waiver, actual PDF inspection is
incomplete, the PDF/tool receipt is inconsistent, a passing review retains an
open finding, privacy would be violated, or the same failure fingerprint
repeats.

## Avoid

- Do not use "all", "total" or equivalent absolute language for a selected
  snapshot.
- Do not infer weekly hours, commute time or open status from marketing labels
  or search snippets.
- Do not broaden the owning Loop with applications, employer communication,
  credentialed access, generic document design or UI screenshot remediation.
- Do not store task-specific listings, personal contact data, prompts,
  transcripts, credentials or runtime handles in this Skill.
