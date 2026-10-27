#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  computeDatasetDigest,
  computeValidationSubjectDigest,
  digestFile,
  digestJson,
} from './content_integrity.mjs';
import { validateSchema } from './schema_subset_validator.mjs';

const REQUIRED_PDF_CHECKS = new Set([
  'actual_pdf_bytes',
  'pdf_syntax',
  'all_pages_rendered',
  'text_extraction',
  'no_clipping',
  'link_annotations',
  'metadata',
  'document_language',
  'table_structure',
  'text_contrast',
  'minimum_font_size',
  'numeric_column_alignment',
  'per_listing_observation_time',
  'dataset_fidelity',
]);

const here = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(here, '../../../../..');
const packageExamplesRoot = path.resolve(here, '../examples');

const TRUE_AUDIT_FIELDS = [
  'actualBytesInspected',
  'pdfSyntaxChecked',
  'allPagesRendered',
  'textExtractable',
  'noClipping',
  'linksChecked',
  'metadataChecked',
  'languageChecked',
  'tableStructureChecked',
  'numericColumnsAligned',
  'perListingObservedAtVisible',
  'datasetFidelity',
  'tagsPresent',
];

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const asArray = value => (Array.isArray(value) ? value : []);
const isNumber = value => typeof value === 'number' && Number.isFinite(value);
const isDate = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const unique = values => new Set(values).size === values.length;

function add(findings, condition, code) {
  if (!condition) findings.push(code);
}

function ids(items) {
  return asArray(items).map(item => (isObject(item) ? item.id : undefined));
}

function requiredIds(items) {
  return asArray(items)
    .filter(item => item?.required)
    .map(item => item.id);
}

function validateDimensions(request, findings) {
  for (const key of ['platforms', 'locationTiers', 'queryFamilies', 'categoryFamilies']) {
    const values = asArray(request[key]);
    add(findings, values.length > 0, `request_${key}_empty`);
    add(
      findings,
      values.every(
        item =>
          isObject(item) &&
          typeof item.id === 'string' &&
          typeof item.label === 'string' &&
          typeof item.required === 'boolean',
      ),
      `request_${key}_shape`,
    );
    add(findings, unique(ids(values)), `request_${key}_duplicate_id`);
  }
}

