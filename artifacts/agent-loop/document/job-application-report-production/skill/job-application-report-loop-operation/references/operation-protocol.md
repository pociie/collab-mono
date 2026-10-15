# Operation Protocol

## Runtime record order

Keep one runtime directory for the application. Recommended records are:

1. `request.json`: the exact schema-valid request and source policy;
2. `research-evidence.json`: official company, posting, role, and authoritative
   domain facts, their applicability limits, and question-specific writing
   implications produced under the progressive research contract;
3. `context-projection.json`: admitted applicant and project evidence, explicit
   inferences, conflicts, unknowns, and privacy limits;
4. `question-map.json`: question family, reader decision, required rhetorical
   moves, voice evidence, closing function, and non-overlap boundary, plus a
   candidate-question realization matrix with a unique claim, takeaway, opening,
   move order, evidence emphasis, judgment emphasis, close, and uncertainty
   disposition for every cell;
5. `initial-candidates.json`: complete candidate sets before rubric feedback;
6. `writing-quality-review.json`: four-layer research sufficiency, supervised
   expert-swarm proposals, cross-challenges and reconciliation, question-family
   fit, contextual synthesis, selective evidence, applicant authorship, answer
   boundary, candidate-overlap measurements, expert observations, and editorial
   review bound to exact request and result digests;
7. `frozen-findings.json`: protected-gate and comparative findings tied to the
   initial candidate digest;
8. `result.json`: revised candidates, score operation, report projection,
   material requests, interview guidance, and publication evidence;
9. report source, raster assets when selected, rendered report, text extract,
   composition receipt, and deterministic and independent validation receipts;
10. `run-bundle.json`: the exact refs for every record and file required by the
    aggregate settlement checker;
11. `settlement-receipt.json`: the re-evaluated, fail-closed completion result;
12. a resume capsule when work must continue in another session.

Before record 2, run the complete request preflight. It validates the request
schema and mandatory five-set PDF profile together with protected rubric,
question, source, applicant-confirmation, and publication-policy coverage. Do
not create research or answer candidates for a partial-profile pass, missing-
profile, non-five-set, or non-PDF request.

Names are recommendations for a runtime bundle, not visible report headings or
reusable-source constants. Bind exact refs and digests in the result.

## Completeness questions

Before research or drafting, answer these in the request or preserve them as
unknown:

- What is the exact company, role, posting, application language, and source
  observation date?
- What does each question require, including minimum and maximum character
  counts and mandatory content?
- How many complete candidate sets are requested, what qualification threshold
  applies, and how many revision passes are allowed?
- Which applicant facts and value statements were directly confirmed, and for
  which questions may they be used?
- For each unknown, does it block the answer, require a narrower confirmed
  claim, or stay out of the answer entirely?
- For each project, what are its kind, scale, applicant role, contribution,
  process, learning, observable outcomes, and known limitations?
- Which company and role facts should change the writing strategy? A fact that
  cannot change evidence selection, responsibility framing, or contribution
  language is optional background.
- What real-world result does this organization enable, who depends on it, what
  happens when it fails, and which quality properties are supported by current
  evidence rather than imported from another industry?
- For each question, which one or two applicant evidence anchors are essential,
  what do they mean, and what material is deliberately excluded?
- Who will read the report, what decisions should it support, which sections
  are necessary, and which internal details must remain hidden?
- What output format, design tone, comparison layout, raster policy, searchable
  text, overflow, public source scope, visible-source allowlist, and privacy
  requirements apply?

## Evidence and language decisions

Keep four evidence classes distinct:

| Class                            | Suitable use                                                   | Required treatment                                                        |
| -------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Official company or posting fact | Duties, qualifications, products, stated direction             | Record source, observation time, and direct writing implication           |
| Applicant-confirmed statement    | Personal values, decisions, role, contribution                 | Preserve applicant ownership and allowed question use                     |
| Project observation              | Structure, behavior, tests, documents, implementation evidence | State what was observed and the outcome limit                             |
| Inference or unknown             | Possible role fit, motivation, missing result or scale         | Classify it as blocking, narrowable, or omitted; never convert it to fact |

Prefer common recruitment and service-engineering language. Describe what the
system enables, who depends on it, what responsibility the applicant owned, how
a decision was made, how results were checked, and what changed after feedback.
Use a technology or internal architecture name only when it differentiates the
applicant's actual contribution and can be explained in the interview.

## Contextual expert review swarm

Bind the five stable responsibilities in the contextual expert review panel
guide and swarm policy to the current company, role, domain, questions, and
admitted sources. Preserve reviewer independence and dissent. When Orca
supervised orchestration is available, use one Run with a complete parallel
proposal wave, one addressed cross-challenge wave, evidence-precedence
reconciliation, one bounded builder revision, and an independent final verdict.
The table below supplies reader questions; it does not authorize a fixed domain
interpretation.

