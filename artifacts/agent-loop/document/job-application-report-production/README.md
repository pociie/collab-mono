# Job Application Report Production

This report-only artifact produces exactly five evidence-grounded answer sets,
one searchable PDF expert review report, interview preparation, and typed
validation evidence.
It does not submit an application or invent applicant facts.

## How to invoke it

Name the artifact explicitly so the operating agent loads its Skill and native
contracts:

> `artifacts/agent-loop/document/job-application-report-production` 아티팩트와
> `job-application-report-loop-operation` Skill을 사용해 작업해줘. 공고와
> 아래 문항·글자수·지원자 경험을 근거로 완전한 답안 5세트와 전문가 검토
> PDF를 만들고, 문항군 적합성·후보 차별성·공개 언어·편집 품질 검토까지
> 실행해줘. 누락된 개인 사실은 만들지 말고 제출에 필요한 최소 자료를
> 구체적으로 요청해줘.

Then provide or point to:

- the exact posting and observation date;
- every question with its own minimum and maximum character count;
- PDF design requirements; candidate count and final format are fixed at five
  sets and PDF by this artifact;
- applicant-confirmed facts, values, roles, choices, outcomes, and limitations;
- project evidence or a repository path that may be inspected;
- desired report audience and design constraints;
- source visibility and privacy requirements.

Do not prescribe a fixed answer template. The operation classifies each question
by reader purpose and selects the appropriate rhetorical moves. If material facts
are missing, it should return focused questions before making a personal claim.

## Five-set PDF result

`profiles/five-set-pdf-report.profile.json` is mandatory. The settled bundle
contains:

- five complete answer sets covering every requested question;
- exactly one final-user-output report: a searchable PDF;
- runtime-support HTML source and text extract used to render and inspect that PDF;
- a runtime-support typed answer projection without scores or process commentary;
- request/result, profile, answer-projection, writing-quality, report-composition,
  and rendered-PDF validation evidence;
- one run-bundle manifest and one aggregate settlement receipt that re-run and
  bind all required checks before completion;
- one bounded revision record, interview follow-ups, limitations, and material
  requests.

A request for two sets, an HTML primary report, or no profile binding is rejected
before drafting. HTML may be generated inside the runtime as a render source but
is not returned as the review report.

Only candidates at or above the profile's 90-point editing threshold and passing
every non-compensatory evidence, question-family, expression, public-language,
editorial, and publication review may be returned as qualified for applicant
review. The threshold is not a hiring probability.

Missing applicant facts are classified before drafting. A company-specific
motivation, direct contribution, or requested result that is marked blocking
stops the affected answer; it is not converted into a disclaimer inside polished
prose. Narrowable or optional facts may instead reduce the claim or remain in the
report's material-request section.

The standard report uses one external profile stylesheet and no inline style
overrides. Its cover states only the application context and reader purpose.
Each candidate has one primary title, one distinct strategy line, a total, and a
vertical row for every criterion with its public label, score, and explanation.
Page roles, occupied height, candidate continuity, score visibility, and figure
placement are checked from the actual HTML before PDF rendering. PNG figures are
section-bound explanatory elements with captions and searchable equivalents,
not detached or duplicated decoration.

Detailed company, domain, and project research stays in runtime evidence. The
standard public report lists only official posting sources unless the request
explicitly chooses a broader allowlist.

## Package entry points

- `skill/job-application-report-loop-operation/SKILL.md`: required procedure and
  progressive references;
- `contract.md`: input, output, invariants, and settlement;
- `vocabularies/job-application-question-family-policy.json`: question families
  and rhetorical moves;
- `vocabularies/job-application-report-quality-policy.json`: gates, comparative
  rubric, and score meaning;
- `profiles/five-set-pdf-report.profile.json`: five-set PDF deliverable contract;
- `assets/editorial-report-professional.css`: reusable A4 editorial report
  hierarchy used by the standard profile;
- `scripts/render_editorial_raster_assets.mjs`: reusable PNG renderer for
  explanatory row and column visuals;
- `scripts/check_job_application_report_composition.mjs`: rendered-structure,
  score-profile, pagination, stylesheet, and visual-integration checker;
- `scripts/check_job_application_report_request.mjs`: fail-closed request
  preflight for protected rubric, source, question, and output-profile coverage;
- `scripts/check_job_application_report_run.mjs`: aggregate runtime-bundle and
  final-PDF settlement checker;
- `scripts/`: deterministic, expression, projection, profile, composition, and
  render checks.

The package keeps these mechanisms owner-local because request readiness,
reader-report composition, and PDF settlement are all parts of this Loop's one
job-application outcome. No new Loop Architecture Component is required unless
a later case proves that another domain needs the same high-level control
decision with its own ports and lifecycle.
