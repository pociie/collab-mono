# Job Application Report Production

## Purpose

This report-only Loop turns a bounded job-application request into exactly five
evidence-grounded answer sets and one searchable PDF decision-support report. It
exists to preserve the quality controls that are easy to lose between sessions:
each question has a distinct purpose, company and role analysis changes what is
said rather than adding generic praise, applicant values remain attributable to
the applicant, project experience is explained at a service and responsibility
level, and every retained candidate passes both content and publication checks.

The Loop does not decide whether an applicant should submit an answer. It does
not infer personal beliefs, results, scale, or technical experience from missing
evidence. It classifies each unknown before drafting: blocking facts stop the
affected answer, narrowable facts reduce the claim, and optional facts stay out
of the answer. Its output is a reviewable candidate accompanied by limitations
and specific requests for material the applicant still needs to confirm.

## Responsibility boundary

This Loop owns the cross-stage contract for:

- binding the application questions and output constraints;
- differentiating the narrative function of each question;
- connecting official company and role evidence with applicant and project
  evidence without merging their provenance;
- deriving company identity, role-owned results, domain stakes, and applicant
  relevance from the current request into question-specific writing
  implications without carrying an industry template across runs;
- generating the requested number of complete answer sets;
- applying protected quality gates before comparative scoring;
- performing one evidence-bound revision;
- composing a reader-facing report and validating its publication properties;
- assembling and settling the exact runtime bundle so partial checker success
  cannot be reported as a completed PDF outcome.

It must not own source truth, the applicant's identity or values, company facts,
the underlying project architecture, rubric framework semantics, report
acceptance, application submission, or any external publication effect.

## Role separation

The application-domain lead defines what each question must accomplish and
which evidence can support it. The report builder writes within that frozen
boundary. Company-context, domain-responsibility, applicant-evidence,
question-expression, and interview-defensibility reviewers specialize from the
current request and admitted sources; their stable responsibilities do not
carry one company's or industry's judgment into another run. A review mediator
reconciles only through declared evidence precedence and preserves material
dissent. The report validator tests the frozen result and may not repair it.
The report coordinator connects those outputs and preserves unresolved facts;
coordination does not create truth, acceptance, or submission authority. The
requester remains the owner of personal meaning and the final use decision.

## Reused responsibilities

The Loop composes established owners instead of copying their mechanisms:

- progressive knowledge research collects current, source-qualified company,
  role, and domain evidence under an explicit depth and freshness policy;
- context resolution selects the smallest sufficient applicant and project
  projection while keeping omissions, conflicts, and unknowns visible;
- rubric management separates stable definitions, runtime profiles, evidence,
  assessment operations, and lineage;
- agent review supplies independent editorial, role-domain, evidence, and
  interview-defensibility lenses when the runtime profile calls for them;
- prompt assistance owns any material model-consumer instruction contract;
- session handoff and resume owns portable continuation evidence when the work
  crosses sessions.

Those Loops retain their own contracts and authority boundaries. Referencing
them here does not activate them or admit tools, sources, people, or effects.

## Guaranteed and discovered information

Guaranteed local references are the schemas, policy, quality vocabulary,
examples, skill, and deterministic checker in this package, plus the repository
contracts named by `loop.yaml`. They define shape and invariants, not facts about
an application.

Discovered evidence is runtime material: the official posting, current company
information, question wording, applicant statements, project repository or
documents, prior drafts, output preferences, font and renderer availability,
and validation results. Every discovered item needs provenance, freshness,
privacy, and applicability treatment. Missing required evidence remains missing;
it is never converted into a neutral score or a confident sentence.

## Quality model

Eligibility and comparison are separate decisions. A candidate first has to
pass mandatory gates for request coverage, evidence attribution, factual
defensibility, applicant confirmation boundaries, question differentiation,
context research, contextual synthesis, applicant authorship, language clarity,
and publication safety. Only eligible candidates receive a
comparative score. The score estimates editing fitness against the selected
profile; it is neither a hiring probability nor evidence of applicant ability.

Comparative criteria use explicit anchors and transformations. Runtime profiles
may select weights and a qualification threshold, but they cannot weaken a
mandatory gate. Different drafts must remain distinguishable by criterion-level
evidence and revision notes, not just by a total.

Character limits are writing boundaries, not targets to satisfy with padding.
The operation counts Unicode code points only to enforce the exact minimum and
maximum declared for each question. It classifies the prompt by the evaluator's
reader question and reviews the answer for that family's rhetorical moves. A
motivation answer therefore does not inherit a project chronology, and a values
answer is not forced to end with the same contribution promise as a capability
answer. Missing development is repaired with attributable evidence or a clearer
relation to the controlling idea, never with a shared suffix, generic adjective,
invented result, traffic scale, contribution, or company fact. Unknown limits
remain visibly provisional.

Automated sentence reuse and n-gram overlap measurements are diagnostic review
signals. They expose likely copy-and-fill behavior but do not decide whether a
confirmed value statement or official name may repeat. An independent reviewer
must interpret those signals, verify question-family fit and applicant voice,
and record why any retained repetition is necessary. These semantic judgments
are non-compensatory: a high comparative score cannot rescue a failed family,
language-separation, or substantive-distinction review.

