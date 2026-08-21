#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const { canonical, capture, sha256 } = require('./capture_engineering_candidate_snapshot.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE, 'schemas/engineering-independent-review-input.schema.json'),
    'utf8',
  ),
);

function issue(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function duplicates(values) {
  const seen = new Set();
  const repeated = new Set();
  for (const value of values) {
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return [...repeated];
}

function validate(record, options = {}) {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const schemaValidator = ajv.compile(SCHEMA);
  const findings = [];
  if (!schemaValidator(record)) {
    findings.push(
      ...schemaValidator.errors.map(error =>
        issue('REVIEW-INPUT-SCHEMA-001', error.message, error.instancePath || '$'),
      ),
    );
    return { valid: false, findings };
  }

  const candidate = record.candidate;
  if (candidate.markdownPathCount + candidate.otherPathCount !== candidate.changedPathCount) {
    findings.push(
      issue(
        'REVIEW-INPUT-CANDIDATE-001',
        'markdown and other path counts must partition the exact changed-path count',
      ),
    );
  }
  if (options.candidateManifest) {
    const manifest = options.candidateManifest;
    const { manifestDigest, ...manifestBody } = manifest;
    const links = [
      [manifestDigest, sha256(Buffer.from(canonical(manifestBody)))],
      [candidate.candidateContentManifestDigest, manifestDigest],
      [candidate.dirtyManifestDigest, manifest.dirtyManifestDigest],
      [candidate.changedPathManifestDigest, manifest.changedPathManifestDigest],
      [candidate.candidateContentDigest, manifest.candidateContentDigest],
      [candidate.candidateDigestAlgorithmRef, manifest.algorithmRef],
      [candidate.candidateDigestAlgorithmDigest, manifest.algorithmDigest],
      [candidate.changedPathCount, manifest.changedPathCount],
      [candidate.markdownPathCount, manifest.markdownPathCount],
      [candidate.otherPathCount, manifest.otherPathCount],
      [candidate.baseCommit, manifest.baseCommit],
      [candidate.headCommit, manifest.headCommit],
    ];
    if (links.some(([actual, expected]) => actual !== expected)) {
      findings.push(
        issue(
          'REVIEW-INPUT-CANDIDATE-003',
          'candidate content manifest digest or exact snapshot fields do not match',
        ),
      );
    }
    if (options.repoRoot) {
      const observed = capture({
        repoRoot: options.repoRoot,
        baseRef: manifest.baseRef,
        repositoryRef: manifest.repositoryRef,
        worktreeRef: manifest.worktreeRef,
        capturedAt: manifest.capturedAt,
      });
      const observedFields = [
        'dirtyManifestDigest',
        'changedPathManifestDigest',
        'candidateContentDigest',
        'changedPathCount',
        'markdownPathCount',
        'otherPathCount',
        'baseCommit',
        'headCommit',
      ];
      if (observedFields.some(field => observed[field] !== manifest[field])) {
        findings.push(
          issue(
            'REVIEW-INPUT-CANDIDATE-004',
            'current worktree no longer matches the supplied candidate manifest',
          ),
        );
      }
    }
  }

  const admission = record.phaseAdmission;
  const admissionEvidence = [
    admission.predecessorAcceptanceRef,
    admission.predecessorAcceptanceDigest,
    admission.phaseTransitionRef,
    admission.phaseTransitionDigest,
    admission.phaseResourceSettlementRef,
    admission.phaseResourceSettlementDigest,
  ];
  if (record.status === 'exact_snapshot_recorded') {
    if (admission.status !== 'admitted' || admissionEvidence.some(value => value === null)) {
      findings.push(
        issue(
          'REVIEW-INPUT-PHASE-001',
          'exact review readiness requires predecessor acceptance, transition and phase-resource settlement evidence',
        ),
      );
    }
    if (
      record.settlement.decision !== 'freeze_ready' ||
      record.settlement.writerState !== 'writer_settled' ||
      !record.settlement.candidateMutationAuthorityReleased ||
      record.settlement.activeCandidateWriterCount !== 0
    ) {
      findings.push(
        issue(
          'REVIEW-INPUT-SETTLEMENT-001',
          'exact review readiness requires released mutation authority and zero active candidate writers',
        ),
      );
    }
    if (
      record.reviewSuccessor.status !== 'not_started' ||
      record.dispositions.reportOnlySourceCandidate !== 'pending_independent_review'
    ) {
      findings.push(
        issue('REVIEW-INPUT-PHASE-002', 'exact snapshot has inconsistent review disposition'),
      );
    }
  } else {
    if (
      admission.status !== 'not_admitted' ||
      admissionEvidence.some(value => value !== null) ||
      admission.limitationRefs.length === 0 ||
      record.settlement.decision !== 'pre_freeze_advisory' ||
      record.settlement.writerState !== 'writer_active' ||
      record.settlement.candidateMutationAuthorityReleased ||
      record.settlement.activeCandidateWriterCount < 1 ||
      record.reviewSuccessor.status !== 'not_admitted' ||
      record.dispositions.reportOnlySourceCandidate !== 'pre_phase_advisory'
    ) {
      findings.push(
        issue(
          'REVIEW-INPUT-PHASE-003',
          'pre-phase advisory snapshot must retain missing admission evidence and active-writer limitations',
        ),
      );
    }
  }

  const criteria = record.criteriaAndPolicy;
  const runRefPresent = Object.hasOwn(criteria, 'representativeCalibrationRunRef');
  const runDigestPresent = Object.hasOwn(criteria, 'representativeCalibrationRunDigest');
  if (runRefPresent !== runDigestPresent) {
    findings.push(
      issue(
        'REVIEW-INPUT-CANDIDATE-002',
        'representative calibration run reference and digest must appear together',
      ),
    );
  }

  const checks = record.validation.checks;
  if (duplicates(checks.map(check => check.id)).length) {
    findings.push(
      issue('REVIEW-INPUT-VALIDATION-001', 'validation check identities must be unique'),
    );
  }
  const requiredCategories = [
    'contract_suite',
    'format_and_parse',
    'repository_fitness',
    'privacy',
    'settlement',
    'external_effect_state',
  ];
  const presentCategories = new Set(checks.map(check => check.category));
  const missingCategories = requiredCategories.filter(category => !presentCategories.has(category));
  if (missingCategories.length) {
    findings.push(
      issue(
        'REVIEW-INPUT-VALIDATION-002',
        `exact review input is missing validation categories: ${missingCategories.join(', ')}`,
      ),
    );
  }

  for (const check of checks) {
    if (
      check.status === 'pass' &&
      (!check.resultRef ||
        !check.resultDigest ||
        !check.commandRef ||
        !check.commandDigest ||
        !check.environmentDigest ||
        check.exitCode !== 0 ||
        !check.outputDigest)
    ) {
      findings.push(
        issue('REVIEW-INPUT-VALIDATION-003', `${check.id} pass requires a result reference`),
      );
    }
    if (
      check.status === 'unavailable' &&
      (check.resultRef ||
        check.resultDigest ||
        check.commandRef ||
        check.commandDigest ||
        check.environmentDigest ||
        check.exitCode !== null ||
        check.outputDigest ||
        check.limitationRefs.length === 0)
    ) {
      findings.push(
        issue(
          'REVIEW-INPUT-VALIDATION-004',
          `${check.id} unavailable status must carry no result and at least one limitation`,
        ),
      );
    }
    if (check.status === 'fail') {
      findings.push(
        issue(
          'REVIEW-INPUT-VALIDATION-005',
          `${check.id} failed validation prevents an exact review-ready snapshot`,
        ),
      );
    }
  }

  const mandatoryUnavailable = checks.filter(
    check => requiredCategories.includes(check.category) && check.status === 'unavailable',
  );
  if (mandatoryUnavailable.length) {
    findings.push(
      issue(
        'REVIEW-INPUT-VALIDATION-006',
        `required review-input validations cannot be unavailable: ${mandatoryUnavailable
          .map(check => check.id)
          .join(', ')}`,
      ),
    );
  }

  return { valid: findings.length === 0, findings };
}

function parseArgs(argv) {
  const args = { pretty: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') args.input = argv[++index];
    else if (argv[index] === '--candidate-manifest') args.candidateManifest = argv[++index];
    else if (argv[index] === '--repo-root') args.repoRoot = argv[++index];
    else if (argv[index] === '--pretty') args.pretty = true;
    else throw new Error(`unknown argument: ${argv[index]}`);
  }
  if (!args.input) throw new Error('--input is required');
  return args;
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const result = validate(JSON.parse(fs.readFileSync(args.input, 'utf8')), {
      repoRoot: args.repoRoot,
      candidateManifest: args.candidateManifest
        ? JSON.parse(fs.readFileSync(args.candidateManifest, 'utf8'))
        : undefined,
    });
    process.stdout.write(`${JSON.stringify(result, null, args.pretty ? 2 : 0)}\n`);
    process.exitCode = result.valid ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();
module.exports = { validate };
