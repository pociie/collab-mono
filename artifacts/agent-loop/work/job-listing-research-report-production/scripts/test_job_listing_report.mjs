#!/usr/bin/env node

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import {
  validateProfile,
  validateRequest,
  validateRunBundle,
} from './check_job_listing_report.mjs';
import { validateSchema } from './schema_subset_validator.mjs';
import { computeValidationSubjectDigest, digestFile, digestJson } from './content_integrity.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const repositoryRoot = path.resolve(root, '../../../../');
const require = createRequire(import.meta.url);
const read = relative => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));
const clone = value => JSON.parse(JSON.stringify(value));
const expectFinding = (record, code, options = { syntheticFixture: true }) =>
  assert(
    validateRunBundle(record, options).some(
      finding => finding === code || finding.startsWith(`${code}:`),
    ),
    `expected ${code}`,
  );

const request = read('examples/job-listing-report-request.example.json');
const profile = read('profiles/public-job-listing-pdf.profile.json');
const run = read('examples/job-listing-report-run.example.json');
const independentReview = read('examples/job-listing-report-independent-review.example.json');
const pdfValidationReceipt = read('examples/job-listing-pdf-validation-tool-receipt.example.json');
const sourceReview = read('examples/job-listing-source-evidence-review.example.json');

assert.deepEqual(validateRequest(request), []);
assert.deepEqual(validateProfile(profile), []);
assert.deepEqual(run.request, request);
assert.deepEqual(run.publicationProfile, profile);
assert.deepEqual(validateRunBundle(run, { syntheticFixture: true }), []);
assert.deepEqual(
  validateSchema(independentReview, 'job-listing-report-independent-review.schema.json'),
  [],
);
assert.deepEqual(
  validateSchema(sourceReview, 'job-listing-source-evidence-review.schema.json'),
  [],
);
assert.deepEqual(
  validateSchema(pdfValidationReceipt, 'job-listing-pdf-validation-tool-receipt.schema.json'),
  [],
);

const missingRequiredRequestFields = clone(request);
delete missingRequiredRequestFields.requestId;
delete missingRequiredRequestFields.requestRevision;
delete missingRequiredRequestFields.language;
missingRequiredRequestFields.unexpected = true;
const requestSchemaFindings = validateRequest(missingRequiredRequestFields);
assert(requestSchemaFindings.some(item => item === 'schema:$/requestId:required'));
assert(requestSchemaFindings.some(item => item === 'schema:$/unexpected:additional'));

const invalidTerminalEnums = clone(run);
invalidTerminalEnums.settlement.disposition = 'nonsense';
invalidTerminalEnums.validation.verdict = 'nonsense';
expectFinding(invalidTerminalEnums, 'schema:$/settlement/disposition:enum');
expectFinding(invalidTerminalEnums, 'schema:$/validation/verdict:enum');

const missingSeed = clone(run);
missingSeed.coverage.seedDispositions = [];
expectFinding(missingSeed, 'seed_disposition_missing_or_duplicate');

const mismatchedSeed = clone(run);
mismatchedSeed.coverage.seedDispositions[0].listingId = 'listing:missing';
expectFinding(mismatchedSeed, 'seed_included_listing_mismatch');

const mismatchedSeedUrl = clone(run);
mismatchedSeedUrl.coverage.seedDispositions[0].listingId = 'listing:weekend-event-helper';
expectFinding(mismatchedSeedUrl, 'seed_included_url_mismatch');

const missingCoverage = clone(run);
missingCoverage.coverage.cells.pop();
expectFinding(missingCoverage, 'coverage_cell_missing');

const invalidCoverageDimension = clone(run);
invalidCoverageDimension.coverage.cells[0].platformId = 'platform:undeclared';
expectFinding(invalidCoverageDimension, 'coverage_platform');

const overstatedCount = clone(run);
overstatedCount.settlement.countLabel = 'absolute_total';
expectFinding(overstatedCount, 'absolute_count_claim_without_bounded_completeness');

const staleListing = clone(run);
staleListing.listings[0].observedAt = '2026-01-10T09:00:00+09:00';
expectFinding(staleListing, 'included_listing_stale');

