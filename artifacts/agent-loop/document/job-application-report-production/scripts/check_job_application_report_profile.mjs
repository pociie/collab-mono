import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { checkProtectedRuntimeProfile } from './job_application_profile_guards.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const owner = path.resolve(here, '..');
const load = file => JSON.parse(fs.readFileSync(file, 'utf8'));

export function checkJobApplicationReportProfile({ profile, request = null, result = null }) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const schema = load(
    path.join(owner, 'schemas', 'job-application-report-output-profile.schema.json'),
  );
  const validate = ajv.compile(schema);
  const issues = validate(profile)
    ? []
    : (validate.errors || []).map(
        error => 'profile:schema:' + (error.instancePath || '$') + ':' + error.keyword,
      );

  const templateRef = profile.editorial_quality?.template_css_ref;
  if (templateRef && !fs.existsSync(path.join(owner, templateRef)))
    issues.push(`profile:editorial-quality:missing-template:${templateRef}`);
  const compositionCheckerRef = profile.composition_validation?.checker_ref;
  if (compositionCheckerRef && !fs.existsSync(path.join(owner, compositionCheckerRef)))
    issues.push(`profile:composition-validation:missing-checker:${compositionCheckerRef}`);
  for (const key of [
    'request_preflight_checker',
    'request_result_checker',
    'profile_checker',
    'writing_quality_checker',
    'composition_checker',
    'answer_projection_checker',
    'run_settlement_checker',
  ]) {
    const checkerRef = profile.validation?.[key];
    if (checkerRef && !fs.existsSync(path.join(owner, checkerRef)))
      issues.push(`profile:validation:missing-checker:${key}:${checkerRef}`);
  }
  const expertReviewPolicyRef = profile.content_quality?.expert_review_policy_ref;
  if (expertReviewPolicyRef && !fs.existsSync(path.join(owner, expertReviewPolicyRef)))
    issues.push(`profile:content-quality:missing-expert-review-policy:${expertReviewPolicyRef}`);

  if (request) {
    const qualityPolicy = load(
      path.join(owner, 'vocabularies', 'job-application-report-quality-policy.json'),
    );
    const output = request.output_profile || {};
    if (!output.profile_ref) issues.push('request:profile-ref:required');
    else if (!output.profile_ref.endsWith('profiles/five-set-pdf-report.profile.json'))
      issues.push('request:profile-ref:mismatch');
    if (output.candidate_count !== profile.runtime_defaults.candidate_count)
      issues.push('request:profile:candidate-count');
    if (output.report_format !== profile.runtime_defaults.report_format)
      issues.push('request:profile:report-format');
    if (
      request.quality_profile?.qualification_threshold !==
      profile.runtime_defaults.qualification_threshold
    )
      issues.push('request:profile:qualification-threshold');
    if (request.quality_profile?.revision_passes !== profile.runtime_defaults.revision_passes)
      issues.push('request:profile:revision-passes');
    if (
      output.publication?.searchable_text_required !== profile.publication.searchable_text_required
    )
      issues.push('request:profile:searchable-text');
    if (output.publication?.overflow_policy !== profile.publication.overflow_policy)
      issues.push('request:profile:overflow-policy');
    if (output.publication?.visible_source_policy !== profile.publication.visible_source_policy)
      issues.push('request:profile:visible-source-policy');
    const publicSourceScope = request.source_policy?.public_source_scope;
    if (!publicSourceScope) issues.push('request:profile:public-source-scope');
    if (publicSourceScope === 'official_posting_only') {
      const sourceById = new Map((request.sources || []).map(source => [source.id, source]));
      for (const sourceId of request.source_policy?.visible_source_ids || [])
        if (sourceById.get(sourceId)?.source_type !== 'official_posting')
          issues.push(`request:profile:visible-source-not-official-posting:${sourceId}`);
    }
    if (
      publicSourceScope === 'no_visible_sources' &&
      (request.source_policy?.visible_source_ids || []).length
    )
      issues.push('request:profile:visible-source-scope-conflict');
    const requiredSections = new Set(profile.runtime_defaults.required_sections);
    const requestSections = new Set(output.required_sections || []);
    for (const section of requiredSections)
      if (!requestSections.has(section)) issues.push(`request:profile:missing-section:${section}`);
    if (profile.content_quality.length_policy !== 'declared_question_bounds_only')
      issues.push('profile:content-quality:length-policy');
    if (profile.content_quality.padding_policy !== 'reject_shared_or_generic_extension')
      issues.push('profile:content-quality:padding-policy');
    if (!profile.expression_quality?.independent_review_required)
      issues.push('profile:expression-quality:independent-review');
    if (
      profile.content_quality?.material_unknown_policy !== 'classify_then_withhold_blocked_answers'
    )
      issues.push('profile:content-quality:material-unknown-policy');
    issues.push(...checkProtectedRuntimeProfile({ request, profile, qualityPolicy }));
  }
  if (result) {
    if (result.candidates?.length !== profile.runtime_defaults.candidate_count)
      issues.push('result:profile:candidate-count');
    if (result.report?.format !== profile.runtime_defaults.report_format)
      issues.push('result:profile:report-format');
    const sectionIds = new Set(result.report?.section_ids || []);
    for (const section of profile.runtime_defaults.required_sections)
      if (!sectionIds.has(section)) issues.push(`result:profile:missing-section:${section}`);
    for (const required of profile.required_artifacts.filter(item => item.required)) {
      const match = (result.report?.artifacts || []).some(
        item =>
          item.role === required.role &&
          item.media_type === required.media_type &&
          item.delivery === required.delivery,
      );
      if (!match)
        issues.push(
          `result:profile:missing-artifact:${required.role}:${required.media_type}:${required.delivery}`,
        );
    }
    const rasterArtifacts = (result.report?.artifacts || []).filter(
      item =>
        item.role === 'raster_asset' &&
        item.media_type === 'image/png' &&
        item.delivery === 'runtime_support',
    );
    const measuredRasterCount = result.report?.publication_validation?.raster_assets?.asset_count;
    const minimumRasterCount = profile.publication.minimum_explanatory_raster_assets;
    if (rasterArtifacts.length < minimumRasterCount)
      issues.push(
        `result:profile:raster-artifact-count:${rasterArtifacts.length}:${minimumRasterCount}`,
      );
    if (measuredRasterCount !== rasterArtifacts.length)
      issues.push(
        `result:profile:raster-measurement-mismatch:${measuredRasterCount}:${rasterArtifacts.length}`,
      );
    if (measuredRasterCount < minimumRasterCount)
      issues.push(
        `result:profile:raster-measured-count:${measuredRasterCount}:${minimumRasterCount}`,
      );
    if (result.report?.publication_validation?.raster_assets?.passed !== true)
      issues.push('result:profile:raster-validation-not-proven');
    const finalArtifacts = (result.report?.artifacts || []).filter(
      item => item.delivery === 'final_user_output',
    );
    if (finalArtifacts.length !== profile.final_report.exact_count)
      issues.push(`result:profile:final-report-count:${finalArtifacts.length}`);
    for (const artifact of finalArtifacts) {
      if (artifact.role !== profile.final_report.role)
        issues.push(`result:profile:final-report-role:${artifact.id}`);
      if (artifact.media_type !== profile.final_report.media_type)
        issues.push(`result:profile:final-report-media-type:${artifact.id}`);
      if (!artifact.path.endsWith(profile.final_report.path_extension))
        issues.push(`result:profile:final-report-extension:${artifact.id}`);
    }
    const primaryReports = (result.report?.artifacts || []).filter(
      item => item.role === 'primary_report',
    );
    if (primaryReports.length !== 1)
      issues.push(`result:profile:primary-report-count:${primaryReports.length}`);
    for (const artifact of primaryReports)
      if (artifact.media_type !== 'application/pdf' || !artifact.path.endsWith('.pdf'))
        issues.push(`result:profile:primary-report-not-pdf:${artifact.id}`);
    if (result.report?.publication_validation?.searchable_text?.passed !== true)
      issues.push('result:profile:searchable-pdf-not-proven');
    if (
      result.report?.publication_validation?.composition?.required !== true ||
      result.report?.publication_validation?.composition?.passed !== true
    )
      issues.push('result:profile:composition-not-proven');
  }
  return issues;
}

function usage() {
  console.error(
    'usage: check_job_application_report_profile.mjs --profile <profile.json> [--request <request.json>] [--result <result.json>]',
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const profileIndex = args.indexOf('--profile');
  const requestIndex = args.indexOf('--request');
  const resultIndex = args.indexOf('--result');
  if (profileIndex < 0 || !args[profileIndex + 1]) {
    usage();
    process.exitCode = 2;
  } else {
    const profile = load(path.resolve(args[profileIndex + 1]));
    const request =
      requestIndex >= 0 && args[requestIndex + 1]
        ? load(path.resolve(args[requestIndex + 1]))
        : null;
    const result =
      resultIndex >= 0 && args[resultIndex + 1] ? load(path.resolve(args[resultIndex + 1])) : null;
    const issues = checkJobApplicationReportProfile({ profile, request, result });
    if (issues.length) {
      for (const issue of issues) console.error('- ' + issue);
      process.exitCode = 1;
    } else {
      console.log('OK job-application-report output profile');
    }
  }
}
