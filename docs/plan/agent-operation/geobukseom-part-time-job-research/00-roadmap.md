# Geobukseom Part-Time Job Research Roadmap

## Purpose

Produce a concise Korean PDF that lets the requester compare currently open
part-time jobs near Geobukseom, Siheung, as observed on 2026-10-17. Prefer
medium- or long-term roles offering about 30 hours per week, while including
open short-term roles even when they do not meet that weekly-hour target.

This roadmap is ordering context. Mutable task, worker, retry, and provider
state stays under the run-scoped `.collab/memory/**` boundary. Research notes
and the user deliverable stay under the run-scoped `.collab/runtime/**`
boundary because listing state is time-sensitive and pages may contain
personal contact information.

## Execution Contract

- Completion disposition: completed on 2026-10-17; no active phase remains
- Executed phase: [Current-listing research and report](phases/10-current-listing-research-and-report.md)
- Objective owner: the coordinating agent in the originating session
- Delivery owner: the coordinating agent
- Execution mode: `orchestration`
- Workflow pattern: bounded fan-out/fan-in research followed by independent
  verification and single-owner report generation
- Topology: one coordinator, independent platform research contributors, one
  independent verification contributor, and one report-generation owner
- Authority effect: none beyond the user-authorized local research, plan, and
  report files; no application, account login, contact, or publication

## Scope

The selected phase owns:

1. direct or search-assisted discovery on major Korean part-time job boards,
   including Albamon/Alba Heaven-class boards, Danggeun Jobs, and Iutalba when
   publicly accessible;
2. location normalization into `Geobukseom proper` and `nearby`, with the
   reported address retained and no invented commute time;
3. weekly-hour normalization from explicit days and hours where arithmetic is
   possible;
4. independent re-check of open status and material terms;
5. a dedicated comparison section for Geobukseom-internal roles offering
   6–15 hours per week, even though they fall below the preferred 30 hours;
6. a reference-informed, accessible Korean PDF and its HTML source.

The phase does not own job applications, employer contact, account creation,
login-gated collection, scraping that bypasses access controls, collection of
phone numbers or personal contact details, or publication outside this local
workspace.

## Outcome And Evidence Order

| Order | Contribution            | Required evidence                                                                                                    |
| ----- | ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 1     | Platform research lanes | direct listing URL when available, observed open-status cue, location, schedule, duration, pay, and observation time |
| 2     | Independent validation  | per-listing accept/reject/uncertain verdict with reason and duplicate reconciliation                                 |
| 3     | Report generation       | HTML and PDF whose tables match the accepted validation set                                                          |
| 4     | Final quality check     | PDF opens, text is extractable, links are present, page layout is legible, and limitations are explicit              |

## Completion Contract

The roadmap is complete when every included listing has a source URL and an
observation made on 2026-10-17, the report distinguishes verified-open from
uncertain or excluded candidates, medium/long-term roles are ranked by fit to
the approximately 30-hour target, short-term exceptions are clearly labeled,
the PDF passes technical and visual checks, and every delegated collaboration
agent has returned or been explicitly stopped. Orca CLI is excluded by the
requester's constraint.

Completion does not guarantee that a listing remains open after its recorded
observation time, that a platform page is complete, or that an employer will
accept an application. Those limitations must appear in the report.

## Completion Record

- Delivered a five-page Korean PDF and its HTML source under
  `.collab/runtime/geobukseom-part-time-jobs/2026-10-17/deliverables/`.
- Included 11 independently accepted listings plus 2 currently open listings
  whose weekly schedules require employer confirmation.
- Included a dedicated Geobukseom 6–15-hour comparison with five options and a
  short-term section with two current opportunities.
- Rejected closed, expired, duplicate, or otherwise unsupported candidates;
  no personal contact data was retained in the report.
- All native collaboration agents returned, and no Orca CLI command was used
  after the requester's prohibition.

## Reassessment, Retry, And Stop

- Reassess the affected listing when its URL, open status, schedule, location,
  pay, or duration conflicts across sources.
- Permit one evidence-grounded correction for a changed finding. Do not repeat
  an unchanged blocked search or access failure.
- Exclude login-only or unverifiable candidates from the recommended list;
  they may appear only in a limitations note without personal information.
- Stop rather than broaden beyond nearby Siheung areas, bypass access controls,
  infer missing weekly hours, or contact an employer.
- Rollback removes only the run-scoped generated report and temporary research
  files; it does not touch unrelated repository changes.