const indirectStatus = clone(run);
indirectStatus.listings[0].statusEvidence = 'search_snippet';
expectFinding(indirectStatus, 'included_listing_indirect_status');

const missingRecall = clone(run);
missingRecall.coverage.recallPasses = [];
expectFinding(missingRecall, 'recall_independent_pass_missing');

const sameRecallMethod = clone(run);
sameRecallMethod.coverage.recallPasses[0].methodFingerprint =
  sameRecallMethod.coverage.primaryDiscoveryFingerprint;
expectFinding(sameRecallMethod, 'recall_pass_shape');

const lowContrast = clone(run);
lowContrast.validation.actualPdfAudit.minimumTextContrast = 4.4;
expectFinding(lowContrast, 'pdf_contrast');

const smallTableText = clone(run);
smallTableText.validation.actualPdfAudit.minimumTableFontPt = 9;
expectFinding(smallTableText, 'pdf_table_font');

const leftAlignedNumbers = clone(run);
leftAlignedNumbers.validation.actualPdfAudit.numericColumnsAligned = false;
expectFinding(leftAlignedNumbers, 'pdf_numericColumnsAligned');

const missingPerRowTime = clone(run);
missingPerRowTime.validation.actualPdfAudit.perListingObservedAtVisible = false;
expectFinding(missingPerRowTime, 'pdf_perListingObservedAtVisible');

const unknownHoursInNumericBand = clone(run);
unknownHoursInNumericBand.listings[0].schedule.weeklyHoursStatus = 'unknown';
unknownHoursInNumericBand.listings[0].schedule.weeklyHoursMin = null;
unknownHoursInNumericBand.listings[0].schedule.weeklyHoursMax = null;
expectFinding(unknownHoursInNumericBand, 'listing_band_assignment');

const exactHoursMismatch = clone(run);
exactHoursMismatch.listings[0].schedule.weeklyHoursMax = 13;
expectFinding(exactHoursMismatch, 'listing_exact_hours_mismatch');

const duplicateReference = clone(run);
duplicateReference.validation.referenceResults.push(
  clone(duplicateReference.validation.referenceResults[0]),
);
expectFinding(duplicateReference, 'reference_result_duplicate');

const falseReferencePass = clone(run);
falseReferencePass.validation.referenceResults[0].actual = 1;
expectFinding(falseReferencePass, 'reference_result_measurement');

const expiredWaiver = clone(run);
expiredWaiver.validation.referenceResults[0].status = 'waived';
expiredWaiver.validation.referenceResults[0].waiver = {
  owner: 'owner:synthetic-waiver',
  reason: 'Synthetic expired waiver.',
  userImpact: 'Contrast may be insufficient.',
  expiresAt: '2000-01-01T00:00:00Z',
};
expectFinding(expiredWaiver, 'reference_waiver_incomplete_or_expired');

const pdfUaWithoutLimitation = clone(run);
pdfUaWithoutLimitation.validation.limitations = [];
expectFinding(pdfUaWithoutLimitation, 'pdf_ua_limitation_missing');

const snapshotWithoutLimitation = clone(run);
snapshotWithoutLimitation.settlement.limitations = [];
expectFinding(snapshotWithoutLimitation, 'snapshot_limitation_missing');

const modifiedDatasetContent = clone(run);
modifiedDatasetContent.listings[0].title = 'Changed after dataset freeze';
expectFinding(modifiedDatasetContent, 'dataset_content_digest');

const missingIncludedDatasetId = clone(run);
missingIncludedDatasetId.dataset.includedListingIds.pop();
expectFinding(missingIncludedDatasetId, 'dataset_included_set_incomplete');

const modifiedProfile = clone(run);
modifiedProfile.publicationProfile.claimLanguage.snapshotCountLabel = 'all listings in the market';
expectFinding(modifiedProfile, 'report_profile_digest');

const statusWithoutReceipt = clone(run);
statusWithoutReceipt.listings[0].statusCue = '';
expectFinding(statusWithoutReceipt, 'included_listing_status_receipt');

