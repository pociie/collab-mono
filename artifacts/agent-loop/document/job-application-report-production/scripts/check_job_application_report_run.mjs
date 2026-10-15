#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { checkJobApplicationAnswerProjection } from './check_job_application_answer_projection.mjs';
import { checkJobApplicationReport } from './check_job_application_report.mjs';
import { checkJobApplicationReportComposition } from './check_job_application_report_composition.mjs';
import { checkJobApplicationReportProfile } from './check_job_application_report_profile.mjs';
import { checkJobApplicationWritingQuality } from './check_job_application_writing_quality.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const owner = path.resolve(here, '..');
const load = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const digest = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const normalize = value =>
  String(value || '')
    .normalize('NFKC')
    .replace(/\s+/gu, ' ')
    .trim();

function schemaIssues(schemaName, value, prefix) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(load(path.join(owner, 'schemas', schemaName)));
  if (validate(value)) return [];
  return (validate.errors || []).map(
    error => `${prefix}:schema:${error.instancePath || '$'}:${error.keyword}`,
  );
}

function addCheck(checks, id, issues) {
  const unique = [...new Set(issues)];
  checks.push({ id, status: unique.length ? 'fail' : 'pass', issues: unique });
}

function resolveInside(repoRoot, ref) {
  const resolved = path.resolve(repoRoot, ref);
  const relative = path.relative(repoRoot, resolved);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative))
    throw new Error(`outside-repository:${ref}`);
  return resolved;
}

function comparableComposition(receipt) {
  return {
    status: receipt?.status,
    issues: receipt?.issues || [],
    pages: receipt?.pages || [],
    candidates: receipt?.candidates || [],
    visuals: receipt?.visuals || [],
  };
}

function checkBundlePathBindings(bundle, result, review) {
  const issues = [];
  const expectedByRole = {
    primary_report: bundle.pdf_ref,
    source_document: bundle.html_ref,
    text_extract: bundle.text_extract_ref,
    application_answer_projection: bundle.answer_projection_ref,
  };
  for (const [role, expectedRef] of Object.entries(expectedByRole)) {
    const matches = (result.report?.artifacts || []).filter(item => item.role === role);
    if (matches.length !== 1) {
      issues.push(`run:binding:artifact-role-count:${role}:${matches.length}`);
      continue;
    }
    if (matches[0].path !== expectedRef)
      issues.push(`run:binding:artifact-path:${role}:${matches[0].path}:${expectedRef}`);
  }
  if (bundle.pdf_ref !== bundle.final_user_output_ref)
    issues.push('run:binding:final-user-output-not-pdf-ref');
  if (result.report?.publication_validation?.composition?.receipt_ref !== bundle.composition_receipt_ref)
    issues.push('run:binding:composition-receipt');
  if (review.request_ref?.path !== bundle.request_ref)
    issues.push('run:binding:writing-review-request');
  if (review.result_ref?.path !== bundle.result_ref)
    issues.push('run:binding:writing-review-result');
  return issues;
}

function checkRenderReceipt({ renderReceipt, paths, profile, result, compositionReceipt }) {
  const issues = [];
  const pdfStats = renderReceipt?.pdf || {};
  if (renderReceipt?.status !== 'pass' || renderReceipt?.publicationPass !== true)
    issues.push('run:render:status');
  if (path.resolve(renderReceipt?.html || '') !== paths.html_ref)
    issues.push('run:render:html-binding');
  if (path.resolve(renderReceipt?.textExtract || '') !== paths.text_extract_ref)
    issues.push('run:render:text-binding');
  if (!Array.isArray(renderReceipt?.overflowPages) || renderReceipt.overflowPages.length)
    issues.push('run:render:overflow');
  if (!Array.isArray(renderReceipt?.pages) || renderReceipt.pages.length !== renderReceipt.pageCount)
    issues.push('run:render:page-measurement');
  if (renderReceipt?.pages?.some(item => item.overflowPx > 2 || item.textLength < 1))
    issues.push('run:render:page-content');
  if (renderReceipt?.pageCount !== result.report?.publication_validation?.page_count)
    issues.push('run:render:result-page-count');
  if (renderReceipt?.pageCount !== compositionReceipt?.pages?.length)
    issues.push('run:render:composition-page-count');
  if (pdfStats.pdfHeader !== true) issues.push('run:render:pdf-signature');
  if (pdfStats.pageCount !== renderReceipt?.pageCount) issues.push('run:render:pdf-page-count');
  if (pdfStats.bytes < profile.publication.minimum_pdf_bytes) issues.push('run:render:pdf-bytes');
  if (pdfStats.textStreams < profile.publication.minimum_pdf_text_streams)
    issues.push('run:render:text-streams');
  if (pdfStats.textOperators < profile.publication.minimum_pdf_text_operators)
    issues.push('run:render:text-operators');
  if (pdfStats.toUnicodeMaps < profile.publication.minimum_pdf_tounicode_maps)
    issues.push('run:render:tounicode-maps');
  if (!fs.readFileSync(paths.pdf_ref).subarray(0, 5).equals(Buffer.from('%PDF-')))
    issues.push('run:render:actual-pdf-signature');
  if (fs.statSync(paths.pdf_ref).size !== pdfStats.bytes)
    issues.push('run:render:actual-pdf-bytes');
  return issues;
}