export function validateRequest(request) {
  const findings = validateSchema(request, 'job-listing-report-request.schema.json');
  add(findings, isObject(request), 'request_root');
  if (!isObject(request)) return findings;
  add(findings, request.kind === 'job-listing-report-request/v1', 'request_kind');
  add(findings, request.schemaVersion === 1, 'request_schema_version');
  add(findings, request.status === 'report_only', 'request_status');
  add(findings, request.authorityEffect === 'none', 'request_authority_effect');
  add(findings, isDate(request.asOf), 'request_as_of');
  add(
    findings,
    typeof request.timezone === 'string' && request.timezone.length > 0,
    'request_timezone',
  );
  validateDimensions(request, findings);

  const bands = asArray(request.scheduleBands);
  add(findings, bands.length >= 2, 'request_schedule_bands_empty');
  add(findings, unique(ids(bands)), 'request_schedule_band_duplicate_id');
  const numeric = bands.filter(band => band?.kind === 'numeric');
  const other = bands.filter(band => band?.kind === 'other_in_scope');
  const unknown = bands.filter(band => band?.kind === 'unknown');
  add(findings, numeric.length > 0, 'request_numeric_band_missing');
  add(findings, other.length === 1, 'request_other_in_scope_band');
  add(findings, unknown.length === 1, 'request_unknown_band');
  for (const band of numeric) {
    add(
      findings,
      isNumber(band.minHoursInclusive) &&
        isNumber(band.maxHoursExclusive) &&
        band.maxHoursExclusive > band.minHoursInclusive,
      `request_numeric_band_range:${band.id ?? 'unknown'}`,
    );
  }
  const sorted = [...numeric].sort((a, b) => a.minHoursInclusive - b.minHoursInclusive);
  for (let index = 1; index < sorted.length; index += 1) {
    add(
      findings,
      sorted[index].minHoursInclusive >= sorted[index - 1].maxHoursExclusive,
      `request_numeric_band_overlap:${sorted[index].id}`,
    );
  }
  for (const band of [...other, ...unknown]) {
    add(
      findings,
      band.minHoursInclusive === null && band.maxHoursExclusive === null,
      `request_fallback_band_range:${band.id ?? 'unknown'}`,
    );
  }

  const seeds = asArray(request.seedCandidates);
  add(findings, unique(ids(seeds)), 'request_seed_duplicate_id');
  add(findings, unique(seeds.map(seed => seed?.url)), 'request_seed_duplicate_url');
  add(
    findings,
    seeds.every(seed => typeof seed?.url === 'string' && /^https?:\/\//.test(seed.url)),
    'request_seed_url',
  );
  add(findings, request.freshness?.directStatusRequired === true, 'request_direct_status_required');
  add(
    findings,
    isNumber(request.freshness?.maxObservationAgeHours) &&
      request.freshness.maxObservationAgeHours > 0,
    'request_freshness_window',
  );
  add(
    findings,
    ['bounded_complete', 'selected_snapshot'].includes(request.completenessTarget),
    'request_completeness_target',
  );
  add(
    findings,
    request.output?.canonicalManuscript === 'html' &&
      request.output?.distributionFormat === 'pdf' &&
      request.output?.searchableTextRequired === true,
    'request_output_contract',
  );
  add(
    findings,
    request.privacy?.personalContactRetention === 'forbidden' &&
      request.privacy?.credentialsAllowed === false &&
      request.privacy?.promptBodiesAllowed === false,
    'request_privacy',
  );
  return [...new Set(findings)].sort();
}

export function validateProfile(profile) {
  const findings = validateSchema(profile, 'job-listing-report-publication-profile.schema.json');
  add(findings, isObject(profile), 'profile_root');
  if (!isObject(profile)) return findings;
  add(findings, profile.kind === 'job-listing-report-publication-profile/v1', 'profile_kind');
  add(findings, profile.schemaVersion === 1, 'profile_schema_version');
  add(
    findings,
    profile.status === 'report_only' && profile.authorityEffect === 'none',
    'profile_non_authority',
  );
  add(
    findings,
    profile.canonicalManuscript?.format === 'html' &&
      profile.canonicalManuscript?.semanticHtmlRequired === true &&
      profile.canonicalManuscript?.singleMutableSource === true,
    'profile_canonical_html',
  );
  add(
    findings,
    profile.pdf?.searchableTextRequired === true &&
      profile.pdf?.linksRequired === true &&
      profile.pdf?.tagsRequired === true &&
      profile.pdf?.outlineRequired === true,
    'profile_pdf_requirements',
  );
  const rules = asArray(profile.references);
  add(findings, rules.length > 0 && unique(ids(rules)), 'profile_reference_rules');
  for (const rule of rules) {
    add(
      findings,
      ['principle', 'visual_target', 'accessibility_standard'].includes(rule?.role),
      `profile_reference_role:${rule?.id ?? 'unknown'}`,
    );
    add(
      findings,
      typeof rule?.measurement === 'string' &&
        rule.measurement.length > 0 &&
        typeof rule?.evidenceRef === 'string' &&
        rule.evidenceRef.length > 0,
      `profile_reference_measurement:${rule?.id ?? 'unknown'}`,
    );
    add(
      findings,
      typeof rule?.required === 'boolean' &&
        isNumber(rule?.allowedDeviation) &&
        rule.allowedDeviation >= 0,
      `profile_reference_boundary:${rule?.id ?? 'unknown'}`,
    );
    add(
      findings,
      [
        'minimum_text_contrast',
        'minimum_body_font_pt',
        'minimum_table_font_pt',
        'numeric_columns_aligned',
        'per_listing_observed_at_visible',
      ].includes(rule?.metricId),
      `profile_reference_metric:${rule?.id ?? 'unknown'}`,
    );
    add(
      findings,
      ['at_least', 'equals'].includes(rule?.comparison),
      `profile_reference_comparison:${rule?.id ?? 'unknown'}`,
    );
  }
  const checks = new Set(asArray(profile.validation?.requiredChecks));
  for (const check of REQUIRED_PDF_CHECKS)
    add(findings, checks.has(check), `profile_required_check_missing:${check}`);
  add(
    findings,
    isNumber(profile.validation?.minimumTextContrast) &&
      profile.validation.minimumTextContrast >= 4.5,
    'profile_minimum_contrast',
  );
  add(
    findings,
    isNumber(profile.validation?.minimumBodyFontPt) && profile.validation.minimumBodyFontPt >= 10,
    'profile_minimum_body_font',
  );
  add(
    findings,
    isNumber(profile.validation?.minimumTableFontPt) &&
      profile.validation.minimumTableFontPt >= 9.5,
    'profile_minimum_table_font',
  );
  add(
    findings,
    profile.privacy?.personalContactData === 'forbidden' &&
      profile.privacy?.networkAssets === 'blocked_during_render' &&
      profile.privacy?.runtimeHandles === 'forbidden',
    'profile_privacy',
  );
  return [...new Set(findings)].sort();
}

function cellKey(cell) {
  return [
    cell.platformId,
    cell.locationTierId,
    cell.scheduleBandId,
    cell.queryFamilyId,
    cell.categoryFamilyId,
  ].join('|');
}

function expectedCellKeys(request) {
  const result = [];
  for (const platformId of requiredIds(request.platforms))
    for (const locationTierId of requiredIds(request.locationTiers))
      for (const scheduleBandId of requiredIds(request.scheduleBands))
        for (const queryFamilyId of requiredIds(request.queryFamilies))
          for (const categoryFamilyId of requiredIds(request.categoryFamilies))
            result.push(
              [platformId, locationTierId, scheduleBandId, queryFamilyId, categoryFamilyId].join(
                '|',
              ),
            );
  return result;
}

function matchingBand(request, schedule) {
  const bands = asArray(request.scheduleBands);
  const unknown = bands.find(band => band.kind === 'unknown');
  if (schedule.weeklyHoursStatus === 'unknown') return unknown?.id;
  const min = schedule.weeklyHoursMin;
  const max = schedule.weeklyHoursMax;
  const numeric = bands.find(
    band =>
      band.kind === 'numeric' &&
      isNumber(min) &&
      isNumber(max) &&
      min >= band.minHoursInclusive &&
      max < band.maxHoursExclusive,
  );
  return numeric?.id ?? bands.find(band => band.kind === 'other_in_scope')?.id;
}

function isFresh(observedAt, asOf, maxAgeHours) {
  if (!isDate(observedAt) || !isDate(asOf)) return false;
  const age = Date.parse(asOf) - Date.parse(observedAt);
  return age >= 0 && age <= maxAgeHours * 60 * 60 * 1000;
}

function completeWaiver(waiver, asOf) {
  return (
    isObject(waiver) &&
    ['owner', 'reason', 'userImpact', 'expiresAt'].every(
      key => typeof waiver[key] === 'string' && waiver[key].length > 0,
    ) &&
    isDate(waiver.expiresAt) &&
    isDate(asOf) &&
    Date.parse(waiver.expiresAt) >= Date.parse(asOf)
  );
}

function scanPersonalContact(value) {
  const text = JSON.stringify(value);
  return (
    /\b01[016789][- ]?\d{3,4}[- ]?\d{4}\b/.test(text) ||
    /(?:\+\d{1,3}[ .-]?)?(?:\(\d{2,4}\)[ .-]?|\d{2,4}[ .-])\d{3,4}[ .-]\d{4}(?!\d)/.test(text) ||
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text) ||
    /\b(?:acct|account|user|member)[_:-]?(?=[a-z0-9-]{6,}\b)(?=[a-z0-9-]*\d)[a-z0-9-]{6,}\b/i.test(
      text,
    )
  );
}

function normalizedSourceUrl(raw) {
  try {
    const url = new URL(raw);
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (key === 'share' || key.startsWith('utm_')) url.searchParams.delete(key);
    }
    url.searchParams.sort();
    return url.toString().replace(/\/$/, '');
  } catch {
    return raw;
  }
}

function sameMembers(left, right) {
  return left.length === right.length && left.every(value => right.includes(value));
}