const piiOutsideListings = clone(run);
piiOutsideListings.settlement.limitations.push('Contact 010-1234-5678');
expectFinding(piiOutsideListings, 'run_personal_contact_data');

const internationalPhoneOutsideListings = clone(run);
internationalPhoneOutsideListings.settlement.limitations.push('Contact +1 (415) 555-2671');
expectFinding(internationalPhoneOutsideListings, 'run_personal_contact_data');

const accountIdOutsideListings = clone(run);
accountIdOutsideListings.settlement.limitations.push('Private account acct_123456789');
expectFinding(accountIdOutsideListings, 'run_personal_contact_data');

const strongerThanRequested = clone(run);
strongerThanRequested.coverage.completenessClaim = 'bounded_complete';
strongerThanRequested.settlement.completenessClaim = 'bounded_complete';
strongerThanRequested.settlement.countLabel = 'absolute_total';
expectFinding(strongerThanRequested, 'completeness_exceeds_request_target');

const allNotApplicable = clone(strongerThanRequested);
allNotApplicable.coverage.cells.forEach(cell => {
  cell.state = 'not_applicable';
  cell.reason = 'Synthetic not-applicable assertion.';
});
expectFinding(allNotApplicable, 'bounded_complete_dimension_unsearched');

const changedAcceptedSchedule = clone(run);
changedAcceptedSchedule.request.scheduleBands[0].minHoursInclusive = 0;
changedAcceptedSchedule.reportCandidate.requestDigest = digestJson(changedAcceptedSchedule.request);
expectFinding(changedAcceptedSchedule, 'expected_request_digest', {
  expectedRequestDigest: run.reportCandidate.requestDigest,
  expectedProfileDigest: run.reportCandidate.profileDigest,
});

const aliasedResearchReviewer = clone(run);
aliasedResearchReviewer.researchBinding.sourceReviewerOwner =
  aliasedResearchReviewer.researchBinding.researchOwner;
expectFinding(aliasedResearchReviewer, 'progressive_research_binding');

const aliasedReportReviewer = clone(run);
aliasedReportReviewer.reviewBinding.reviewerOwner =
  aliasedReportReviewer.reviewBinding.candidateOwner;
expectFinding(aliasedReportReviewer, 'agent_review_binding');

expectFinding(run, 'actual_html_file_unbound', {
  expectedRequestDigest: run.reportCandidate.requestDigest,
  expectedProfileDigest: run.reportCandidate.profileDigest,
});