| Lens                          | Reader question                                                                           | Evidence expected                                   | Typical correction                                                        |
| ----------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------- |
| Recruiting intent             | Does this answer the exact prompt and show a reason to continue reading?                  | Prompt clauses, character rules, answer thesis      | Remove overlap and move unsupported background out                        |
| Company and role domain       | Does the answer reflect this company's stated work rather than a generic engineering job? | Official source and writing implication             | Replace company praise with a responsibility or contribution link         |
| Applicant viewpoint           | Can the reader tell how this person judges tradeoffs and works?                           | Confirmed value plus choice and consequence         | Turn a slogan into a concrete decision pattern                            |
| Project evidence              | Are role, action, causality, result or limit, and learning attributable?                  | Project observations and applicant confirmation     | Remove inferred scale or outcome; clarify direct contribution             |
| Editorial clarity             | Is the main point explicit in broadly understood language?                                | Sentence role and terminology map                   | Replace private terms and compressed abstractions with concrete relations |
| Interview defense             | Can the applicant answer a follow-up without inventing details?                           | Source trail, alternatives, validation, limitations | Add a precise confirmation request or narrow the claim                    |
| Report design and publication | Can the intended reader compare, search, and use the report safely?                       | Render, text extract, layout and source checks      | Repair hierarchy, overflow, accessibility, or visible-content projection  |

Review comments should identify the exact claim or question, explain the risk in
the hiring context, name sufficient supporting material, and provide an
interview follow-up. One-line labels such as “more specific” are not actionable.

## Answer development operation

Count Unicode code points and enforce each question's declared minimum and
maximum. Do not derive a target ratio from the maximum. Review whether the
answer completes the rhetorical moves required by its question family and
whether every example is explained in relation to one controlling idea. If a
move lacks evidence, request the smallest material fact or narrow the claim.
Do not add technology names, generic adjectives, future promises, or a shared
paragraph merely to increase length. An unknown question limit may use the
declared working bound only when the report marks it provisional and requests
the exact limit before submission.

## Expression and audience review

Run the writing-quality checker after the revised result is frozen. Its sentence
reuse and n-gram overlap values are diagnostic signals, not quality scores. An
independent reviewer must inspect every candidate-question pair for family fit,
one controlling idea, selective evidence, applicant-owned voice, contextual
integration, a clean answer/report boundary, clear actor and action, and absence
of report-production language. The reviewer must also inspect the rendered report for audience separation, cover purpose and restraint,
information hierarchy, non-redundant headings, candidate score visibility,
comparison structure, pagination coherence, page economy, visual integration,
descriptive source links, single-stylesheet integrity, design consistency, and
reader-facing labels. A semantic failure cannot be
compensated by the candidate's weighted total or by passing literal content
policies.

For each question, compare the five primary claims, reader takeaways, opening
modes, move sequences, evidence emphases, judgment emphases, and closing modes.
Low n-gram overlap does not qualify five paraphrases of one argument. Confirm
that unsupported facts were omitted or narrowed in the answer and that report-
writer caveats appear only in the expert report.

## Editorial composition profile

Link exactly one CSS file: the file named by
`editorial_quality.template_css_ref`, with the profile stylesheet marker. Do not
add a runtime stylesheet, embed CSS, override it inline, or recreate a runtime-
specific template. Keep the cover figure-free and within its configured text
and metadata limits. Show sources with descriptive link text rather than visible
raw URLs. Follow the profile's section order and give every page a
declared role. Keep each candidate's one primary title, distinct strategy,
total, complete criterion score profile, answers, expert review, and interview
prompts adjacent. A continuation page repeats only a compact continuation
label. When the candidate section does not fit at readable body size, split it
before shrinking type.

Create no fewer than `publication.minimum_explanatory_raster_assets` purposeful
PNG files and register every one as a runtime-support `raster_asset`. Place each
one in a report figure with its purpose, relationship, caption, searchable text
equivalent, and readable display size. The profile checker compares the
registered artifacts with the measured count. Use
`scripts/render_editorial_raster_assets.mjs` for editorial rows or columns;
otherwise use another raster workflow that keeps essential text in the PDF text
layer. Inspect the rendered pages rather than assuming a valid file extension
means the visual is legible.

Before rendering, run the composition checker against the actual HTML and
frozen result. It rejects unbound or inline styling, missing page roles, sparse
pages, competing candidate headers, repeated title/strategy content, hidden
dimension scores, visible answer or score-comment drift, generic candidate
titles, missing or repeated candidate expert review, excessive candidate
callouts, noncontiguous candidate pages, and detached raster assets.
Record its receipt in the result publication evidence; a clean PDF byte stream
cannot compensate for a failed composition receipt.

## Rubric operation

Use the quality vocabulary as the stable domain definition and create a runtime
profile before reading candidate scores. Mandatory gates have no weights.
Comparative ratings use the declared ordinal anchors and the explicit linear
transformation only for this editing decision. Recalculate totals from raw
ratings; never copy a total between revisions.

Qualification follows this order:

