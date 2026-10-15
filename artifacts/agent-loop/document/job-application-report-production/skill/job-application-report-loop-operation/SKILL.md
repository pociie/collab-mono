---
name: job-application-report-loop-operation
description: Produce exactly five evidence-grounded job-application answer sets and one searchable PDF decision-support report. Use when a request combines posting and company analysis, applicant and project evidence, differentiated application questions, rubric-based revision, interview guidance, and PDF publication validation; do not use for HTML reports, a different set count, application submission, invented personal claims, or generic resume formatting alone.
---

# Job Application Report Loop Operation

Use this Skill to operate the report-only Loop defined by this package. Keep
company, role, applicant, project, and generated-report facts under the runtime
artifact boundary.

## Procedure

1. Resolve repository routing, instruction admission, objective ownership, and
   any local or external effects before collecting or writing material output.
2. Read the exact questions and posting. Bind
   `profiles/five-set-pdf-report.profile.json` before drafting and create one
   request record with exactly five candidates and `report_format: pdf`, together
   with character rules, required contents, source visibility, privacy, design,
   publication checks, quality profile, and stop budget. This profile is the
   mandatory output contract for every completed run of this artifact. A
   missing profile, different set count, or HTML/Markdown/document report stops
   at request validation; do not silently continue with another format. Run
   `scripts/check_job_application_report_request.mjs` before research or
   drafting. A profile-only pass does not establish request readiness because it
   does not by itself prove protected rubric, question, source, or applicant-
   confirmation coverage.
3. Check completeness before drafting. Distinguish facts supplied by the
   applicant, observations supported by project evidence, sourced company and
   role facts, inferences that need confirmation, and unknowns that could change
   the answer. Classify every unknown as blocking, claim-narrowing, or omitted.
   Ask only for missing information that is material to a question or interview
   defense, and do not draft or qualify an answer whose blocking personal fact
   remains unresolved.
4. Use progressive research for current company, role, and domain evidence.
   Prefer official sources for duties, qualifications, products, strategy, and
   terminology, and read
   [contextual synthesis and domain research guide](references/contextual-synthesis-and-domain-research-guide.md).
   Build a four-layer brief covering company identity, role responsibility,
   domain stakes, and applicant relevance. Record source authority, observation
   time, applicability, visibility, limits, and the concrete writing implication.
   Stop when each relevant question has a supported implication and additional
   sources no longer change its claim, evidence choice, or contribution boundary;
   do not collect background that cannot change the answers or report. Keep
   admitted research separate from public source presentation. The default
   report exposes only official posting sources; broader sources appear only
   when the request explicitly selects an allowlist.
5. Use context resolution to project the smallest sufficient applicant and
   project evidence. Analyze a project first as a service and responsibility
   system: intended user result, operating context, responsibility boundaries,
   decisions, alternatives, feedback, validation, limitations, and learning.
   Translate private architecture or module names into broadly understood
   service, data, operation, collaboration, and engineering language unless the
   exact term is necessary and explained.
6. Differentiate the questions before drafting. Read
   [question family and expression guide](references/question-family-and-expression-guide.md),
   classify each prompt by the reader decision it supports, then make a
   candidate-question realization matrix. Every cell binds its own controlling
   claim, reader takeaway, opening mode, move sequence, evidence emphasis,
   judgment emphasis, closing mode, and treatment of unknown facts. Before
   prose, also bind one applicant-owned position, one primary experience or at
   most two essential evidence anchors, the meaning drawn from that evidence,
   the company or domain consequence, and deliberately excluded material. The global
   question map defines the genre; it is not a reusable answer plan for all five
   candidates. Company analysis must alter the selected responsibility or
   contribution claim; it must not be pasted in as generic praise.
7. Freeze the quality definition and runtime profile. Operate it at four
   checkpoints: evidence readiness before research-dependent drafting, thesis
   and evidence selection before prose, contextual coherence after the first
   draft, and independent final review after the bounded revision. Apply
   mandatory gates first, then the declared comparative dimensions. Record
   criterion-level evidence, counterevidence, unavailable facts, and comments
   so two drafts can be distinguished without relying on total score.
   Treat minimum and maximum characters as exact boundaries, never a target
   occupancy. Judge development through the selected question-family moves and
   supporting evidence. A shared ending, generic contribution promise, or
   technology list may not repair an underdeveloped answer.
