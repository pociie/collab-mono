# Job Listing Research Report Production

This report-only candidate Loop produces an evidence-bound public job-listing
comparison and a searchable PDF candidate. It prevents two recurring failure
classes: undisclosed discovery gaps and reference-to-render drift.

Start with
[the governance structure](job-listing-research-report-production-governance-structure.md),
then use the
[operation Skill](skill/job-listing-research-report-loop-operation/SKILL.md).
The [contract](contract.md) owns the result semantics; `loop.yaml` owns the
finite lifecycle; the policy and profiles own reusable constraints; and the
checker owns only deterministic represented invariants.

The package is not an operating or promoted capability. It does not apply to
jobs, contact employers, bypass access controls, guarantee market-wide
exhaustiveness, or publish a report.

## Focused Validation

```sh
node artifacts/agent-loop/work/job-listing-research-report-production/scripts/test_job_listing_report.mjs

node artifacts/agent-loop/work/job-listing-research-report-production/scripts/check_job_listing_report.mjs \
  --record-kind run \
  artifacts/agent-loop/work/job-listing-research-report-production/examples/job-listing-report-run.example.json \
  --synthetic-fixture

node artifacts/agent-loop/work/job-listing-research-report-production/scripts/freeze_candidate.mjs

python3 artifacts/agent-loop/spec/scripts/check_loop_package.py \
  artifacts/agent-loop/work/job-listing-research-report-production --strict

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/skill/skill-extraction/scripts/check_loop_skills.py \
  artifacts/agent-loop/work/job-listing-research-report-production --strict
```

Passing these checks proves local shape and represented invariants only. It
does not prove source truth, discovery completeness, PDF/UA conformance,
acceptance, promotion, or runtime activation.

The `--synthetic-fixture` bypass is accepted only for files under this
package's `examples/` directory. A real `run` check must also receive `--html`,
`--pdf`, `--pdf-text`, `--pdf-validation-receipt`, `--research-result`,
`--source-review`, `--review-architecture`, `--review-result`,
`--expected-request-digest`, and
`--expected-profile-digest`; the checker verifies file existence, native record
shape where available, terminal research applicability, review-verdict
consistency, PDF magic bytes and exact content/tool-receipt digests. The tool
receipt binds the PDF, extracted text and every rendered-page digest; an
independent validator still corroborates the invocation rather than treating
the JSON receipt as source truth.
The freeze command emits a reproducible sorted file manifest and aggregate
candidate digest. Generate it only after writes stop, then give that exact
manifest to an independent read-only validator.