function referenceMetricValue(metricId, audit) {
  return {
    minimum_text_contrast: audit.minimumTextContrast,
    minimum_body_font_pt: audit.minimumBodyFontPt,
    minimum_table_font_pt: audit.minimumTableFontPt,
    numeric_columns_aligned: audit.numericColumnsAligned,
    per_listing_observed_at_visible: audit.perListingObservedAtVisible,
  }[metricId];
}

function referencePasses(rule, result, audit) {
  const actual = referenceMetricValue(rule.metricId, audit);
  if (actual !== result.actual) return false;
  if (rule.comparison === 'at_least') {
    return (
      isNumber(actual) && isNumber(rule.expected) && actual >= rule.expected - rule.allowedDeviation
    );
  }
  if (isNumber(actual) && isNumber(rule.expected)) {
    return Math.abs(actual - rule.expected) <= rule.allowedDeviation;
  }
  return actual === rule.expected;
}

function validateMaterializedArtifacts(bundle, options, findings) {
  if (!options.requireMaterializedArtifacts) return;
  const htmlPath = options.htmlPath && path.resolve(options.htmlPath);
  const pdfPath = options.pdfPath && path.resolve(options.pdfPath);
  const pdfTextPath = options.pdfTextPath && path.resolve(options.pdfTextPath);
  add(findings, Boolean(htmlPath && fs.existsSync(htmlPath)), 'actual_html_file_unbound');
  add(findings, Boolean(pdfPath && fs.existsSync(pdfPath)), 'actual_pdf_file_unbound');
  add(findings, Boolean(pdfTextPath && fs.existsSync(pdfTextPath)), 'actual_pdf_text_file_unbound');
  const expectedCountLabel =
    bundle.coverage?.completenessClaim === 'bounded_complete'
      ? bundle.publicationProfile?.claimLanguage?.boundedCompleteCountLabel
      : bundle.coverage?.completenessClaim === 'selected_snapshot'
        ? bundle.publicationProfile?.claimLanguage?.snapshotCountLabel
        : bundle.publicationProfile?.claimLanguage?.unknownCountLabel;
  if (htmlPath && fs.existsSync(htmlPath)) {
    const stat = fs.statSync(htmlPath);
    const html = stat.isFile() ? fs.readFileSync(htmlPath, 'utf8') : '';
    add(findings, stat.isFile() && html.length > 0, 'actual_html_file_invalid');
    add(
      findings,
      digestFile(htmlPath) === bundle.reportCandidate?.htmlDigest,
      'actual_html_digest',
    );
    add(
      findings,
      typeof expectedCountLabel === 'string' && html.includes(expectedCountLabel),
      'actual_html_count_label',
    );
    for (const limitation of asArray(bundle.settlement?.limitations)) {
      add(findings, html.includes(limitation), 'actual_html_limitation_missing');
    }
    for (const listing of asArray(bundle.listings).filter(item => item?.inclusion === 'included')) {
      add(
        findings,
        html.includes(listing.canonicalUrl),
        `actual_html_listing_link_missing:${listing.id}`,
      );
    }
  }
  if (pdfPath && fs.existsSync(pdfPath)) {
    const stat = fs.statSync(pdfPath);
    const prefix = stat.isFile() ? fs.readFileSync(pdfPath).subarray(0, 5).toString('ascii') : '';
    add(findings, stat.isFile() && prefix === '%PDF-', 'actual_pdf_file_invalid');
    add(findings, digestFile(pdfPath) === bundle.reportCandidate?.pdfDigest, 'actual_pdf_digest');
  }
  if (pdfTextPath && fs.existsSync(pdfTextPath)) {
    const stat = fs.statSync(pdfTextPath);
    const pdfText = stat.isFile() ? fs.readFileSync(pdfTextPath, 'utf8') : '';
    add(findings, stat.isFile() && pdfText.length > 0, 'actual_pdf_text_file_invalid');
    add(
      findings,
      digestFile(pdfTextPath) === bundle.reportCandidate?.pdfTextDigest,
      'actual_pdf_text_digest',
    );
    add(
      findings,
      typeof expectedCountLabel === 'string' && pdfText.includes(expectedCountLabel),
      'actual_pdf_text_count_label',
    );
    for (const listing of asArray(bundle.listings).filter(item => item?.inclusion === 'included')) {
      add(
        findings,
        pdfText.includes(listing.title),
        `actual_pdf_text_listing_missing:${listing.id}`,
      );
    }
    for (const limitation of asArray(bundle.settlement?.limitations)) {
      add(findings, pdfText.includes(limitation), 'actual_pdf_text_limitation_missing');
    }
  }

  const nativeFiles = [
    {
      option: 'pdfValidationReceiptPath',
      code: 'pdf_validation_receipt',
      digest: bundle.reportCandidate?.pdfValidationReceiptDigest,
      kind: 'job-listing-pdf-validation-tool-receipt/v1',
      kindFields: ['kind'],
    },
    {
      option: 'researchResultPath',
      code: 'research_result',
      digest: bundle.researchBinding?.resultDigest,
      kind: 'progressive-knowledge-acquisition/v1',
      kindFields: ['kind', 'schema'],
      checker:
        'artifacts/agent-loop/work/progressive-knowledge-research/scripts/check_progressive_knowledge_acquisition.cjs',
      checkerArgs: [],
    },
    {
      option: 'sourceReviewPath',
      code: 'source_review',
      digest: bundle.researchBinding?.sourceReviewDigest,
      kind: bundle.researchBinding?.sourceReviewKind,
      kindFields: ['kind', 'schema'],
    },
    {
      option: 'reviewArchitecturePath',
      code: 'review_architecture',
      digest: bundle.reviewBinding?.architectureDigest,
      kind: 'agent-review-architecture/v1',
      kindFields: ['kind'],
      checker:
        'artifacts/agent-loop/assessment/agent-review/scripts/check_agent_review_architecture.cjs',
      checkerArgs: ['--strict'],
    },
    {
      option: 'reviewResultPath',
      code: 'review_result',
      digest: bundle.reviewBinding?.reviewResultDigest,
      kind: bundle.reviewBinding?.reviewResultKind,
      kindFields: ['kind', 'schema'],
    },
  ];
  for (const native of nativeFiles) {
    const filePath = options[native.option] && path.resolve(options[native.option]);
    add(findings, Boolean(filePath && fs.existsSync(filePath)), `${native.code}_file_unbound`);
    if (!filePath || !fs.existsSync(filePath)) continue;
    const stat = fs.statSync(filePath);
    add(findings, stat.isFile(), `${native.code}_file_invalid`);
    if (!stat.isFile()) continue;
    add(findings, digestFile(filePath) === native.digest, `${native.code}_digest`);
    let record;
    try {
      record = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch {
      findings.push(`${native.code}_json`);
      continue;
    }
    add(
      findings,
      native.kindFields.some(field => record?.[field] === native.kind),
      `${native.code}_kind`,
    );
    if (native.checker) {
      const checked = spawnSync(
        process.execPath,
        [path.join(repositoryRoot, native.checker), ...native.checkerArgs, filePath],
        { cwd: repositoryRoot, encoding: 'utf8' },
      );
      add(findings, checked.status === 0, `${native.code}_native_check`);
    }
    if (native.code === 'review_architecture') {
      add(
        findings,
        record?.selection?.reviewMode === 'single_independent_reviewer' &&
          record?.subject?.candidateDigest === `sha256:${bundle.reportCandidate?.pdfDigest}` &&
          record?.subject?.evidenceBundleDigest === `sha256:${bundle.validation?.auditDigest}` &&
          record?.subject?.candidateOwnerRef === bundle.reviewBinding?.candidateOwner &&
          asArray(record?.reviewContract?.reviewerBindings).length === 1 &&
          record.reviewContract.reviewerBindings[0]?.reviewerOwnerRef ===
            bundle.reviewBinding?.reviewerOwner,
        'review_architecture_subject_binding',
      );
    }
    if (native.code === 'pdf_validation_receipt') {
      findings.push(
        ...validateSchema(record, 'job-listing-pdf-validation-tool-receipt.schema.json'),
      );
      const renderedPages = asArray(record?.renderedPages);
      add(
        findings,
        record?.sourcePdfRef === bundle.reportCandidate?.pdfRef &&
          record?.sourcePdfDigest === bundle.reportCandidate?.pdfDigest &&
          record?.extractedTextRef === bundle.reportCandidate?.pdfTextRef &&
          record?.extractedTextDigest === bundle.reportCandidate?.pdfTextDigest &&
          record?.pageCount === bundle.validation?.actualPdfAudit?.pageCount &&
          renderedPages.length === record?.pageCount &&
          unique(renderedPages.map(page => page?.pageNumber)) &&
          renderedPages.every((page, index) => page?.pageNumber === index + 1) &&
          record?.syntaxValid === true &&
          record?.textExtractionSucceeded === true &&
          record?.allPagesRendered === true,
        'pdf_validation_receipt_subject_binding',
      );
    }
    if (native.code === 'research_result') {
      add(
        findings,
        record?.objective?.requirementRef === bundle.researchBinding?.objectiveRequirementRef &&
          record?.objective?.consumerRef === bundle.researchBinding?.objectiveConsumerRef &&
          record?.termination?.status === bundle.researchBinding?.terminalStatus &&
          record?.termination?.recommendation === bundle.researchBinding?.terminalRecommendation &&
          asArray(record?.termination?.unresolvedGapRefs).length === 0 &&
          asArray(record?.competencyQuestions).every(
            question => question?.coverage === 'covered',
          ) &&
          asArray(record?.researchTasks).every(task => task?.status === 'completed'),
        'research_result_terminal_binding',
      );
    }
    if (native.code === 'source_review') {
      findings.push(...validateSchema(record, 'job-listing-source-evidence-review.schema.json'));
      add(
        findings,
        record?.subjectResearchDigest === bundle.researchBinding?.resultDigest &&
          record?.researchOwner === bundle.researchBinding?.researchOwner &&
          record?.reviewerOwner === bundle.researchBinding?.sourceReviewerOwner &&
          record?.verdict === bundle.researchBinding?.sourceReviewVerdict,
        'source_review_subject_binding',
      );
    }
    if (native.code === 'review_result') {
      findings.push(...validateSchema(record, 'job-listing-report-independent-review.schema.json'));
      add(
        findings,
        record?.subjectCandidateDigest === bundle.reportCandidate?.pdfDigest &&
          record?.subjectValidationDigest === bundle.validation?.auditDigest &&
          record?.verdict === bundle.reviewBinding?.verdict &&
          record?.reviewerOwner === bundle.reviewBinding?.reviewerOwner &&
          record?.candidateOwner === bundle.reviewBinding?.candidateOwner,
        'review_result_subject_binding',
      );
      add(
        findings,
        record?.verdict !== 'pass' ||
          asArray(record?.findings).every(finding => finding?.disposition !== 'open'),
        'review_result_verdict_consistency',
      );
    }
  }
}

export function validateRunBundle(bundle, options = {}) {
  const runtimeOptions = {
    ...options,
    requireMaterializedArtifacts: options.syntheticFixture !== true,
  };
  const findings = validateSchema(bundle, 'job-listing-report-run-bundle.schema.json');
  add(findings, isObject(bundle), 'run_root');
  if (!isObject(bundle)) return findings;
  add(findings, bundle.kind === 'job-listing-research-report-run/v1', 'run_kind');
  add(findings, bundle.schemaVersion === 1, 'run_schema_version');
  add(
    findings,
    bundle.status === 'report_only' &&
      bundle.authorityEffect === 'none' &&
      bundle.acceptedAsEvidence === false,
    'run_non_authority',
  );
  findings.push(...validateRequest(bundle.request), ...validateProfile(bundle.publicationProfile));
  const request = bundle.request ?? {};
  const profile = bundle.publicationProfile ?? {};
  add(findings, !scanPersonalContact(bundle), 'run_personal_contact_data');
  add(
    findings,
    bundle.reportCandidate?.requestDigest === digestJson(request),
    'report_request_digest',
  );
  add(
    findings,
    bundle.reportCandidate?.profileDigest === digestJson(profile),
    'report_profile_digest',
  );
  if (runtimeOptions.expectedRequestDigest)
    add(
      findings,
      bundle.reportCandidate?.requestDigest === runtimeOptions.expectedRequestDigest,
      'expected_request_digest',
    );
  if (runtimeOptions.expectedProfileDigest)
    add(
      findings,
      bundle.reportCandidate?.profileDigest === runtimeOptions.expectedProfileDigest,
      'expected_profile_digest',
    );
  if (runtimeOptions.requireMaterializedArtifacts) {
    add(findings, Boolean(runtimeOptions.expectedRequestDigest), 'expected_request_digest_unbound');
    add(findings, Boolean(runtimeOptions.expectedProfileDigest), 'expected_profile_digest_unbound');
  }

  const cells = asArray(bundle.coverage?.cells);
  const cellKeys = cells.map(cellKey);
  const platformIds = new Set(ids(request.platforms));
  const locationIds = new Set(ids(request.locationTiers));
  const bandIds = new Set(ids(request.scheduleBands));
  const queryIds = new Set(ids(request.queryFamilies));
  const categoryIds = new Set(ids(request.categoryFamilies));
  add(findings, unique(cellKeys), 'coverage_duplicate_cell');
  for (const key of expectedCellKeys(request))
    add(findings, cellKeys.includes(key), `coverage_cell_missing:${key}`);
  for (const cell of cells) {
    add(findings, platformIds.has(cell?.platformId), `coverage_platform:${cellKey(cell)}`);
    add(findings, locationIds.has(cell?.locationTierId), `coverage_location:${cellKey(cell)}`);
    add(findings, bandIds.has(cell?.scheduleBandId), `coverage_schedule_band:${cellKey(cell)}`);
    add(findings, queryIds.has(cell?.queryFamilyId), `coverage_query_family:${cellKey(cell)}`);
    add(
      findings,
      categoryIds.has(cell?.categoryFamilyId),
      `coverage_category_family:${cellKey(cell)}`,
    );
    add(
      findings,
      ['searched', 'unsupported', 'blocked', 'not_applicable'].includes(cell?.state),
      `coverage_cell_state:${cellKey(cell)}`,
    );
    add(
      findings,
      isDate(cell?.observedAt) && typeof cell?.evidenceRef === 'string',
      `coverage_cell_evidence:${cellKey(cell)}`,
    );
    if (cell?.state === 'not_applicable') {
      add(
        findings,
        typeof cell?.reason === 'string' && cell.reason.length > 0,
        `coverage_not_applicable_reason:${cellKey(cell)}`,
      );
    }
  }

  const seeds = asArray(request.seedCandidates);
  const dispositions = asArray(bundle.coverage?.seedDispositions);
  for (const seed of seeds) {
    const matching = dispositions.filter(
      item => item?.seedId === seed.id && item?.url === seed.url,
    );
    add(findings, matching.length === 1, `seed_disposition_missing_or_duplicate:${seed.id}`);
  }
  for (const disposition of dispositions) {
    add(
      findings,
      [
        'included',
        'closed',
        'outside_location',
        'outside_schedule',
        'duplicate',
        'source_unavailable',
        'insufficient_evidence',
      ].includes(disposition?.disposition),
      `seed_disposition_invalid:${disposition?.seedId ?? 'unknown'}`,
    );
    add(
      findings,
      isDate(disposition?.observedAt) &&
        typeof disposition?.reason === 'string' &&
        disposition.reason.length > 0,
      `seed_disposition_evidence:${disposition?.seedId ?? 'unknown'}`,
    );
    if (disposition?.disposition === 'included') {
      add(
        findings,
        typeof disposition.listingId === 'string' && disposition.listingId.length > 0,
        `seed_included_listing_missing:${disposition?.seedId ?? 'unknown'}`,
      );
    }
  }

  const recall = asArray(bundle.coverage?.recallPasses);
  add(
    findings,
    recall.some(pass => pass?.independentMethod === true),
    'recall_independent_pass_missing',
  );
  add(
    findings,
    recall.every(
      pass =>
        Number.isInteger(pass?.newEligibleCount) &&
        pass.newEligibleCount >= 0 &&
        isDate(pass?.observedAt) &&
        typeof pass?.evidenceRef === 'string' &&
        /^[0-9a-f]{64}$/.test(pass?.methodFingerprint ?? '') &&
        pass?.primaryMethodFingerprint === bundle.coverage?.primaryDiscoveryFingerprint &&
        pass?.methodFingerprint !== pass?.primaryMethodFingerprint &&
        [
          'query_family',
          'category',
          'ordering',
          'direct_platform_browse',
          'other_documented',
        ].includes(pass?.differenceClass),
    ),
    'recall_pass_shape',
  );

  const listings = asArray(bundle.listings);
  add(findings, unique(ids(listings)), 'listing_duplicate_id');
  const listingById = new Map(listings.map(listing => [listing.id, listing]));
  for (const listing of listings) {
    add(
      findings,
      typeof listing?.canonicalUrl === 'string' && /^https?:\/\//.test(listing.canonicalUrl),
      `listing_url:${listing?.id ?? 'unknown'}`,
    );
    add(
      findings,
      platformIds.has(listing?.sourcePlatformId),
      `listing_platform:${listing?.id ?? 'unknown'}`,
    );
    add(
      findings,
      locationIds.has(listing?.location?.tierId),
      `listing_location:${listing?.id ?? 'unknown'}`,
    );
    add(
      findings,
      bandIds.has(listing?.schedule?.bandId),
      `listing_band:${listing?.id ?? 'unknown'}`,
    );
    add(
      findings,
      listing?.schedule?.bandId === matchingBand(request, listing?.schedule ?? {}),
      `listing_band_assignment:${listing?.id ?? 'unknown'}`,
    );
    if (listing?.schedule?.weeklyHoursStatus === 'unknown') {
      add(
        findings,
        listing.schedule.weeklyHoursMin === null && listing.schedule.weeklyHoursMax === null,
        `listing_unknown_hours:${listing.id}`,
      );
    } else {
      add(
        findings,
        isNumber(listing?.schedule?.weeklyHoursMin) &&
          isNumber(listing?.schedule?.weeklyHoursMax) &&
          listing.schedule.weeklyHoursMax >= listing.schedule.weeklyHoursMin,
        `listing_known_hours:${listing?.id ?? 'unknown'}`,
      );
      if (listing?.schedule?.weeklyHoursStatus === 'exact') {
        add(
          findings,
          listing.schedule.weeklyHoursMin === listing.schedule.weeklyHoursMax,
          `listing_exact_hours_mismatch:${listing?.id ?? 'unknown'}`,
        );
      }
    }
    if (listing?.durationKind === 'short_term' && listing?.inclusion === 'included') {
      add(
        findings,
        request.shortTermException === true,
        `listing_short_term_not_allowed:${listing.id}`,
      );
    }
    if (listing?.inclusion === 'included') {
      add(findings, listing.sourceStatus === 'open', `included_listing_not_open:${listing.id}`);
      add(
        findings,
        ['direct_page', 'platform_api'].includes(listing.statusEvidence),
        `included_listing_indirect_status:${listing.id}`,
      );
      add(
        findings,
        typeof listing.statusCue === 'string' &&
          listing.statusCue.length > 0 &&
          typeof listing.statusEvidenceRef === 'string' &&
          listing.statusEvidenceRef.length > 0 &&
          /^[0-9a-f]{64}$/.test(listing.sourceSnapshotDigest ?? '') &&
          ['none', 'resolved'].includes(listing.statusConflict),
        `included_listing_status_receipt:${listing.id}`,
      );
      add(
        findings,
        isFresh(listing.observedAt, request.asOf, request.freshness?.maxObservationAgeHours),
        `included_listing_stale:${listing.id}`,
      );
      add(
        findings,
        listing.exclusionReason === null,
        `included_listing_exclusion_reason:${listing.id}`,
      );
    }
    add(
      findings,
      listingById.has(listing?.canonicalListingId),
      `listing_canonical_identity:${listing?.id ?? 'unknown'}`,
    );
  }
  for (const disposition of dispositions.filter(item => item?.disposition === 'included')) {
    const listing = listingById.get(disposition.listingId);
    add(
      findings,
      listing?.inclusion === 'included',
      `seed_included_listing_mismatch:${disposition.seedId}`,
    );
    add(
      findings,
      normalizedSourceUrl(listing?.canonicalUrl) === normalizedSourceUrl(disposition.url),
      `seed_included_url_mismatch:${disposition.seedId}`,
    );
  }

  const includedIds = asArray(bundle.dataset?.includedListingIds);
  const uncertainIds = asArray(bundle.dataset?.uncertainListingIds);
  const representedIncludedIds = listings
    .filter(listing => listing?.inclusion === 'included')
    .map(listing => listing.id);
  const representedUncertainIds = listings
    .filter(listing => listing?.inclusion === 'uncertain')
    .map(listing => listing.id);
  add(findings, unique(includedIds) && unique(uncertainIds), 'dataset_duplicate_id');
  for (const id of includedIds)
    add(findings, listingById.get(id)?.inclusion === 'included', `dataset_included_mismatch:${id}`);
  for (const id of uncertainIds)
    add(
      findings,
      listingById.get(id)?.inclusion === 'uncertain',
      `dataset_uncertain_mismatch:${id}`,
    );
  add(
    findings,
    sameMembers(includedIds, representedIncludedIds),
    'dataset_included_set_incomplete',
  );
  add(
    findings,
    sameMembers(uncertainIds, representedUncertainIds),
    'dataset_uncertain_set_incomplete',
  );
  add(
    findings,
    isDate(bundle.dataset?.frozenAt) && /^[0-9a-f]{64}$/.test(bundle.dataset?.digest ?? ''),
    'dataset_freeze',
  );
  add(findings, bundle.dataset?.digest === computeDatasetDigest(bundle), 'dataset_content_digest');
  add(
    findings,
    bundle.reportCandidate?.datasetDigest === bundle.dataset?.digest,
    'report_dataset_digest',
  );
  add(
    findings,
    typeof bundle.reportCandidate?.canonicalHtmlRef === 'string' &&
      bundle.reportCandidate.canonicalHtmlRef.length > 0 &&
      typeof bundle.reportCandidate?.pdfRef === 'string' &&
      bundle.reportCandidate.pdfRef.length > 0 &&
      /^[0-9a-f]{64}$/.test(bundle.reportCandidate?.htmlDigest ?? '') &&
      /^[0-9a-f]{64}$/.test(bundle.reportCandidate?.pdfDigest ?? '') &&
      typeof bundle.reportCandidate?.pdfTextRef === 'string' &&
      bundle.reportCandidate.pdfTextRef.length > 0 &&
      /^[0-9a-f]{64}$/.test(bundle.reportCandidate?.pdfTextDigest ?? '') &&
      typeof bundle.reportCandidate?.pdfValidationReceiptRef === 'string' &&
      bundle.reportCandidate.pdfValidationReceiptRef.length > 0 &&
      /^[0-9a-f]{64}$/.test(bundle.reportCandidate?.pdfValidationReceiptDigest ?? ''),
    'report_candidate_identity',
  );
  add(findings, bundle.reportCandidate?.semanticEditDuringRender === false, 'report_semantic_edit');
  add(
    findings,
    bundle.validation?.candidatePdfDigest === bundle.reportCandidate?.pdfDigest,
    'validation_pdf_digest',
  );
  add(
    findings,
    bundle.validation?.auditDigest === computeValidationSubjectDigest(bundle),
    'validation_audit_digest',
  );

  const researchBinding = bundle.researchBinding ?? {};
  add(
    findings,
    researchBinding.outputKind === 'progressive-knowledge-acquisition/v1' &&
      researchBinding.objectiveRequirementRef ===
        'requirement:work:produce-job-listing-research-report' &&
      researchBinding.objectiveConsumerRef === 'consumer:job-listing-report-owner' &&
      researchBinding.requestDigest === bundle.reportCandidate?.requestDigest &&
      researchBinding.sourceReviewKind === 'source-evidence-review-report/v1' &&
      researchBinding.status === 'passed' &&
      /^[0-9a-f]{64}$/.test(researchBinding.resultDigest ?? '') &&
      /^[0-9a-f]{64}$/.test(researchBinding.sourceReviewDigest ?? '') &&
      researchBinding.sourceReviewSubjectDigest === researchBinding.resultDigest &&
      researchBinding.sourceReviewIndependent === true &&
      researchBinding.sourceReviewerOwner !== researchBinding.researchOwner &&
      researchBinding.sourceReviewVerdict === 'pass' &&
      researchBinding.terminalStatus === 'sufficient' &&
      researchBinding.terminalRecommendation === 'continue',
    'progressive_research_binding',
  );
  const reviewBinding = bundle.reviewBinding ?? {};
  add(
    findings,
    reviewBinding.mode === 'single_independent_reviewer' &&
      reviewBinding.reviewResultKind === 'job-listing-report-independent-review/v1' &&
      reviewBinding.independent === true &&
      reviewBinding.reviewerOwner !== reviewBinding.candidateOwner &&
      reviewBinding.subjectCandidateDigest === bundle.reportCandidate?.pdfDigest &&
      reviewBinding.subjectValidationDigest === bundle.validation?.auditDigest &&
      reviewBinding.verdict === 'pass' &&
      /^[0-9a-f]{64}$/.test(reviewBinding.architectureDigest ?? '') &&
      /^[0-9a-f]{64}$/.test(reviewBinding.reviewResultDigest ?? ''),
    'agent_review_binding',
  );

  const correction = bundle.correction ?? {};
  add(
    findings,
    Number.isInteger(correction.attempt) && correction.attempt >= 0 && correction.attempt <= 2,
    'correction_attempt',
  );
  if (correction.attempt === 0) {
    add(
      findings,
      correction.predecessorCandidateDigest === null &&
        correction.predecessorFailureFingerprint === null &&
        asArray(correction.changedInputs).length === 0,
      'correction_initial_shape',
    );
  } else if (Number.isInteger(correction.attempt)) {
    add(
      findings,
      /^[0-9a-f]{64}$/.test(correction.predecessorCandidateDigest ?? '') &&
        /^[0-9a-f]{64}$/.test(correction.predecessorFailureFingerprint ?? '') &&
        asArray(correction.changedInputs).length > 0,
      'correction_retry_shape',
    );
  }
  add(
    findings,
    correction.currentFailureFingerprint === null ||
      /^[0-9a-f]{64}$/.test(correction.currentFailureFingerprint ?? ''),
    'correction_current_failure_fingerprint',
  );
  if (
    correction.currentFailureFingerprint &&
    correction.currentFailureFingerprint === correction.predecessorFailureFingerprint
  ) {
    add(
      findings,
      ['held', 'rejected'].includes(bundle.settlement?.disposition),
      'unchanged_failure_not_stopped',
    );
  }

  validateMaterializedArtifacts(bundle, runtimeOptions, findings);

  const audit = bundle.validation?.actualPdfAudit ?? {};
  add(
    findings,
    audit.pdfValidationReceiptDigest === bundle.reportCandidate?.pdfValidationReceiptDigest,
    'pdf_validation_receipt_digest_binding',
  );
  const referenceResults = asArray(bundle.validation?.referenceResults);
  add(
    findings,
    unique(referenceResults.map(result => result?.ruleId)),
    'reference_result_duplicate',
  );
  const resultByRule = new Map(referenceResults.map(result => [result.ruleId, result]));
  let requiredReferenceFailure = false;
  for (const rule of asArray(profile.references)) {
    const result = resultByRule.get(rule.id);
    add(findings, Boolean(result), `reference_result_missing:${rule.id}`);
    if (!result) {
      if (rule.required) requiredReferenceFailure = true;
      continue;
    }
    const measuredPass = referencePasses(rule, result, audit);
    const allowed =
      (result.status === 'pass' && measuredPass) ||
      (result.status === 'waived' && completeWaiver(result.waiver, request.asOf));
    if (rule.required && !allowed) {
      findings.push(`required_reference_failed:${rule.id}`);
      requiredReferenceFailure = true;
    }
    if (result.status === 'pass')
      add(findings, measuredPass, `reference_result_measurement:${rule.id}`);
    if (result.status === 'waived')
      add(
        findings,
        completeWaiver(result.waiver, request.asOf),
        `reference_waiver_incomplete_or_expired:${rule.id}`,
      );
  }

  for (const field of TRUE_AUDIT_FIELDS) add(findings, audit[field] === true, `pdf_${field}`);
  add(
    findings,
    Number.isInteger(audit.pageCount) &&
      audit.pageCount > 0 &&
      audit.renderedPageCount === audit.pageCount,
    'pdf_page_count_receipt',
  );
  add(
    findings,
    ['pdfSyntaxEvidenceRef', 'textExtractionEvidenceRef', 'pageRenderEvidenceRef'].every(
      field => typeof audit[field] === 'string' && audit[field].length > 0,
    ),
    'pdf_tool_evidence_refs',
  );
  add(
    findings,
    isNumber(audit.minimumTextContrast) &&
      audit.minimumTextContrast >= profile.validation?.minimumTextContrast,
    'pdf_contrast',
  );
  add(
    findings,
    isNumber(audit.minimumBodyFontPt) &&
      audit.minimumBodyFontPt >= profile.validation?.minimumBodyFontPt,
    'pdf_body_font',
  );
  add(
    findings,
    isNumber(audit.minimumTableFontPt) &&
      audit.minimumTableFontPt >= profile.validation?.minimumTableFontPt,
    'pdf_table_font',
  );
  if (profile.pdf?.pdfUaRequired) add(findings, audit.pdfUaStatus === 'passed', 'pdf_ua_required');
  add(
    findings,
    ['not_evaluated', 'partial', 'passed', 'failed'].includes(audit.pdfUaStatus),
    'pdf_ua_status',
  );
  if (audit.pdfUaStatus !== 'passed') {
    add(
      findings,
      asArray(bundle.validation?.limitations).some(item => /PDF\/?UA/i.test(item)),
      'pdf_ua_limitation_missing',
    );
  }
  add(findings, bundle.validation?.validatorIndependent === true, 'validation_independence');

  const claim = bundle.coverage?.completenessClaim;
  add(
    findings,
    ['bounded_complete', 'selected_snapshot', 'unknown'].includes(claim),
    'completeness_claim',
  );
  add(findings, claim === bundle.settlement?.completenessClaim, 'completeness_claim_mismatch');
  const claimRank = { unknown: 0, selected_snapshot: 1, bounded_complete: 2 };
  add(
    findings,
    claimRank[claim] <= claimRank[request.completenessTarget],
    'completeness_exceeds_request_target',
  );
  const lastIndependent = [...recall].reverse().find(pass => pass?.independentMethod === true);
  if (claim === 'bounded_complete') {
    add(
      findings,
      cells.every(cell => ['searched', 'not_applicable'].includes(cell.state)),
      'bounded_complete_coverage',
    );
    add(
      findings,
      Boolean(lastIndependent) &&
        lastIndependent.newEligibleCount === 0 &&
        asArray(lastIndependent.unresolvedCells).length === 0,
      'bounded_complete_recall',
    );
    add(
      findings,
      dispositions.every(
        item => !['source_unavailable', 'insufficient_evidence'].includes(item.disposition),
      ),
      'bounded_complete_seed_evidence',
    );
    const requiredDimensionValues = [
      ['platformId', requiredIds(request.platforms)],
      ['locationTierId', requiredIds(request.locationTiers)],
      ['scheduleBandId', requiredIds(request.scheduleBands)],
      ['queryFamilyId', requiredIds(request.queryFamilies)],
      ['categoryFamilyId', requiredIds(request.categoryFamilies)],
    ];
    for (const [field, values] of requiredDimensionValues) {
      for (const value of values) {
        add(
          findings,
          cells.some(cell => cell?.[field] === value && cell?.state === 'searched'),
          `bounded_complete_dimension_unsearched:${field}:${value}`,
        );
      }
    }
  } else {
    add(
      findings,
      bundle.settlement?.countLabel !== 'absolute_total',
      'absolute_count_claim_without_bounded_completeness',
    );
    add(
      findings,
      asArray(bundle.settlement?.limitations).length > 0,
      'snapshot_limitation_missing',
    );
  }

  const preCompletionFindings = findings.length;
  if (bundle.settlement?.disposition === 'complete') {
    add(findings, claim !== 'unknown', 'complete_with_unknown_completeness');
    add(
      findings,
      bundle.validation?.verdict === 'pass' &&
        bundle.settlement?.validationDisposition === 'passed',
      'complete_without_validation_pass',
    );
    add(findings, !requiredReferenceFailure, 'complete_with_reference_failure');
    add(findings, preCompletionFindings === 0, 'complete_with_mandatory_findings');
  }

  return [...new Set(findings)].sort();
}

function usage() {
  console.error(
    'usage: node check_job_listing_report.mjs --record-kind request|profile|run <input.json> [--html report.html --pdf report.pdf --pdf-text report.pdf.txt --pdf-validation-receipt receipt.json --research-result result.json --source-review review.json --review-architecture architecture.json --review-result result.json --expected-request-digest DIGEST --expected-profile-digest DIGEST] [--synthetic-fixture] [--json]',
  );
}

function main(argv) {
  const optionValue = name => {
    const index = argv.indexOf(name);
    return index >= 0 ? argv[index + 1] : null;
  };
  const valueOptions = new Set([
    '--record-kind',
    '--html',
    '--pdf',
    '--pdf-text',
    '--pdf-validation-receipt',
    '--research-result',
    '--source-review',
    '--review-architecture',
    '--review-result',
    '--expected-request-digest',
    '--expected-profile-digest',
  ]);
  const consumed = new Set();
  argv.forEach((value, index) => {
    if (valueOptions.has(value)) {
      consumed.add(index);
      consumed.add(index + 1);
    }
  });
  const recordKind = optionValue('--record-kind');
  const input = argv.find((value, index) => !consumed.has(index) && !value.startsWith('--'));
  const jsonOutput = argv.includes('--json');
  if (!recordKind || !input || !['request', 'profile', 'run'].includes(recordKind)) {
    usage();
    return 2;
  }
  let record;
  try {
    record = JSON.parse(fs.readFileSync(path.resolve(input), 'utf8'));
  } catch (error) {
    const result = {
      valid: false,
      findings: [`input_error:${error.message}`],
      authorityEffect: 'none',
    };
    console.log(jsonOutput ? JSON.stringify(result, null, 2) : `ERROR ${result.findings[0]}`);
    return 1;
  }
  let findings;
  if (recordKind === 'run') {
    const syntheticFixture = argv.includes('--synthetic-fixture');
    const inputPath = path.resolve(input);
    let syntheticFixtureAdmitted = false;
    if (syntheticFixture) {
      const examplesRealPath = fs.realpathSync(packageExamplesRoot);
      const inputRealPath = fs.realpathSync(inputPath);
      const relative = path.relative(examplesRealPath, inputRealPath);
      syntheticFixtureAdmitted =
        relative.length > 0 && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
    }
    if (syntheticFixture && !syntheticFixtureAdmitted) {
      findings = ['synthetic_fixture_outside_package_examples'];
    } else {
      findings = validateRunBundle(record, {
        syntheticFixture,
        htmlPath: optionValue('--html'),
        pdfPath: optionValue('--pdf'),
        pdfTextPath: optionValue('--pdf-text'),
        pdfValidationReceiptPath: optionValue('--pdf-validation-receipt'),
        researchResultPath: optionValue('--research-result'),
        sourceReviewPath: optionValue('--source-review'),
        reviewArchitecturePath: optionValue('--review-architecture'),
        reviewResultPath: optionValue('--review-result'),
        expectedRequestDigest: optionValue('--expected-request-digest'),
        expectedProfileDigest: optionValue('--expected-profile-digest'),
      });
    }
  } else {
    const validator = { request: validateRequest, profile: validateProfile }[recordKind];
    findings = validator(record);
  }
  const result = {
    valid: findings.length === 0,
    findings,
    authorityEffect: 'none',
    acceptedAsEvidence: false,
  };
  if (jsonOutput) console.log(JSON.stringify(result, null, 2));
  else if (findings.length) findings.forEach(finding => console.log(`ERROR ${finding}`));
  else console.log(`OK ${recordKind}`);
  return findings.length ? 1 : 0;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) process.exitCode = main(process.argv.slice(2));
