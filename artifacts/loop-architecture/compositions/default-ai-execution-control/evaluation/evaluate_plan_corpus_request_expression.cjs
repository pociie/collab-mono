#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const {
  buildProjectionFixture,
  projectionDigest,
  validateExpression,
} = require('../scripts/check_request_execution_expression.cjs');

const ROOT = path.resolve(__dirname, '../../../../..');
const PLAN_ROOT = path.resolve(ROOT, 'docs/plan');
const REQUEST_FIXTURE_REF = path.resolve(
  __dirname,
  '../examples/prompt-work-request.v2.minimal.example.json',
);
const COMPOSITION_REF = path.resolve(__dirname, '../composition.json');
const MODES = [
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
  'session_control',
];
const TOPOLOGIES = ['none', 'architecture_only', 'architecture_and_swarm'];
const PARTITIONS = [
  ['requirementCoverage', 'requirements.missing:'],
  ['stageCoverage', 'stages.missing:'],
  ['concernCoverage', 'concerns.missing:'],
  ['outputCoverage', 'outputs.missing:'],
  ['artifactFamilyCoverage', 'artifact_families.missing:'],
  ['capabilityFallbackCoverage', 'capability_fallbacks.missing:'],
  ['nativeBoundaryCoverage', 'native_boundaries.missing:'],
];
const CASE_FAMILIES = [
  'closed_positive',
  'phase_admission_and_transition',
  'semantic_synonym_false_hold',
  'stale_reference_and_digest',
  'contradictory_completion',
  'mode_and_contribution_mismatch',
  'topology_requirement_closure',
  'partition_mutation',
  'privacy_and_minimization',
  'effect_authority_and_acceptance',
  'independence_retry_and_dissent',
  'recovery_settlement_supersession',
];

function sha256(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function repositoryRef(file) {
  return path.relative(ROOT, file).split(path.sep).join('/');
}

function filesBelow(root) {
  const files = [];
  const visit = directory => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const ref = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(ref);
      else if (entry.isFile()) files.push(ref);
    }
  };
  visit(root);
  return files.sort((left, right) => repositoryRef(left).localeCompare(repositoryRef(right)));
}

function trackedPlanRefs() {
  const result = spawnSync('git', ['ls-files', '-z', '--', 'docs/plan'], {
    cwd: ROOT,
    encoding: 'buffer',
  });
  if (result.status !== 0) throw new Error('git ls-files failed for docs/plan');
  return new Set(result.stdout.toString('utf8').split('\0').filter(Boolean));
}

function mediaClass(ref) {
  const extension = path.extname(ref).toLowerCase();
  if (extension === '.md') return 'markdown';
  if (['.json', '.jsonl', '.yaml', '.yml'].includes(extension)) return 'structured_data';
  if (['.js', '.cjs', '.mjs', '.ts'].includes(extension)) return 'validation_code';
  if (['.png', '.jpg', '.jpeg', '.gif', '.svg'].includes(extension)) return 'visual_evidence';
  if (['.html', '.css'].includes(extension)) return 'prototype_surface';
  return 'other';
}

function textFor(bytes, kind) {
  return ['markdown', 'structured_data', 'validation_code', 'prototype_surface'].includes(kind)
    ? bytes.toString('utf8')
    : '';
}