8. Generate the requested number of complete candidate sets. Each set should
   have a coherent strategy across questions while preserving question-specific
   roles. Use confirmed applicant values as judgments shown through choices and
   consequences, not as unsupported slogans.
   Give every candidate-question answer a distinct controlling claim and
   rhetorical realization. Across the five realizations for one question, use
   at least the profile's minimum number of opening modes, move sequences, and
   closing modes. Variation must change emphasis or reasoning, not decorate a
   copied argument with synonyms. Prefer selective depth over project, duty, or
   technology inventory. A sequence of terms is retained only when it shows a
   process or contrast and its meaning is interpreted. Measure enumeration
   chains, repeated long sentences, and cross-candidate n-gram overlap as
   secondary review signals; low lexical overlap cannot repair duplicated
   argument structure or list-like coverage. Omit unsupported facts or narrow
   the claim without narrating the report's evidence gap inside the answer. Put
   report-writer caveats and evidence requests in the expert report unless the
   uncertainty itself demonstrates the applicant's judgment.
9. Read [contextual expert review panel guide](references/contextual-expert-review-panel-guide.md),
   bind the five stable review responsibilities to the current company, role,
   domain, questions, and admitted sources, then freeze review findings and
   revise each candidate at most the configured
   number of times. The standard profile performs one revision. Review
   underdeveloped answers before comparative scoring and revise only with
   admitted evidence, clearer decision rationale, an attributable result or
   limit, or another move required by that question family. Explain what
   changed, which criterion motivated it, and why the new wording is more
   faithful to the posting and evidence. Do not describe this as model training
   or inflate the applicant's ability because a score rose.
   When Orca supervised orchestration is available, load its version-matched
   orchestration guide, create one Run, start the complete independent proposal
   wave before waiting, and keep proposal workers read-only. After every
   proposal settles, run one addressed cross-challenge wave by reusing proven
   workers or dispatching bounded challenge tasks. The review mediator resolves
   challenges only through the swarm policy's evidence precedence, preserves
   material dissent, and sends the frozen findings to the builder. Obtain a
   separate final-validator verdict after the bounded revision, process every
   lifecycle message, and release or explicitly retain every settled worker.
   Three to five workers may cover the five logical perspectives, but the
   writing review must show proposal and challenge coverage for all five. A run
   that cannot prove supervised settlement or that retains material dissent
   holds rather than claiming swarm review completion. Run IDs, dispatch IDs,
   terminal handles, transcripts, and lifecycle receipts remain runtime-private.
10. Read [editorial report and public language guide](references/editorial-report-and-public-language-guide.md)
    and compose the reader-facing review report. Include company and role
    implications, full answer sets, vertical or otherwise requested criterion
    comparison, selection guidance, detailed expert review, interview
    follow-ups, evidence limitations, and practical requests for missing
    material. If an application-ready answer artifact is emitted, compose it
    as a separate projection containing only allowed application metadata,
    question text, candidate labeling, and answer bodies. Never copy workflow
    records, file names, prompt text, private reasoning, scores, validation
    receipts, interview notes, confirmation requests, or process commentary
    into that projection.
    Keep the cover minimal: company, role, report identity, one reader-purpose
    sentence, and restrained metadata only. Do not place an explanatory figure,
    role summary, production capability, source class, or answer-count inventory
    on the cover. Translate the runtime question map into reader-facing
    question intent; do not expose rhetorical move or closing-function labels.
    Show web sources as descriptive links in their relevant context or a compact
    source note; never print a raw URL as running text or in a narrow table cell.