function checkTextLayer({ text, result }) {
  const issues = [];
  if (!normalize(text)) issues.push('run:text-layer:empty');
  if (normalize(text) !== normalize(result.report?.publication_validation?.public_text_extract))
    issues.push('run:text-layer:result-extract-drift');
  for (const candidate of result.candidates || [])
    for (const answer of candidate.answers || [])
      if (!normalize(text).includes(normalize(answer.text)))
        issues.push(`run:text-layer:answer-missing:${candidate.id}:${answer.question_id}`);
  return issues;
}

function failedReceipt({ bundle, bundlePath, repoRoot, checks }) {
  const issues = checks.flatMap(check => check.issues);
  return {
    kind: 'job-application-report-settlement-receipt/v1',
    schema_version: 1,
    status: 'fail',
    authority_effect: 'none',
    bundle_ref: path.relative(repoRoot, bundlePath).split(path.sep).join('/'),
    bundle_digest: fs.existsSync(bundlePath) ? digest(bundlePath) : '0'.repeat(64),
    checks,
    issues,
    final_user_output: null,
  };
}

export async function checkJobApplicationReportRun({ bundle, bundlePath, repoRoot }) {
  const resolvedRoot = path.resolve(repoRoot);
  const resolvedBundlePath = path.resolve(bundlePath);
  const checks = [];
  const bundleIssues = schemaIssues(
    'job-application-report-run-bundle.schema.json',
    bundle,
    'run-bundle',
  );
  addCheck(checks, 'run-bundle-contract', bundleIssues);
  if (bundleIssues.length)
    return failedReceipt({ bundle, bundlePath: resolvedBundlePath, repoRoot: resolvedRoot, checks });

  const refs = [
    'native_artifact_ref',
    'profile_ref',
    'request_ref',
    'result_ref',
    'writing_review_ref',
    'answer_projection_ref',
    'html_ref',
    'pdf_ref',
    'text_extract_ref',
    'composition_receipt_ref',
    'render_receipt_ref',
    'final_user_output_ref',
  ];
  const paths = {};
  const pathIssues = [];
  for (const key of refs) {
    try {
      paths[key] = resolveInside(resolvedRoot, bundle[key]);
      if (!fs.existsSync(paths[key])) pathIssues.push(`run:path:missing:${key}:${bundle[key]}`);
    } catch (error) {
      pathIssues.push(`run:path:${key}:${error.message}`);
    }
  }
  addCheck(checks, 'runtime-path-completeness', pathIssues);
  if (pathIssues.length)
    return failedReceipt({ bundle, bundlePath: resolvedBundlePath, repoRoot: resolvedRoot, checks });

  const records = {};
  const recordIssues = [];
  for (const key of [
    'profile_ref',
    'request_ref',
    'result_ref',
    'writing_review_ref',
    'answer_projection_ref',
    'composition_receipt_ref',
    'render_receipt_ref',
  ]) {
    try {
      records[key] = load(paths[key]);
    } catch (error) {
      recordIssues.push(`run:record:invalid:${key}:${error.message}`);
    }
  }
  addCheck(checks, 'runtime-record-readability', recordIssues);
  if (recordIssues.length)
    return failedReceipt({ bundle, bundlePath: resolvedBundlePath, repoRoot: resolvedRoot, checks });

  const profile = records.profile_ref;
  const request = records.request_ref;
  const result = records.result_ref;
  const review = records.writing_review_ref;
  const projection = records.answer_projection_ref;
  const savedComposition = records.composition_receipt_ref;
  const renderReceipt = records.render_receipt_ref;

  addCheck(
    checks,
    'request-and-profile-contract',
    checkJobApplicationReportProfile({ profile, request, result }),
  );
  addCheck(
    checks,
    'request-result-contract',
    checkJobApplicationReport({
      request,
      result,
      requestPath: paths.request_ref,
      checkRequestDigest: true,
    }),
  );
  addCheck(
    checks,
    'writing-quality-and-review-swarm',
    checkJobApplicationWritingQuality({
      profile,
      request,
      result,
      review,
      requestPath: paths.request_ref,
      resultPath: paths.result_ref,
      checkDigests: true,
    }),
  );
  addCheck(
    checks,
    'application-answer-projection',
    checkJobApplicationAnswerProjection({ request, result, projection }),
  );
  addCheck(checks, 'runtime-path-bindings', checkBundlePathBindings(bundle, result, review));

  let actualComposition;
  try {
    actualComposition = await checkJobApplicationReportComposition({
      profile,
      request,
      result,
      htmlPath: paths.html_ref,
    });
    addCheck(checks, 'actual-report-composition', actualComposition.issues || []);
  } catch (error) {
    addCheck(checks, 'actual-report-composition', [`run:composition:execution:${error.message}`]);
  }

  const receiptParityIssues = [];
  if (savedComposition?.status !== 'pass' || (savedComposition?.issues || []).length)
    receiptParityIssues.push('run:composition-receipt:not-pass');
  if (
    actualComposition &&
    JSON.stringify(comparableComposition(savedComposition)) !==
      JSON.stringify(comparableComposition(actualComposition))
  ) receiptParityIssues.push('run:composition-receipt:actual-drift');
  if (path.resolve(savedComposition?.html || '') !== paths.html_ref)
    receiptParityIssues.push('run:composition-receipt:html-binding');
  addCheck(checks, 'composition-receipt-parity', receiptParityIssues);

  addCheck(
    checks,
    'rendered-pdf-publication',
    checkRenderReceipt({
      renderReceipt,
      paths,
      profile,
      result,
      compositionReceipt: actualComposition || savedComposition,
    }),
  );
  const text = fs.readFileSync(paths.text_extract_ref, 'utf8');
  addCheck(checks, 'searchable-answer-text', checkTextLayer({ text, result }));

  const allIssues = checks.flatMap(check => check.issues);
  const receipt = {
    kind: 'job-application-report-settlement-receipt/v1',
    schema_version: 1,
    status: allIssues.length ? 'fail' : 'pass',
    authority_effect: 'none',
    bundle_ref: path.relative(resolvedRoot, resolvedBundlePath).split(path.sep).join('/'),
    bundle_digest: digest(resolvedBundlePath),
    checks,
    issues: allIssues,
    final_user_output: allIssues.length
      ? null
      : {
          path: bundle.final_user_output_ref,
          digest: digest(paths.final_user_output_ref),
          bytes: fs.statSync(paths.final_user_output_ref).size,
          page_count: renderReceipt.pageCount,
        },
  };
  const receiptSchemaIssues = schemaIssues(
    'job-application-report-settlement-receipt.schema.json',
    receipt,
    'settlement-receipt',
  );
  if (receiptSchemaIssues.length) {
    addCheck(receipt.checks, 'settlement-receipt-contract', receiptSchemaIssues);
    receipt.issues.push(...receiptSchemaIssues);
    receipt.status = 'fail';
    receipt.final_user_output = null;
  }
  return receipt;
}

function usage() {
  console.error(
    'usage: check_job_application_report_run.mjs --bundle <run-bundle.json> [--repo-root <repository>] [--receipt <settlement-receipt.json>]',
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const valueAfter = name => {
    const index = args.indexOf(name);
    return index >= 0 && args[index + 1] ? path.resolve(args[index + 1]) : null;
  };
  const bundlePath = valueAfter('--bundle');
  const repoRoot = valueAfter('--repo-root') || process.cwd();
  const receiptPath = valueAfter('--receipt');
  if (!bundlePath) {
    usage();
    process.exitCode = 2;
  } else {
    try {
      const receipt = await checkJobApplicationReportRun({
        bundle: load(bundlePath),
        bundlePath,
        repoRoot,
      });
      const output = `${JSON.stringify(receipt, null, 2)}\n`;
      if (receiptPath) {
        fs.mkdirSync(path.dirname(receiptPath), { recursive: true });
        fs.writeFileSync(receiptPath, output, 'utf8');
      }
      process.stdout.write(output);
      if (receipt.status !== 'pass') process.exitCode = 1;
    } catch (error) {
      console.error(`- run:settlement:execution:${error.message}`);
      process.exitCode = 1;
    }
  }
}