function structureSignals(ref, text, kind) {
  const headings =
    kind === 'markdown'
      ? [...text.matchAll(/^#{1,6}\s+(.+)$/gm)].map(match => match[1].trim().toLowerCase())
      : [];
  const hasHeading = terms => headings.some(heading => terms.some(term => heading.includes(term)));
  const exactHeading = value => headings.includes(value);
  const phone = /(?:^|\D)(?:\+?82[- .]?)?0?1[016789][-. )]?\d{3,4}[-. ]?\d{4}(?:\D|$)/m.test(text);
  const email = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text);
  const absolutePath = /(?:\/Users\/|\/home\/|[A-Za-z]:\\Users\\)/.test(text);
  const runtimeHandle = /\b(?:session|dispatch|worker|terminal|run|task)[_-]?(?:id|ref)\b/i.test(
    text,
  );
  const privacySignal = phone || email || absolutePath || runtimeHandle;
  const phaseLike = /(?:^|\/)phases?\//.test(ref) || /phase/i.test(path.basename(ref));
  const roadmapLike =
    /(?:^|\/)(?:00-)?roadmap\.md$/i.test(ref) || /roadmap/i.test(path.basename(ref));
  const contractSignals = {
    entry: hasHeading(['entry', '진입', 'readiness', '준비']),
    ownership: hasHeading(['owned scope', 'ownership', 'owner', '소유']),
    output: hasHeading(['output', '산출']),
    completion: hasHeading(['completion', 'complete', '완료', 'exit evidence']),
    validation: hasHeading(['validation', '검증', 'success evidence']),
    retry: hasHeading(['retry', 'replan', '재시도', '재계획']),
    stop: hasHeading(['stop', 'hold', '중단', '보류']),
    successor: hasHeading(['successor', '후속', 'transition']),
    settlement: hasHeading(['settlement', '정산']),
    rollback: hasHeading(['rollback', 'recovery', '복구', '롤백']),
  };
  const contractCoverage = Object.values(contractSignals).filter(Boolean).length;
  const synonymDrift =
    (hasHeading(['intent']) && !exactHeading('purpose')) ||
    (hasHeading(['validation ladder']) && !exactHeading('validation'));
  const brokenRelativeReference =
    kind === 'markdown' &&
    [...text.matchAll(/\]\(([^)]+)\)/g)]
      .map(match => match[1].trim().split(/\s+/)[0])
      .filter(target => target && !/^(?:[a-z]+:|#|\/)/i.test(target))
      .map(target => target.split('#')[0].split('?')[0])
      .filter(Boolean)
      .some(target => {
        try {
          return !fs.existsSync(path.resolve(ROOT, path.dirname(ref), decodeURIComponent(target)));
        } catch {
          return true;
        }
      });
  const mentionsStaleBinding = /\b(?:stale|digest drift|stale revision|outdated reference)\b/i.test(
    text,
  );
  return {
    kind,
    phaseLike,
    roadmapLike,
    contractSignals,
    contractCoverage,
    synonymDrift,
    phone,
    email,
    absolutePath,
    runtimeHandle,
    privacySignal,
    staleReferenceSignal: brokenRelativeReference || mentionsStaleBinding,
    mentionsModeOrAgents:
      /\b(?:orchestration|single_task|session_control|agent swarm|worker)\b/i.test(text),
    mentionsTopology:
      /\b(?:architecture_only|architecture_and_swarm|topology|agent architecture)\b/i.test(text),
    mentionsAuthority: /\b(?:authority|approval|acceptance|effect|권한|승인|수락)\b/i.test(text),
    mentionsIndependence:
      /\b(?:independent|validator|dissent|retry|fingerprint|독립|검증자|이견|재시도)\b/i.test(text),
    mentionsRecovery: /\b(?:rollback|recovery|settlement|supersed|복구|롤백|정산)\b/i.test(text),
    completionWithoutValidation:
      hasHeading(['completion', 'complete', '완료']) && !hasHeading(['validation', '검증']),
  };
}

function familiesFor(signals) {
  const families = new Set(['partition_mutation']);
  if (signals.contractCoverage >= 8) families.add('closed_positive');
  if (signals.phaseLike || signals.roadmapLike) families.add('phase_admission_and_transition');
  if (signals.synonymDrift) families.add('semantic_synonym_false_hold');
  if (signals.staleReferenceSignal) families.add('stale_reference_and_digest');
  if (signals.completionWithoutValidation) families.add('contradictory_completion');
  if (signals.mentionsModeOrAgents) families.add('mode_and_contribution_mismatch');
  if (signals.mentionsTopology) families.add('topology_requirement_closure');
  if (signals.privacySignal) families.add('privacy_and_minimization');
  if (signals.mentionsAuthority) families.add('effect_authority_and_acceptance');
  if (signals.mentionsIndependence) families.add('independence_retry_and_dissent');
  if (signals.mentionsRecovery) families.add('recovery_settlement_supersession');
  return [...families].sort();
}

function dispositionFor(ref, signals) {
  if (signals.kind === 'visual_evidence') return 'binary_metadata_only';
  if (/\b(?:generated|retrieval|cache)\b/i.test(ref)) return 'generated_non_authoritative';
  if (signals.privacySignal) return 'sanitize_then_derive';
  if (/\b(?:archive|histor|completed)\b/i.test(ref)) return 'historical_non_authoritative';
  return 'eligible_structural_source';
}

function increment(target, key) {
  target[key] = (target[key] || 0) + 1;
}

function corpusInventory() {
  const tracked = trackedPlanRefs();
  const records = filesBelow(PLAN_ROOT).map(file => {
    const ref = repositoryRef(file);
    const bytes = fs.readFileSync(file);
    const kind = mediaClass(ref);
    const signals = structureSignals(ref, textFor(bytes, kind), kind);
    return {
      ref,
      pathDigest: sha256(ref),
      contentDigest: sha256(bytes),
      tracked: tracked.has(ref),
      bytes: bytes.length,
      kind,
      signals,
      families: familiesFor(signals),
      disposition: dispositionFor(ref, signals),
    };
  });
  return { records, tracked };
}

function syntheticRequest(template, record, index) {
  const request = JSON.parse(JSON.stringify(template));
  const caseId = record.pathDigest.slice('sha256:'.length, 'sha256:'.length + 16);
  request.requestRevision = `evaluation:plan-corpus:${caseId}:r1`;
  request.objectiveRevision = `evaluation:plan-corpus-objective:${caseId}:r1`;
  request.engineeringContext.engineeringObjective.objectiveRef = `objective:plan-corpus:${caseId}`;
  request.engineeringContext.engineeringObjective.problemRef = `problem:plan-corpus:${caseId}`;
  request.routingFactsRef = `routing-facts:plan-corpus:${index + 1}`;
  return request;
}

function derivedExpressionEvaluation(records) {
  const template = JSON.parse(fs.readFileSync(REQUEST_FIXTURE_REF));
  const compositionBytes = fs.readFileSync(COMPOSITION_REF);
  const composition = JSON.parse(compositionBytes);
  const representatives = [];
  for (let index = 0; index < 18; index += 1) {
    const family = CASE_FAMILIES[index % CASE_FAMILIES.length];
    const record =
      records.find(item => item.families.includes(family)) ?? records[index % records.length];
    representatives.push({ record, family });
  }
  const mutationCoverage = Object.fromEntries(PARTITIONS.map(([name]) => [name, 0]));
  const modeCoverage = Object.fromEntries(MODES.map(mode => [mode, 0]));
  const topologyCoverage = Object.fromEntries(TOPOLOGIES.map(topology => [topology, 0]));
  let validExpressionCount = 0;
  let omissionDetectedCount = 0;
  let staleDigestDetectedCount = 0;
  representatives.forEach(({ record, family }, index) => {
    const mode = MODES[index % MODES.length];
    const topologyRequirement = TOPOLOGIES[Math.floor(index / MODES.length) % TOPOLOGIES.length];
    increment(modeCoverage, mode);
    increment(topologyCoverage, topologyRequirement);
    const request = syntheticRequest(template, record, index);
    const requestBytes = Buffer.from(`${JSON.stringify(request)}\n`);
    const projection = buildProjectionFixture({
      request,
      composition,
      requestRef: REQUEST_FIXTURE_REF,
      compositionRef: COMPOSITION_REF,
      requestBytes,
      compositionBytes,
      mode,
      topologyRequirement,
      projectionId: `projection:plan-corpus:${family}:${index + 1}`,
    });
    const findings = validateExpression({
      request,
      composition,
      projection,
      requestRef: REQUEST_FIXTURE_REF,
      compositionRef: COMPOSITION_REF,
      requestBytes,
      compositionBytes,
    });
    if (findings.length === 0) validExpressionCount += 1;

    const [partition, expectedPrefix] = PARTITIONS[index % PARTITIONS.length];
    const omitted = JSON.parse(JSON.stringify(projection));
    omitted[partition].pop();
    omitted.integrity.digest = projectionDigest(omitted);
    const omissionFindings = validateExpression({
      request,
      composition,
      projection: omitted,
      requestRef: REQUEST_FIXTURE_REF,
      compositionRef: COMPOSITION_REF,
      requestBytes,
      compositionBytes,
    });
    if (omissionFindings.some(finding => finding.startsWith(expectedPrefix))) {
      omissionDetectedCount += 1;
      mutationCoverage[partition] += 1;
    }

    const stale = JSON.parse(JSON.stringify(projection));
    stale.requestBinding.requestDigest = `sha256:${'1'.repeat(64)}`;
    stale.integrity.digest = projectionDigest(stale);
    const staleFindings = validateExpression({
      request,
      composition,
      projection: stale,
      requestRef: REQUEST_FIXTURE_REF,
      compositionRef: COMPOSITION_REF,
      requestBytes,
      compositionBytes,
    });
    if (staleFindings.includes('binding.request_digest')) staleDigestDetectedCount += 1;
  });
  return {
    derivedCaseCount: representatives.length,
    validExpressionCount,
    omissionDetectedCount,
    staleDigestDetectedCount,
    modeCoverage,
    topologyCoverage,
    mutationCoverage,
  };
}

function evaluatePlanCorpus() {
  const { records } = corpusInventory();
  if (records.length === 0) throw new Error('docs/plan corpus is empty');
  const mediaClasses = {};
  const tracking = { committed: 0, working_tree_candidate: 0 };
  const sanitizationDispositions = {};
  const caseFamilyMemberships = Object.fromEntries(CASE_FAMILIES.map(family => [family, 0]));
  const privacySignals = { phone: 0, email: 0, absolutePath: 0, runtimeHandle: 0 };
  const contractSignals = {
    entry: 0,
    ownership: 0,
    output: 0,
    completion: 0,
    validation: 0,
    retry: 0,
    stop: 0,
    successor: 0,
    settlement: 0,
    rollback: 0,
  };
  let bytes = 0;
  for (const record of records) {
    bytes += record.bytes;
    increment(mediaClasses, record.kind);
    increment(tracking, record.tracked ? 'committed' : 'working_tree_candidate');
    increment(sanitizationDispositions, record.disposition);
    for (const family of record.families) caseFamilyMemberships[family] += 1;
    for (const key of Object.keys(privacySignals)) {
      if (record.signals[key]) privacySignals[key] += 1;
    }
    for (const key of Object.keys(contractSignals)) {
      if (record.signals.contractSignals[key]) contractSignals[key] += 1;
    }
  }
  const sourceSetDigest = sha256(
    records.map(record => `${record.ref}\0${record.contentDigest}`).join('\n'),
  );
  const committedSourceSetDigest = sha256(
    records
      .filter(record => record.tracked)
      .map(record => `${record.ref}\0${record.contentDigest}`)
      .join('\n'),
  );
  return {
    kind: 'request-execution-expression-plan-corpus-shadow-report/v1',
    schemaVersion: 1,
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsExecutionEvidence: false,
    corpus: {
      rootRef: 'docs/plan',
      fileCount: records.length,
      byteCount: bytes,
      tracking,
      mediaClasses,
      sourceSetDigest,
      committedSourceSetDigest,
    },
    privacy: {
      rawBodiesRetained: false,
      rawMatchesRetained: false,
      sourcePathsRetainedInReport: false,
      privacySignals,
      sanitizationDispositions,
    },
    structuralCoverage: {
      contractSignals,
      caseFamilyMemberships,
    },
    expressionEvaluation: derivedExpressionEvaluation(records),
    recommendation: 'continue_report_only_shadow',
    invalidationConditions: [
      'docs_plan_membership_or_bytes_change',
      'request_expression_contract_or_checker_change',
      'composition_revision_change',
      'privacy_detection_policy_change',
      'case_family_semantics_change',
    ],
    limitations: [
      'structural signals do not decide whether a historical plan is semantically correct',
      'synonym drift may create false holds until an independently accepted normalization policy exists',
      'binary and prototype files contribute metadata only',
      'external link freshness and accepted outcomes are not inferred',
      'the report creates no runtime, effect, acceptance, promotion, or settlement authority',
    ],
  };
}

if (require.main === module) {
  try {
    process.stdout.write(`${JSON.stringify(evaluatePlanCorpus(), null, 2)}\n`);
  } catch (error) {
    process.stderr.write(`evaluation_error:${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = {
  CASE_FAMILIES,
  MODES,
  PARTITIONS,
  TOPOLOGIES,
  evaluatePlanCorpus,
};