11. Render the review report as PDF with the profile-bound stylesheet at
    `assets/editorial-report-professional.css`. Link that stylesheet using the
    profile marker and prohibit inline style blocks or attributes. Generate at
    least the configured
    number of purposeful PNG explanatory assets; use
    `scripts/render_editorial_raster_assets.mjs` when its editorial row or column
    grammar fits. Keep answer text and essential guidance searchable. Keep each
    candidate's single primary title, distinct strategy, total, complete
    criterion score profile, answers, expert review, and interview prompts in
    one adjacent section. Give every page a declared reader role and use only a
    compact continuation heading when splitting a dense candidate before
    reducing body type. Bind each PNG to a report figure with a purpose,
    relationship, caption, searchable text equivalent, and measured display
    size. Measure the resulting artifact's pages, composition, text layer,
    overflow, visual assets, visible sources, and privacy findings instead of
    assuming them. The composition check must also prove that the visible
    strategy, dimension comments, and every answer match the frozen result;
    candidate titles are descriptive; each candidate has substantive expert
    review; and repeated review filler or excessive callouts were not used to
    create page density.
    Produce exactly one final-user-output artifact: the searchable PDF primary
    report. Source HTML, text extracts, raster assets, and typed answer data are
    runtime-support artifacts and must not be returned or labeled as the review
    report. Run the profile checker against both request and frozen result, then
    run every measured PDF publication check before settlement.
12. Assemble one schema-valid `job-application-report-run-bundle/v1` and run
    `scripts/check_job_application_report_run.mjs` as the sole completion
    settlement command. It re-runs the deterministic request/profile,
    request/result, writing-quality and supervised-review, answer-projection,
    actual-composition, saved-receipt parity, rendered-PDF, and searchable-text
    checks against the same paths. Do not replace it with a handwritten
    validation summary or infer completion from a subset of passing commands.
    Also arrange independent semantic review of the frozen candidate. The
    semantic review must cover every candidate-question
    pair, the four-layer research brief, contextual synthesis, selective
    evidence, applicant authorship, company-domain integration, cross-candidate
    distinctiveness, public-language separation, and the
    contextual expert panel's source binding and actionable observations, and the
    rendered report's cover purpose, restraint, hierarchy, heading nonredundancy, candidate
    score visibility, comparison structure, page economy, pagination coherence,
    visual integration, descriptive source links, single-stylesheet integrity,
    design consistency, and public labels. Run the
    composition checker against the actual HTML and result before publication.
    Return only candidates that pass every protected gate,
    the configured editing threshold, and publication validation. Preserve
    missing inputs and leave applicant confirmation, acceptance, and submission
    to their separate owners. Before reporting completion, verify that the PDF
    exists at the exact `final_user_output` path recorded in the passing
    settlement receipt and put
    one direct link to that PDF in the user handoff. A result record, render
    source, individual validation receipt, or failed/incomplete run bundle
    without an addressable PDF is not completion.

## Required references

- Read [governance structure](../../job-application-report-production-governance-structure.md)
  for ownership, quality meaning, report projection, and lifecycle limits.
- Read [contract](../../contract.md) for input, output, invariant, and settlement
  requirements.
- Read [operation protocol](references/operation-protocol.md) for runtime record
  order, completeness questions, expert lenses, and validation commands.
- Read [question family and expression guide](references/question-family-and-expression-guide.md)
  before question mapping and drafting.
- Read [contextual synthesis and domain research guide](references/contextual-synthesis-and-domain-research-guide.md)
  before company/domain research, answer-thesis selection, and first-draft
  coherence review.
- Read [contextual expert review panel guide](references/contextual-expert-review-panel-guide.md)
  before independent content review and before composing expert comments and
  interview prompts for the PDF.
- Read [editorial report and public language guide](references/editorial-report-and-public-language-guide.md)
  before report composition and publication review.
- Use the request and result schemas under `schemas/` and the quality policy
  under `vocabularies/`; do not replace them with an informal checklist.
- Use the run-bundle and settlement-receipt schemas under `schemas/`; every
  completed run must close this aggregate contract.

Run the complete request preflight before research or drafting. Use
`scripts/check_job_application_report_profile.mjs` as a focused profile
diagnostic and run it again against the frozen result; a profile-only pass does
not replace request readiness or aggregate settlement.

## Stop conditions

Stop and return a typed context request when a required question or length rule
is missing, the posting cannot be bound to an admitted source, a personal value
or project result classified as blocking is unconfirmed, a mandatory criterion
is unresolved, the same
revision failure repeats unchanged, or publication validation cannot inspect
the actual output. Also stop when the run bundle is incomplete or its aggregate
settlement receipt fails. Never fill those gaps with confidence, a generic
sentence, a partial validation summary, or a high comparative score.
