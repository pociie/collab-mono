import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkJobApplicationReportProfile } from './check_job_application_report_profile.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const owner = path.resolve(here, '..');
const load = file => JSON.parse(fs.readFileSync(path.join(owner, file), 'utf8'));
const clone = value => structuredClone(value);

function validResult(profile) {
  const artifacts = profile.required_artifacts
    .filter(item => item.required)
    .map((item, index) => ({
      id: `artifact-${index}`,
      role: item.role,
      media_type: item.media_type,
      delivery: item.delivery,
      path: item.role === 'primary_report' ? 'report.pdf' : `runtime/artifact-${index}`,
    }));
  const rasterPrototype = artifacts.find(item => item.role === 'raster_asset');
  while (
    artifacts.filter(item => item.role === 'raster_asset').length <
    profile.publication.minimum_explanatory_raster_assets
  ) {
    const index = artifacts.filter(item => item.role === 'raster_asset').length;
    artifacts.push({
      ...rasterPrototype,
      id: `artifact-raster-${index}`,
      path: `runtime/raster-${index}.png`,
    });
  }
  return {
    candidates: Array.from({ length: 5 }, (_, index) => ({ id: `candidate-${index + 1}` })),
    report: {
      format: 'pdf',
      section_ids: profile.runtime_defaults.required_sections,
      artifacts,
      publication_validation: {
        searchable_text: { required: true, passed: true },
        raster_assets: {
          policy: profile.publication.raster_policy,
          asset_count: artifacts.filter(item => item.role === 'raster_asset').length,
          passed: true,
        },
        composition: {
          required: true,
          passed: true,
          receipt_ref: 'runtime/report-composition-receipt.json',
        },
      },
    },
  };
}

test('the five-set PDF profile is internally valid', () => {
  const profile = load('profiles/five-set-pdf-report.profile.json');
  assert.deepEqual(checkJobApplicationReportProfile({ profile }), []);
  assert.equal(profile.content_quality.length_policy, 'declared_question_bounds_only');
  assert.equal(profile.content_quality.padding_policy, 'reject_shared_or_generic_extension');
  assert.equal(profile.expression_quality.independent_review_required, true);
  assert.equal(profile.editorial_quality.design_system.inline_style_policy, 'disallow');
  assert.equal(
    profile.editorial_quality.score_profile_policy,
    'total_and_every_dimension_with_public_label_score_comment',
  );
});

test('the executable example settles as five sets with one final PDF report', () => {
  const profile = load('profiles/five-set-pdf-report.profile.json');
  const request = load('examples/job-application-report-request.example.json');
  const result = load('examples/job-application-report-result.example.json');
  assert.deepEqual(checkJobApplicationReportProfile({ profile, request, result }), []);
});

test('a bound runtime request must retain five-set PDF defaults', () => {
  const profile = load('profiles/five-set-pdf-report.profile.json');
  const request = load('examples/job-application-report-request.example.json');
  assert.deepEqual(checkJobApplicationReportProfile({ profile, request }), []);
  request.output_profile.candidate_count = 1;
  assert(
    checkJobApplicationReportProfile({ profile, request }).includes(
      'request:profile:candidate-count',
    ),
  );
  request.output_profile.candidate_count = 5;
  request.quality_profile.qualification_threshold = 80;
  assert(
    checkJobApplicationReportProfile({ profile, request }).includes(
      'request:profile:qualification-threshold',
    ),
  );
});

test('a missing profile, two-set request, or HTML report cannot enter this artifact', () => {
  const profile = load('profiles/five-set-pdf-report.profile.json');
  const request = load('examples/job-application-report-request.example.json');
  delete request.output_profile.profile_ref;
  request.output_profile.candidate_count = 2;
  request.output_profile.report_format = 'html';
  const issues = checkJobApplicationReportProfile({ profile, request });
  assert(issues.includes('request:profile-ref:required'));
  assert(issues.includes('request:profile:candidate-count'));
  assert(issues.includes('request:profile:report-format'));
});