Before prose, every candidate-question cell names one applicant-owned position,
one primary experience or at most two essential evidence anchors, the meaning
drawn from that evidence, the supported company or domain consequence, and the
material deliberately excluded. After drafting, structural enumeration
measurements flag likely inventory while independent reviewers decide whether a
retained sequence expresses an interpreted process or contrast.

The expert swarm is bounded: one parallel proposal round, one cross-challenge
round, one evidence-precedence reconciliation, one builder revision, and one
independent verdict. Majority vote and score averaging cannot settle factual,
attribution, or mandatory-gate disagreement. Unresolved material dissent holds
the affected answer or publication candidate.

For a bound five-set PDF profile, the report is also an editorial publication:
it must make the application brief, company-role implications, reader-facing
question analysis,
candidate comparison, answer text, expert review, interview preparation,
material requests, and final publication checks easy to navigate. A polished
appearance does not replace searchable answer text, measured overflow checks,
source allowlisting, or privacy validation.

Technical publication success is necessary but not sufficient. The rendered
report is independently reviewed for audience separation, information hierarchy,
aligned comparison, cover purpose, heading nonredundancy, complete candidate
score visibility, pagination coherence, page economy, reader-facing labels,
cover restraint, source-link usability, single-stylesheet integrity, design
consistency, and purposeful visual use. Repeated cards do not become the
default container for unrelated content;
rows and genuine tables express repeated relationships, while callouts are
reserved for exceptional decisions or warnings.

The final settlement is also non-compensatory. One aggregate checker reloads
the frozen records and actual files, re-runs each owner-local validator, compares
the saved composition receipt with current HTML observation, and joins the
searchable text layer to every answer. This prevents a profile-only pass, a
manually summarized validation table, or a PDF byte check from standing in for
the complete Loop outcome.

## Reader-facing report contract

The report is for an applicant and, optionally, a career adviser. It should make
the usable answers and the decisions around them easy to understand. Internal
file names, workflow bookkeeping, prompt text, private reasoning, implementation
traces, and version-to-version process commentary do not belong in the visible
report. Missing material is requested in practical terms: what fact is needed,
which question it strengthens, why a reviewer or interviewer may ask about it,
and what form of evidence is sufficient.

The usable answer text has a stricter boundary than the review report. When the
run emits an application-ready answer projection, it must be a separate
artifact containing only allowed application metadata, question text, candidate
labeling, and the answer bodies. Scores, rubric language, validation status,
interview preparation, confirmation requests, loop names, file references, and
other process commentary stay outside that projection so the reader sees the
applicant's experience and judgment without execution noise.

Visual treatment is selected inside the mandatory profile. The standard profile
uses restrained typography, a stable token scale, vertical score comparisons,
tables for true tabular data, and at least its configured minimum number of
raster figures. It does not mandate one image per section or a fixed page count.
The profile stylesheet is linked as the sole design source rather than copied or
overridden inline. The cover contains no explanatory figure or duty summary,
and visible references use descriptive labels instead of raw URLs. Searchable
text, readable rendering, page roles, occupied
height, candidate continuity, score visibility, figure integration, overflow,
and visible-source policy are validated against the actual composed report.

Literal content policies remain useful for known paths, filenames, and labels,
but they cannot detect paraphrased internal process language. Independent
semantic review therefore asks whether a visible sentence helps the applicant
or hiring reader understand the person, evidence, company, role, or interview
preparation. Sentences whose main purpose is to explain routing, scoring,
source admission, validation mechanics, or artifact state remain runtime-only.

The named five-set PDF output profile is the mandatory runtime profile for this
artifact. It fixes five
complete sets, a searchable primary PDF, source HTML and text extract, measured
render checks, and profile-level publication validation. Only the PDF is the
final user-facing report; HTML and text files remain runtime support. A request
for another candidate count or final report format requires a different artifact
rather than weakening this one. The profile does not
add hiring, acceptance, or submission authority.

## Governance and guardrails

Reusable source stores only contracts, schemas, policies, examples, and
validators. Application facts, identity-bearing evidence, generated answers,
research snapshots, scores, image assets, HTML, PDF files, and run receipts stay
under the runtime artifact boundary. Public report content is a projection of
admitted evidence, not a dump of runtime records.

The Loop is `report_only`. Passing its checker establishes structural and
cross-record consistency only. Independent semantic review, applicant
confirmation, acceptance, promotion, integration, submission, and publication
remain separate decisions owned outside this Loop.

## Failure and recovery

The Loop holds when a mandatory question, character rule, provenance boundary,
protected criterion, or publication requirement is unresolved. One revision is
allowed when a specific evidence or review fingerprint changes. If the same
failure returns unchanged, the Loop stops and names the smallest missing input
or owner decision. It does not generate equivalent drafts to simulate progress.

## Reuse status

This package is a report-only candidate extracted from one completed application
report workflow. Its examples demonstrate the contract but do not establish
broad usefulness or promotion readiness. Repeated executions with different
companies, roles, question sets, languages, renderers, and applicant evidence,
followed by independent review, are required before any stronger lifecycle
claim.
