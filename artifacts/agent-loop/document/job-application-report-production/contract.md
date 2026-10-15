# Contract

## Inputs

One `job-application-report-request/v1` record binds the application, exact
questions, applicant and project evidence, source policy, quality profile,
the mandatory five-set PDF output profile, privacy boundary, and stop budget. Runtime evidence may be linked
by repository-relative or externally qualified references; private payloads
remain outside reusable source.

## Outputs

One `job-application-report-result/v1` record binds all answer candidates,
criterion evidence, one revision pass, qualification decisions, reader-facing
report artifacts, publication checks, limitations, and user confirmation
requests. A separate `job-application-writing-quality-review/v1` record binds
question-family fit, applicant voice, answer-boundary and public-language
separation, cross-candidate expression measurements, and editorial review to
exact request and result digests. It also binds four-layer research review,
candidate-level contextual synthesis, the five logical expert perspectives,
their proposals and cross-challenges, evidence-precedence reconciliation, and
an independent final verdict. A composition receipt binds the actual HTML
structure to page roles, candidate score profiles, the profile stylesheet, and
integrated raster figures. The
deterministic checkers emit validation findings but do not accept the content.

Before completion, one `job-application-report-run-bundle/v1` names the exact
profile, request, result, writing review, answer projection, HTML render source,
composition receipt, PDF, text extract, render receipt, and final-user-output
path. One `job-application-report-settlement-receipt/v1` re-runs their native
checks and verifies their cross-record and file bindings. A profile-only check,
an operator-authored validation summary, or a set of individually passing
commands is not settlement evidence.

When an application-ready answer artifact is emitted alongside the review
report, it is a separate projection. It may contain only the selected
application metadata, question text, candidate labels, and answer bodies. Loop
names, workflow mechanics, scoring, validation receipts, interview notes,
material requests, file names, and process commentary remain in the review
report or runtime records and must not be copied into that projection.
The projection is schema-checked against the frozen request and result so its
question text, candidate identity, answer body, and character count cannot drift
or acquire review metadata during formatting.

The named five-set PDF output profile is mandatory for every run that settles
under this artifact. The request must retain exactly five candidate sets and
the PDF format. The result must contain every
requested question for each set, the primary searchable PDF, its source HTML
and text extract, a typed application-answer projection, measured render
evidence, and a profile-binding receipt.
The only final-user-output review report is one `.pdf` `primary_report` with
`application/pdf` media type and measured searchable text. HTML may exist only
as a runtime-support render source and is never a primary or final report.
This profile is a report-production contract only; it grants no acceptance,
submission, hiring, or company-fact authority.

## Invariants

1. Every candidate answers every requested question inside the declared
   character boundary.
   1a. Character limits are request-specific boundaries, not target occupancy.
   Every sentence must advance a question-family move, clarify attributable
   evidence, or remove a material ambiguity; generic or shared length repair is
   prohibited.
2. Every material claim resolves to admitted evidence, a labeled inference, or
   an explicit unknown; inferred outcomes and fabricated scale are prohibited.
3. Each question has a distinct primary claim and evidence function.
4. Mandatory gates run before weighted comparison and cannot be compensated.
5. Comparative totals are reproducible from frozen weights, ratings, and scale.
6. The configured revision count is enforced; the default profile allows one
   evidence-bound revision.
7. Qualification requires all mandatory gates and the runtime threshold.
8. Public report artifacts contain no absolute local paths, private reasoning,
   raw prompts, transcripts, secrets, or undeclared visible sources.
9. Publication properties are measured from produced artifacts rather than
   assumed from the generation method.
10. Validation, applicant confirmation, acceptance, and submission remain
    distinct states.
11. A bound output profile cannot be weakened by changing candidate count,
    report format, searchability, overflow policy, or visible-source policy
    in the runtime request or result.
12. An application-ready answer projection is separated from the review report
    and contains no workflow mechanism, internal bookkeeping, or review-only
    commentary.
13. A bound five-set PDF result includes the profile-required editorial sections,
    searchable primary PDF, source HTML, text extract, and measured render
    receipt; visual polish cannot substitute for publication evidence.
14. Every question is classified by reader purpose and has a controlling idea,
    rhetorical move plan, applicant-voice evidence, closing function, and
    non-overlap boundary before drafting.
15. Repeated long passages and cross-candidate similarity are measured as review
    signals. Qualification also requires independent semantic review of family
    fit, substantive variant distinction, applicant-facing language, and report
    editorial quality.
16. Literal public-content policies supplement but do not replace semantic
    audience separation. Internal workflow, scoring, source-admission, and
    validator language stays outside application answers even when paraphrased.
17. Missing five-set profile binding, candidate count other than five, or report
    format other than PDF fails before drafting and cannot settle.
18. Exactly one artifact is classified as the final user output, and it is the
    searchable PDF primary report. HTML, text extracts, raster assets, and typed
    projections are runtime support rather than alternate report deliverables.
19. Settlement requires the PDF to exist at the result's recorded final-output
    path and the user handoff to expose that exact PDF directly. Metadata-only
    success or a link to a render source is not a completed delivery.