test('profile preflight rejects reduced rubric and publication policies before drafting', () => {
  const profile = load('profiles/five-set-pdf-report.profile.json');
  const request = load('examples/job-application-report-request.example.json');
  request.quality_profile.mandatory_gate_ids = ['request-and-question-coverage'];
  request.quality_profile.dimensions = request.quality_profile.dimensions.slice(0, 1);
  request.quality_profile.dimensions[0].weight = 100;
  request.output_profile.publication.content_policies = [];
  const issues = checkJobApplicationReportProfile({ profile, request });
  assert(issues.includes('request:quality:missing-protected-gate:applicant-attribution-and-confirmation'));
  assert(issues.includes('request:quality:missing-default-dimension:applicant-viewpoint-and-values'));
  assert(issues.includes('request:content-policy-category:missing:internal_process_exclusion'));
});

test('the protected editing threshold cannot be lowered below 90', () => {
  const profile = load('profiles/five-set-pdf-report.profile.json');
  const request = load('examples/job-application-report-request.example.json');
  const result = load('examples/job-application-report-result.example.json');
  const changedProfile = clone(profile);
  const changedRequest = clone(request);
  const changedResult = clone(result);
  changedProfile.runtime_defaults.qualification_threshold = 80;
  changedRequest.quality_profile.qualification_threshold = 80;
  changedResult.evaluation.threshold = 80;
  const issues = checkJobApplicationReportProfile({
    profile: changedProfile,
    request: changedRequest,
    result: changedResult,
  });
  assert(issues.some(issue => issue.includes('profile:schema:/runtime_defaults/qualification_threshold:const')));
});

test('the default source presentation exposes only official posting sources', () => {
  const profile = load('profiles/five-set-pdf-report.profile.json');
  const request = load('examples/job-application-report-request.example.json');
  request.source_policy.visible_source_ids.push('source-company');
  const issues = checkJobApplicationReportProfile({ profile, request });
  assert(issues.includes('request:profile:visible-source-not-official-posting:source-company'));
});

test('a profile-bound result must contain every required artifact role', () => {
  const profile = load('profiles/five-set-pdf-report.profile.json');
  const result = validResult(profile);
  assert.deepEqual(checkJobApplicationReportProfile({ profile, result }), []);
  result.report.artifacts = result.report.artifacts.filter(
    item => item.role !== 'application_answer_projection',
  );
  assert(
    checkJobApplicationReportProfile({ profile, result }).includes(
      'result:profile:missing-artifact:application_answer_projection:application/json:runtime_support',
    ),
  );
});

test('the measured explanatory PNG count must match artifacts and the profile minimum', () => {
  const profile = load('profiles/five-set-pdf-report.profile.json');
  const result = validResult(profile);
  result.report.artifacts = result.report.artifacts
    .filter(item => item.role !== 'raster_asset')
    .concat(result.report.artifacts.find(item => item.role === 'raster_asset'));
  result.report.publication_validation.raster_assets.asset_count = 1;
  const issues = checkJobApplicationReportProfile({ profile, result });
  assert(issues.includes('result:profile:raster-artifact-count:1:3'));
  assert(issues.includes('result:profile:raster-measured-count:1:3'));
});

test('HTML may be runtime support but cannot be the final or primary report', () => {
  const profile = load('profiles/five-set-pdf-report.profile.json');
  const result = validResult(profile);
  const primary = result.report.artifacts.find(item => item.role === 'primary_report');
  primary.path = 'report.html';
  primary.media_type = 'text/html';
  const issues = checkJobApplicationReportProfile({ profile, result });
  assert(issues.includes(`result:profile:primary-report-not-pdf:${primary.id}`));
  assert(issues.includes(`result:profile:final-report-media-type:${primary.id}`));
  assert(issues.includes(`result:profile:final-report-extension:${primary.id}`));
});

test('a profile-bound result cannot settle without measured composition evidence', () => {
  const profile = load('profiles/five-set-pdf-report.profile.json');
  const result = validResult(profile);
  result.report.publication_validation.composition.passed = false;
  assert(
    checkJobApplicationReportProfile({ profile, result }).includes(
      'result:profile:composition-not-proven',
    ),
  );
});
