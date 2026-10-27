# Phase 10: Current-Listing Research And Report

## Entry Gate

- Request revision: the 2026-10-17 request for a Geobukseom-area part-time job
  comparison and PDF.
- Bound repository revision: `e275132e141090c987e49428dc4086b2f943f068`.
- Canonical execution-routing inputs are unchanged from that committed
  revision.
- The requester explicitly prohibited Orca CLI after initial capability
  inspection; no Orca Run, Task, Dispatch, or worker was created. Delegation
  uses the session's native collaboration-agent surface instead.
- Output disposition is fixed before writing:
  - this plan: sanitized, versioned source under `docs/plan/**`;
  - research notes: temporary runtime-private files under
    `.collab/runtime/geobukseom-part-time-jobs/2026-10-17/tmp/**`;
  - HTML/PDF: user deliverables under
    `.collab/runtime/geobukseom-part-time-jobs/2026-10-17/deliverables/**`.

## Owned Objective

Find publicly observable, currently recruiting part-time jobs near
Geobukseom, Siheung, and produce an evidence-linked Korean PDF that prioritizes
medium/long-term work around 30 hours per week while also surfacing open
short-term work regardless of weekly hours. Geobukseom-internal roles in the
6–15-hour weekly band remain in scope as a separately labeled comparison set.

## Bounded Discovery Surface

- Geographic terms: 거북섬, 거북섬동, 시화 MTV, 정왕동, 배곧 and nearby
  Siheung locations only when the listing address supports practical proximity.
- Platform terms: 알바몬, 알바천국 and comparable public job-board results,
  당근알바/당근 구인구직, 이웃알바.
- Freshness boundary: the page or platform must present the listing as open at
  the observation time on 2026-10-17. Search-result snippets alone are
  discovery evidence, not sufficient open-status proof when the target page is
  available.
- Data fields: title, business, platform, address/location, duration, days,
  hours, normalized weekly hours, pay, employment type, open-status cue,
  observation time, source URL, and uncertainty note.
- Privacy boundary: do not retain phone numbers, names of private individuals,
  account identifiers, credentials, or page/session handles.

## Contribution And Dependency Plan

| Contribution                            | Owner capability                                                    | Dependency              | Output                                                |
| --------------------------------------- | ------------------------------------------------------------------- | ----------------------- | ----------------------------------------------------- |
| Conventional job-board research         | current Korean web research and source citation                     | none                    | `tmp/lane-job-boards.md`                              |
| Local/community platform research       | current Korean web research across Danggeun/Iutalba and local terms | none                    | `tmp/lane-local-platforms.md`                         |
| Supplemental nearby/short-term research | geographic and schedule normalization                               | none                    | `tmp/lane-nearby-short-term.md`                       |
| Independent validation                  | direct-page re-check and conflict handling                          | all research lanes      | `tmp/validation.md`                                   |
| Report assembly                         | structured-data synthesis and document design                       | accepted validation set | `deliverables/report.html`, `deliverables/report.pdf` |

Research contributions are independent and start in one wave. Validation is a
separate dependent contribution and must not accept a listing solely because a
research worker reported it. The coordinator owns deduplication, final
acceptance, report generation, and delivery.

## Success Evidence

1. Every recommended listing has a working source URL and a 2026-10-17
   open-status observation.
2. Every medium/long-term listing either has explicit weekly hours or a shown
   arithmetic derivation; unknown hours remain unknown.
3. Short-term listings are labeled as exceptions to the 30-hour preference.
4. Exact Geobukseom results are visually separated from nearby results.
5. Geobukseom-internal 6–15-hour roles have their own section and are not
   presented as satisfying the approximately 30-hour preference.
6. Conflicts and inaccessible pages are excluded or clearly marked uncertain.
7. The final PDF opens, contains extractable Korean text, preserves clickable
   source links where the renderer supports them, and has no clipped tables or
   overflowing text in visual inspection.

## Validation

- Re-open accepted listing URLs immediately before report finalization where
  public access permits.
- Compare every report row against the independent validation record.
- Use `pdfinfo` and `pdftotext` (or available equivalents) for PDF structure
  and text checks.
- Render PDF pages to images and visually inspect the first page plus every
  distinct table layout.
- Check repository status and diff only for the new plan path; do not alter or
  revert pre-existing worktree changes.

## Retry, Replan, And External Blocker Policy

- One correction attempt is allowed for a listing whose material facts changed
  or whose source conflict was resolved with stronger evidence.
- A repeated access-control, deletion, or unchanged-source failure is terminal
  for that listing; exclude it rather than substituting an unsupported claim.
- If no listing can be directly verified open, deliver a truthful zero-result
  report with the search coverage and access limitations instead of stale
  recommendations.
- Material scope changes, a date change, or a request to apply/contact requires
  a new route and plan revision.

## Completion And Settlement

The phase completes only after the deliverables pass validation, all delegated
reports have been processed, and every collaboration agent has returned or
been explicitly stopped. The coordinator then reports the PDF path,
included-listing count, validation performed, unresolved facts, and residual
risk. This execution must not claim Orca orchestration receipts or settlement.

## Completion Record

- Completed on 2026-10-17 with 13 current/open unique listings in the final
  comparison: 11 accepted after independent re-check and 2 marked as requiring
  weekly-schedule confirmation.
- Verified the PDF as a five-page PDF 1.4 document, checked its link/tag
  markers, and visually inspected every page at A4 dimensions without observed
  clipping or overflow.
- Confirmed 19 external links in the HTML source and no phone-number-like
  personal contact string.
- Residual uncertainty is limited to employer-side schedule agreement, unpaid
  break treatment, matching/commission conditions, and listings changing after
  the stated observation time.