1. every mandatory gate is `pass`;
2. every comparative dimension has an attributable rating and comment;
3. the reproducible total meets the runtime threshold;
4. the configured revision is complete without evidence regression;
5. actual publication validation passes;
6. the candidate is listed as qualified for applicant review only.

## Data-driven public-content checks

Do not embed a list of project filenames, version labels, internal terms, or
phrases in validator source. Put each visible-content expectation in
`output_profile.publication.content_policies` with its severity, matcher type,
values, and rationale. Run those policies against text extracted from the final
report and store the observed matches. Updating a report-specific restriction
then changes runtime data and its digest, not the reusable checker.

Structural privacy remains schema-owned: public artifact references are
relative, unknown properties are rejected, source visibility is allowlisted,
and result authority is always `none`.

## Focused validation

From the repository root, run:

```sh
node artifacts/agent-loop/document/job-application-report-production/scripts/check_job_application_report_request.mjs \
  --request <runtime-request.json> \
  --profile artifacts/agent-loop/document/job-application-report-production/profiles/five-set-pdf-report.profile.json

node artifacts/agent-loop/document/job-application-report-production/scripts/check_job_application_report.mjs \
  --request <runtime-request.json> \
  --result <runtime-result.json>

node --test artifacts/agent-loop/document/job-application-report-production/scripts/test_job_application_report.mjs

node --test artifacts/agent-loop/document/job-application-report-production/scripts/test_job_application_writing_quality.mjs

node --test artifacts/agent-loop/document/job-application-report-production/scripts/test_job_application_answer_projection.mjs

node --test artifacts/agent-loop/document/job-application-report-production/scripts/test_render_job_application_report_pdf.mjs

node --test artifacts/agent-loop/document/job-application-report-production/scripts/test_job_application_report_composition.mjs

node --test artifacts/agent-loop/document/job-application-report-production/scripts/test_job_application_report_run.mjs

node artifacts/agent-loop/document/job-application-report-production/scripts/check_job_application_report_profile.mjs \
  --profile artifacts/agent-loop/document/job-application-report-production/profiles/five-set-pdf-report.profile.json \
  --request <runtime-request.json> --result <runtime-result.json>

node artifacts/agent-loop/document/job-application-report-production/scripts/check_job_application_report_composition.mjs \
  --profile artifacts/agent-loop/document/job-application-report-production/profiles/five-set-pdf-report.profile.json \
  --request <runtime-request.json> --result <runtime-result.json> --html <report.html> \
  --receipt <report-composition-receipt.json>

python3 artifacts/agent-loop/spec/scripts/check_loop_package.py \
  artifacts/agent-loop/document/job-application-report-production --strict
```

The commands above diagnose their owned records. They do not settle the run
individually. After all paths are frozen, create a schema-valid run bundle and
execute the aggregate checker:

```sh
node artifacts/agent-loop/document/job-application-report-production/scripts/check_job_application_report_run.mjs \
  --bundle <run-bundle.json> --repo-root . \
  --receipt <settlement-receipt.json>
```

Only a `pass` settlement receipt names an eligible final-user-output PDF. Any
missing record, changed digest, stale composition receipt, render mismatch,
missing answer text, or non-PDF final path keeps the run open or failed.

After freezing `result.json` and an independent `writing-quality-review.json`,
run:

```sh
node artifacts/agent-loop/document/job-application-report-production/scripts/check_job_application_writing_quality.mjs \
  --profile artifacts/agent-loop/document/job-application-report-production/profiles/five-set-pdf-report.profile.json \
  --request <runtime-request.json> --result <runtime-result.json> \
  --review <writing-quality-review.json>
```

When an application-ready projection is emitted, validate it against the frozen
answer text:

```sh
node artifacts/agent-loop/document/job-application-report-production/scripts/check_job_application_answer_projection.mjs \
  --request <runtime-request.json> --result <runtime-result.json> \
  --projection <application-answer-projection.json>
```

Run the reusable renderer and its measured
page, text, overflow, and PDF text-layer checks:

```sh
node artifacts/agent-loop/document/job-application-report-production/scripts/render_job_application_report_pdf.mjs \
  --html <report.html> --pdf <report.pdf> --text <report.txt> \
  --render-dir <render-directory> \
  --profile artifacts/agent-loop/document/job-application-report-production/profiles/five-set-pdf-report.profile.json
```

A passing record proves deterministic contract consistency only. Independent
semantic review and applicant confirmation remain required for a material
final-use decision.

The renderer's HTML input and text extract are runtime-support files. The
profile checker must observe exactly one `final_user_output`, and that artifact
must be a `.pdf` `primary_report` with `application/pdf` media type. Never return
the HTML render source as the completed review report. Before the final handoff,
resolve the recorded PDF path, confirm that the file exists and passed the
renderer checks, and provide a direct link to that PDF. If the PDF cannot be
opened from the recorded path, retain the run as `validation_failed` rather than
announcing completion.