const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'job-listing-report-check-'));
try {
  const strictRun = clone(run);
  const write = (name, value) => {
    const target = path.join(temporaryRoot, name);
    fs.writeFileSync(
      target,
      typeof value === 'string' ? value : `${JSON.stringify(value, null, 2)}\n`,
    );
    return target;
  };
  const copiedExamplesDirectory = path.join(temporaryRoot, 'examples');
  fs.mkdirSync(copiedExamplesDirectory);
  const copiedRunPath = path.join(copiedExamplesDirectory, 'copied-run.json');
  fs.writeFileSync(copiedRunPath, `${JSON.stringify(run, null, 2)}\n`);
  const copiedSyntheticCheck = spawnSync(
    process.execPath,
    [
      path.join(here, 'check_job_listing_report.mjs'),
      '--record-kind',
      'run',
      copiedRunPath,
      '--synthetic-fixture',
      '--json',
    ],
    { cwd: repositoryRoot, encoding: 'utf8' },
  );
  assert.equal(copiedSyntheticCheck.status, 1);
  assert.match(copiedSyntheticCheck.stdout, /synthetic_fixture_outside_package_examples/);
  const html = [
    '<!doctype html><html><body>',
    `<p>${strictRun.publicationProfile.claimLanguage.snapshotCountLabel}</p>`,
    ...strictRun.listings
      .filter(item => item.inclusion === 'included')
      .map(item => `<a href="${item.canonicalUrl}">${item.title}</a>`),
    ...strictRun.settlement.limitations.map(item => `<p>${item}</p>`),
    '</body></html>',
  ].join('');
  const htmlPath = write('report.html', html);
  const pdfPath = write(
    'report.pdf',
    '%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R >> endobj\n%%EOF\n',
  );
  const pdfTextPath = write(
    'report.pdf.txt',
    [
      strictRun.publicationProfile.claimLanguage.snapshotCountLabel,
      ...strictRun.listings.filter(item => item.inclusion === 'included').map(item => item.title),
      ...strictRun.settlement.limitations,
    ].join('\n'),
  );
  strictRun.reportCandidate.htmlDigest = digestFile(htmlPath);
  strictRun.reportCandidate.pdfDigest = digestFile(pdfPath);
  strictRun.reportCandidate.pdfTextDigest = digestFile(pdfTextPath);
  strictRun.validation.candidatePdfDigest = strictRun.reportCandidate.pdfDigest;
  strictRun.reviewBinding.subjectCandidateDigest = strictRun.reportCandidate.pdfDigest;
  strictRun.validation.actualPdfAudit.pageCount = 1;
  strictRun.validation.actualPdfAudit.renderedPageCount = 1;

  const pdfValidationReceiptRecord = clone(pdfValidationReceipt);
  pdfValidationReceiptRecord.sourcePdfDigest = strictRun.reportCandidate.pdfDigest;
  pdfValidationReceiptRecord.extractedTextDigest = strictRun.reportCandidate.pdfTextDigest;
  pdfValidationReceiptRecord.pageCount = 1;
  pdfValidationReceiptRecord.renderedPages = [
    {
      pageNumber: 1,
      imageRef: 'runtime-artifact:synthetic-job-report:page-1.png',
      imageDigest: '8888888888888888888888888888888888888888888888888888888888888888',
    },
  ];
  const pdfValidationReceiptPath = write(
    'pdf-validation-tool-receipt.json',
    pdfValidationReceiptRecord,
  );
  strictRun.reportCandidate.pdfValidationReceiptDigest = digestFile(pdfValidationReceiptPath);
  strictRun.validation.actualPdfAudit.pdfValidationReceiptDigest =
    strictRun.reportCandidate.pdfValidationReceiptDigest;
  strictRun.validation.auditDigest = computeValidationSubjectDigest(strictRun);
  strictRun.reviewBinding.subjectValidationDigest = strictRun.validation.auditDigest;

  const nativeResearchExamplePath = path.join(
    repositoryRoot,
    'artifacts/agent-loop/work/progressive-knowledge-research/examples/progressive-knowledge-acquisition.example.json',
  );
  const researchResult = JSON.parse(fs.readFileSync(nativeResearchExamplePath, 'utf8'));
  researchResult.objective.requirementRef = strictRun.researchBinding.objectiveRequirementRef;
  researchResult.objective.consumerRef = strictRun.researchBinding.objectiveConsumerRef;
  researchResult.objective.decisionRef = 'decision:produce-job-listing-research-report';
  researchResult.objective.successCriteria = [
    'all required job-listing research questions are covered',
    'source evidence is independently reviewed',
  ];
  researchResult.objective.nonScope = ['application', 'employer contact', 'publication'];
  researchResult.stage = 'R5_saturate';
  researchResult.competencyQuestions.forEach(question => {
    question.coverage = 'covered';
  });
  researchResult.gaps = [];
  researchResult.researchTasks = [];
  researchResult.rubricAssessment.criteria
    .filter(criterion => criterion.kind === 'qualifying')
    .forEach(criterion => {
      criterion.anchor = 'supported';
      criterion.evidenceRefs = ['evidence:local-pre-route'];
      criterion.rationaleCode = 'source_evidence_available_for_independent_review';
    });
  researchResult.termination = {
    status: 'sufficient',
    recommendation: 'continue',
    reasonCodes: ['job_listing_research_boundary_satisfied'],
    unresolvedGapRefs: [],
  };
  const researchResultPath = write('research-result.json', researchResult);
  strictRun.researchBinding.resultDigest = digestFile(researchResultPath);
  strictRun.researchBinding.sourceReviewSubjectDigest = strictRun.researchBinding.resultDigest;
  const sourceReviewRecord = clone(sourceReview);
  sourceReviewRecord.subjectResearchDigest = strictRun.researchBinding.resultDigest;
  const sourceReviewPath = write('source-review.json', sourceReviewRecord);
  strictRun.researchBinding.sourceReviewDigest = digestFile(sourceReviewPath);

  const nativeReviewPackage = path.join(
    repositoryRoot,
    'artifacts/agent-loop/assessment/agent-review',
  );
  const architecture = JSON.parse(
    fs.readFileSync(path.join(nativeReviewPackage, 'examples/multi-lens-review.example.json')),
  );
  architecture.subject.candidateOwnerRef = strictRun.reviewBinding.candidateOwner;
  architecture.subject.candidateDigest = `sha256:${strictRun.reportCandidate.pdfDigest}`;
  architecture.subject.evidenceBundleDigest = `sha256:${strictRun.validation.auditDigest}`;
  architecture.selection.executionMode = 'single_task';
  architecture.selection.reviewMode = 'single_independent_reviewer';
  architecture.selection.primaryPattern = 'pipeline';
  architecture.selection.activationSignals = ['one_semantic_rubric', 'independent_validation'];
  architecture.selection.selectedReason =
    'One read-only validator checks the exact PDF candidate against the frozen rubric.';
  architecture.selection.rejectedCandidates = architecture.selection.rejectedCandidates.filter(
    item => item.reviewMode !== 'single_independent_reviewer',
  );
  architecture.reviewContract.reviewerBindings = [architecture.reviewContract.reviewerBindings[1]];
  architecture.reviewContract.reviewerBindings[0].reviewerOwnerRef =
    strictRun.reviewBinding.reviewerOwner;
  architecture.reviewContract.reviewerBindings[0].independentFromRefs = [
    strictRun.reviewBinding.candidateOwner,
    architecture.decisionBoundary.acceptanceOwnerRef,
    architecture.decisionBoundary.integrationOwnerRef,
  ];
  architecture.reviewContract.correlationMatrixRef = null;
  architecture.reviewContract.aggregation.rule = 'single_recommendation';
  architecture.reviewContract.aggregation.requiredInputPolicy = 'exact';
  architecture.correction.feedbackReturnRef = strictRun.reviewBinding.candidateOwner;
  architecture.correction.candidateMutationOwnerRef = strictRun.reviewBinding.candidateOwner;
  architecture.runtimePolicy.queueCapacity = 1;
  architecture.runtimePolicy.maxConcurrentReviewers = 1;
  const { computedDigest } = require(
    path.join(nativeReviewPackage, 'scripts/check_agent_review_architecture.cjs'),
  );
  architecture.integrity.digest = computedDigest(architecture);
  const reviewArchitecturePath = write('review-architecture.json', architecture);
  strictRun.reviewBinding.architectureDigest = digestFile(reviewArchitecturePath);

  const reviewResultRecord = clone(independentReview);
  reviewResultRecord.subjectCandidateDigest = strictRun.reportCandidate.pdfDigest;
  reviewResultRecord.subjectValidationDigest = strictRun.validation.auditDigest;
  const reviewResultPath = write('review-result.json', reviewResultRecord);
  strictRun.reviewBinding.reviewResultDigest = digestFile(reviewResultPath);

  const strictOptions = {
    htmlPath,
    pdfPath,
    pdfTextPath,
    pdfValidationReceiptPath,
    researchResultPath,
    sourceReviewPath,
    reviewArchitecturePath,
    reviewResultPath,
    expectedRequestDigest: strictRun.reportCandidate.requestDigest,
    expectedProfileDigest: strictRun.reportCandidate.profileDigest,
  };
  assert.deepEqual(validateRunBundle(strictRun, strictOptions), []);

  const nonterminalResearch = JSON.parse(fs.readFileSync(nativeResearchExamplePath, 'utf8'));
  const nonterminalResearchPath = write('research-result-nonterminal.json', nonterminalResearch);
  const nonterminalRun = clone(strictRun);
  nonterminalRun.researchBinding.resultDigest = digestFile(nonterminalResearchPath);
  nonterminalRun.researchBinding.sourceReviewSubjectDigest =
    nonterminalRun.researchBinding.resultDigest;
  const nonterminalSourceReview = clone(sourceReview);
  nonterminalSourceReview.subjectResearchDigest = nonterminalRun.researchBinding.resultDigest;
  const nonterminalSourceReviewPath = write(
    'source-review-nonterminal.json',
    nonterminalSourceReview,
  );
  nonterminalRun.researchBinding.sourceReviewDigest = digestFile(nonterminalSourceReviewPath);
  expectFinding(nonterminalRun, 'research_result_terminal_binding', {
    ...strictOptions,
    researchResultPath: nonterminalResearchPath,
    sourceReviewPath: nonterminalSourceReviewPath,
  });

  const reviewWithOpenCriticalFinding = clone(reviewResultRecord);
  reviewWithOpenCriticalFinding.findings = [
    {
      code: 'finding:pdf-content-unverified',
      severity: 'critical',
      evidenceRef: 'evidence:pdf-validation-tool-receipt',
      disposition: 'open',
    },
  ];
  const openCriticalReviewPath = write(
    'review-result-open-critical.json',
    reviewWithOpenCriticalFinding,
  );
  const openCriticalRun = clone(strictRun);
  openCriticalRun.reviewBinding.reviewResultDigest = digestFile(openCriticalReviewPath);
  expectFinding(openCriticalRun, 'review_result_verdict_consistency', {
    ...strictOptions,
    reviewResultPath: openCriticalReviewPath,
  });

  const mismatchedPdfReceipt = clone(pdfValidationReceiptRecord);
  mismatchedPdfReceipt.sourcePdfDigest =
    '0000000000000000000000000000000000000000000000000000000000000000';
  const mismatchedPdfReceiptPath = write(
    'pdf-validation-tool-receipt-mismatched.json',
    mismatchedPdfReceipt,
  );
  const mismatchedPdfReceiptRun = clone(strictRun);
  mismatchedPdfReceiptRun.reportCandidate.pdfValidationReceiptDigest =
    digestFile(mismatchedPdfReceiptPath);
  mismatchedPdfReceiptRun.validation.actualPdfAudit.pdfValidationReceiptDigest =
    mismatchedPdfReceiptRun.reportCandidate.pdfValidationReceiptDigest;
  mismatchedPdfReceiptRun.validation.auditDigest =
    computeValidationSubjectDigest(mismatchedPdfReceiptRun);
  mismatchedPdfReceiptRun.reviewBinding.subjectValidationDigest =
    mismatchedPdfReceiptRun.validation.auditDigest;
  expectFinding(mismatchedPdfReceiptRun, 'pdf_validation_receipt_subject_binding', {
    ...strictOptions,
    pdfValidationReceiptPath: mismatchedPdfReceiptPath,
  });

  const missingPdfTextListing = clone(strictRun);
  const incompletePdfTextPath = write(
    'report-incomplete.pdf.txt',
    [
      strictRun.publicationProfile.claimLanguage.snapshotCountLabel,
      strictRun.listings[0].title,
      ...strictRun.settlement.limitations,
    ].join('\n'),
  );
  missingPdfTextListing.reportCandidate.pdfTextDigest = digestFile(incompletePdfTextPath);
  expectFinding(missingPdfTextListing, 'actual_pdf_text_listing_missing', {
    ...strictOptions,
    pdfTextPath: incompletePdfTextPath,
  });
} finally {
  fs.rmSync(temporaryRoot, { recursive: true, force: true });
}

const triggerCases = read('fixtures/skill-trigger-cases.json');
assert.equal(triggerCases.kind, 'job-listing-report-skill-trigger-cases/v1');
const triggerClasses = new Set(triggerCases.cases.map(item => item.class));
for (const required of ['positive', 'negative', 'ambiguous', 'coexistence'])
  assert(triggerClasses.has(required));
assert(triggerCases.cases.some(item => item.class === 'positive' && item.expected === 'invoke'));
assert(triggerCases.cases.some(item => item.class === 'negative' && item.expected === 'skip'));
assert(
  triggerCases.cases.some(
    item => item.class === 'ambiguous' && item.expected === 'require_context',
  ),
);

console.log('OK job-listing-report tests');