20. Every unknown is classified before drafting as blocking, claim-narrowing,
    or omitted. A blocking unknown withholds the affected answer and candidate
    qualification; a high comparative score cannot compensate for it.
21. The public question analysis explains employer intent, relevant applicant
    information, and question differentiation without exposing rhetorical move,
    closing-function, evidence-admission, or generator taxonomy.
22. The cover describes the application context and reader purpose. Production
    method, source-provenance class, candidate count, searchability, and
    validator capability are not cover copy.
23. The profile stylesheet is the sole visual source of truth. Inline style
    elements and attributes do not override its typography, spacing, hierarchy,
    pagination, score, or figure system.
24. Each candidate has one primary identity header, one distinct strategy line,
    a visible total, and every configured dimension with a public label,
    weighted score, and explanatory comment. Continuation pages do not repeat
    that primary hierarchy.
25. Every page declares one reader role and passes measured role-specific page
    economy. Candidate pages stay contiguous; answer, score, figure, and expert-
    review units are kept together before body type is reduced.
26. Every raster asset is placed once as an integrated figure with an artifact
    binding, purpose, relationship, caption, nonempty alternative text,
    searchable text equivalent, and measured report-scale size. Raster count
    cannot be satisfied by detached decoration or a duplicate of adjacent text.
27. Research admission and reader-visible sourcing are separate. The default
    public source scope exposes official posting sources only; a broader
    allowlist requires an explicit request setting and remains subject to source
    visibility and privacy checks.
28. Research is complete only when company identity, role-owned results, domain
    stakes, and applicant relevance produce one supported writing implication
    for every question. The reusable artifact contains no fixed industry
    interpretation or preferred quality vocabulary.
29. Each answer develops one applicant-owned position through one primary
    experience or at most two essential evidence anchors, interprets what the
    evidence changed in the applicant's judgment, and connects that judgment to
    a supported company or domain consequence. Uninterpreted inventory fails a
    mandatory gate.
30. The review swarm runs one independent proposal round and one cross-challenge
    round. Its mediator uses declared evidence precedence rather than majority
    vote or score averaging, preserves material dissent, and cannot validate the
    builder's revision.
31. Every answer receives applicant-evidence, question-expression, and company-
    context or domain-responsibility observations with a concrete action and
    interview probe. The PDF exposes reader-facing perspectives, not swarm
    lifecycle records.
32. The cover is figure-free and bounded to minimal application identity and
    decision purpose. The HTML links exactly one profile stylesheet, and visible
    sources use descriptive link text rather than raw URLs.
33. A reader-visible source link binds a declared source identifier to that
    source's admitted canonical locator. Typed link markup without the exact
    source identity and locator does not satisfy visible-source evidence.
34. Qualification uses only confirmed applicant facts and observed or applicant-
    confirmed project claims. When runtime paths are available, the final check
    recalculates artifact digests, verifies the PDF signature and text extract,
    and reads the composition receipt instead of trusting result booleans alone.
35. Applicant facts, values, roles, choices, and personal interpretations marked
    confirmed resolve to at least one applicant-owned statement source. A
    project repository can establish observable project state but cannot by
    itself confirm personal ownership or meaning.
36. Request readiness is evaluated by the complete request preflight. Profile
    shape alone cannot compensate for missing protected gates, default
    dimensions, publication-policy categories, question-family bindings, or
    applicant-owned voice evidence.
37. The actual reader report preserves every frozen answer, strategy, score,
    dimension comment, and visible source binding. Candidate titles are
    descriptive, expert review is candidate-specific and actionable, and
    repeated review filler or excessive callout containers fail composition.
38. Completion requires one passing aggregate settlement receipt for the exact
    run bundle. The checker re-evaluates the actual HTML and PDF, compares the
    saved composition receipt with current observation, verifies render and text-
    layer evidence, and confirms that the sole final-user output is the recorded
    PDF.

## Composition contracts

Runtime operation must use the native contracts of these reusable owners when
their responsibility is selected:

- `artifacts/agent-loop/work/progressive-knowledge-research/`
- `artifacts/agent-loop/execution-preparation/context-resolution/`
- `artifacts/agent-loop/assessment/rubric-management/`
- `artifacts/agent-loop/assessment/agent-review/`
- `artifacts/agent-loop/execution-preparation/prompt-assistance/`
- `artifacts/agent-loop/work/session-handoff-resume/`

This contract narrows their outputs to the application-report objective. It does
not redefine or bypass their admission, evidence, reviewer, prompt, or handoff
requirements.

## Settlement

A run settles as one of:

- `qualified_candidates_available`: at least one candidate passes every
  protected gate and the configured threshold, publication validation passes,
  and the exact run bundle has a passing aggregate settlement receipt;
- `context_required`: exact missing or conflicting applicant, project, company,
  role, question, or publication evidence is returned;
- `validation_failed`: deterministic or independent validation rejects the
  frozen result;
- `report_only_complete`: structurally valid output is available, with explicit
  limitations and no acceptance or submission claim.

The requester makes the final personal and submission decision.
