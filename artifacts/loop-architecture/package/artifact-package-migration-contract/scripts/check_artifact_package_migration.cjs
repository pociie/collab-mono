#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  CANDIDATE_REF,
  MODES,
  OLD_ROOTS,
  RELOCATIONS,
  REPO_ROOT,
  buildCandidate,
  filesBelow,
  sha,
} = require('./artifact_package_migration_model.cjs');

const SCHEMA_REF =
  'artifacts/loop-architecture/package/artifact-package-migration-contract/schemas/artifact-package-migration.schema.json';
const ALLOWED_HISTORICAL_PREFIXES = Object.freeze([
  'docs/plan/',
  'artifacts/loop-architecture/package/artifact-package-migration-contract/',
  'artifacts/loop-architecture/package/engineering-optimization-contract/vocabularies/deprecated-artifact-root-baseline.json',
  'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/examples/',
  'artifacts/loop-architecture/registry/by-admission.md',
  'artifacts/loop-architecture/package/documentation-surface-contract/vocabularies/documentation-surface-catalog.json',
  'docs/report/project-knowledge-operation/review-evidence/',
]);

const TEXT_EXTENSIONS = new Set([
  '.cjs',
  '.js',
  '.json',
  '.md',
  '.mjs',
  '.py',
  '.ts',
  '.tsx',
  '.yaml',
  '.yml',
]);

function finding(id, pathRef, reason) {
  return { id, path: pathRef || null, reason };
}

function integrityDigest(candidate) {
  const copy = JSON.parse(JSON.stringify(candidate));
  delete copy.integrity.digest;
  return sha(copy);
}

function validateTopLevelSchema(candidate) {
  const schema = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, SCHEMA_REF), 'utf8'));
  const findings = [];
  const allowed = new Set(Object.keys(schema.properties));
  for (const key of schema.required) {
    if (!(key in candidate))
      findings.push(finding('APM-SCHEMA-001', key, 'required property is missing'));
  }
  for (const key of Object.keys(candidate)) {
    if (!allowed.has(key))
      findings.push(finding('APM-SCHEMA-002', key, 'unknown top-level property'));
  }
  if (candidate.kind !== schema.properties.kind.const)
    findings.push(finding('APM-SCHEMA-003', 'kind', 'candidate kind is invalid'));
  return findings;
}

function repositoryTextFiles(root) {
  return ['artifacts', 'config', 'docs', 'governance']
    .flatMap(relative => {
      const absolute = path.join(root, relative);
      if (!fs.existsSync(absolute)) return [];
      const output = [];
      const visit = current => {
        for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
          const child = path.join(current, entry.name);
          if (entry.isDirectory()) visit(child);
          else if (entry.isFile())
            output.push(path.relative(root, child).split(path.sep).join('/'));
        }
      };
      visit(absolute);
      return output;
    })
    .sort();
}

function liveLegacyReferences(root, sourceRefs) {
  const results = [];
  for (const ref of repositoryTextFiles(root)) {
    if (ALLOWED_HISTORICAL_PREFIXES.some(prefix => ref.startsWith(prefix))) continue;
    if (!TEXT_EXTENSIONS.has(path.extname(ref))) continue;
    let text;
    try {
      text = fs.readFileSync(path.join(root, ref), 'utf8');
    } catch {
      continue;
    }
    for (const sourceRef of sourceRefs) {
      if (text.includes(sourceRef)) results.push({ ref, sourceRef });
    }
  }
  return results;
}

function evaluate(candidate, options = {}) {
  const root = options.root || REPO_ROOT;
  const filesystemChecks = options.filesystemChecks !== false;
  const findings = validateTopLevelSchema(candidate);
  if (
    candidate.status !== 'report_only_candidate' ||
    candidate.authorityEffect !== 'none' ||
    candidate.schemaVersion !== 1
  ) {
    findings.push(
      finding(
        'APM-ENVELOPE-001',
        null,
        'candidate must remain report-only v1 with no authority effect',
      ),
    );
  }
  if (!candidate.integrity || candidate.integrity.digest !== integrityDigest(candidate))
    findings.push(finding('APM-INTEGRITY-001', null, 'candidate integrity digest is invalid'));

  const expected = buildCandidate();
  const inventories = candidate.inventories || {};
  const counts = inventories.counts || {};
  for (const [key, expectedCount] of Object.entries(expected.inventories.counts)) {
    const rows = inventories[key] || [];
    if (counts[key] !== expectedCount || rows.length !== expectedCount) {
      findings.push(
        finding('APM-INVENTORY-001', key, `expected exact ${expectedCount}-entry inventory`),
      );
    }
    const expectedRefs = (expected.inventories[key] || []).map(item => item.revision.ref).sort();
    const actualRefs = rows.map(item => item.revision?.ref).sort();
    if (JSON.stringify(actualRefs) !== JSON.stringify(expectedRefs))
      findings.push(
        finding('APM-INVENTORY-001', key, 'inventory refs differ from the exact repository set'),
      );
  }
  const adoptionStatuses = new Set(['bound', 'inherited', 'not_applicable']);
  for (const row of [...(inventories.loopPackages || []), ...(inventories.agentProfiles || [])]) {
    for (const key of [
      'executionPolicy',
      'knowledgeProjection',
      'executionContext',
      'promptContract',
      'instructionAdmission',
    ]) {
      if (!adoptionStatuses.has(row.adoption?.[key]?.status))
        findings.push(
          finding(
            'APM-ADOPTION-001',
            row.revision?.ref,
            `${key} lacks a closed adoption disposition`,
          ),
        );
    }
  }

  const compositions = candidate.representativeCompositions || [];
  const modeSet = [...new Set(compositions.map(item => item.mode))].sort();
  if (JSON.stringify(modeSet) !== JSON.stringify([...MODES].sort()))
    findings.push(
      finding(
        'APM-MODE-COVERAGE-001',
        null,
        'representative compositions must cover all six modes exactly',
      ),
    );
  for (const item of compositions) {
    if (
      item.lifecycle?.selection !== 'selected_for_report_only_evaluation' ||
      !String(item.lifecycle?.activation).startsWith('unavailable_') ||
      !String(item.lifecycle?.completion).startsWith('unavailable_') ||
      !String(item.lifecycle?.acceptance).startsWith('unavailable_') ||
      !String(item.lifecycle?.convergence).startsWith('unavailable_')
    ) {
      findings.push(
        finding(
          'APM-LIFECYCLE-001',
          item.compositionId,
          'selection must not imply activation, completion, acceptance, or convergence',
        ),
      );
    }
  }

  const reuse = candidate.reusableResolution || {};
  for (const [family, state] of Object.entries(reuse.families || {})) {
    const evaluated = new Set(state.evaluatedRefs || []);
    const selected = state.selectedRefs || [];
    const excluded = (state.excluded || []).map(item => item.ref);
    if (
      selected.some(ref => !evaluated.has(ref)) ||
      excluded.some(ref => !evaluated.has(ref)) ||
      new Set([...selected, ...excluded]).size !== evaluated.size
    ) {
      findings.push(
        finding(
          'APM-REUSE-PARTITION-001',
          family,
          'selected and excluded refs must partition evaluated refs',
        ),
      );
    }
  }
  if (reuse.dynamicComposition?.selected || reuse.promotion?.status !== 'not_applicable')
    findings.push(
      finding(
        'APM-PROMOTION-001',
        null,
        'covered candidate cannot create or automatically promote a dynamic artifact',
      ),
    );

  const relocation = candidate.relocation || {};
  if (
    relocation.dualWrite !== false ||
    relocation.compatibilityDirection !== 'legacy_to_canonical_only'
  )
    findings.push(
      finding('APM-DUAL-WRITE-001', null, 'migration must be one-way with no dual write'),
    );
  if (relocation.records?.length !== RELOCATIONS.length)
    findings.push(
      finding(
        'APM-RELOCATION-COUNT-001',
        null,
        'relocation inventory must contain exactly eight records',
      ),
    );
  const bySource = new Map((relocation.records || []).map(item => [item.sourceRef, item]));
  for (const [sourceRef, destinationRef] of RELOCATIONS) {
    const row = bySource.get(sourceRef);
    if (
      !row ||
      row.destinationRef !== destinationRef ||
      row.sourceDigest !== row.destinationDigest ||
      row.contentParity !== true
    ) {
      findings.push(
        finding(
          'APM-PARITY-001',
          sourceRef,
          'source/destination identity or digest parity is invalid',
        ),
      );
      continue;
    }
    if (filesystemChecks) {
      if (fs.existsSync(path.join(root, sourceRef)))
        findings.push(finding('APM-ROOT-ABSENCE-001', sourceRef, 'legacy source still exists'));
      if (!fs.existsSync(path.join(root, destinationRef)))
        findings.push(
          finding('APM-DESTINATION-001', destinationRef, 'canonical destination is missing'),
        );
      else if (sha(fs.readFileSync(path.join(root, destinationRef))) !== row.destinationDigest)
        findings.push(
          finding(
            'APM-PARITY-001',
            destinationRef,
            'destination bytes differ from relocation digest',
          ),
        );
    }
  }
  for (const rootRow of relocation.roots || []) {
    if (rootRow.disposition !== 'retired_absent_no_recreation')
      findings.push(
        finding('APM-ROOT-ABSENCE-001', rootRow.rootRef, 'retired root disposition is invalid'),
      );
  }
  if (filesystemChecks) {
    for (const rootRef of OLD_ROOTS) {
      if (fs.existsSync(path.join(root, rootRef)))
        findings.push(finding('APM-ROOT-ABSENCE-001', rootRef, 'deprecated root must be absent'));
    }
    for (const item of liveLegacyReferences(
      root,
      RELOCATIONS.map(item => item[0]),
    ))
      findings.push(
        finding('APM-LEGACY-CONSUMER-001', item.ref, `live source still targets ${item.sourceRef}`),
      );
  }
  if (relocation.liveLegacyConsumerCount !== 0)
    findings.push(
      finding('APM-LEGACY-CONSUMER-001', null, 'candidate must report zero live legacy consumers'),
    );

  for (const measurement of candidate.measurements || []) {
    const before = measurement.before || {};
    const after = measurement.after || {};
    for (const key of [
      'files',
      'bytes',
      'recursiveObjectProperties',
      'payloadBytes',
      'liveReaderCount',
      'lookupHops',
      'parseOperations',
      'hashOperations',
      'checkOperations',
      'generatedOutputCount',
      'compatibilityBranches',
      'operatorMaintenanceUnits',
    ]) {
      if (!Number.isInteger(before[key]) || before[key] < 0)
        findings.push(
          finding('APM-MEASUREMENT-001', measurement.sliceId, `before.${key} is missing`),
        );
    }
    if (after.liveReaderCountAtLegacyRoot !== 0 || after.compatibilityBranches !== 1)
      findings.push(
        finding(
          'APM-MEASUREMENT-001',
          measurement.sliceId,
          'after state must have zero legacy readers and one compatibility branch',
        ),
      );
    if (!measurement.shiftedCost || !measurement.cacheAndDeduplication)
      findings.push(
        finding(
          'APM-MEASUREMENT-001',
          measurement.sliceId,
          'shifted and cache/deduplication cost must remain explicit',
        ),
      );
  }
  const requirementIds = new Set(
    (candidate.requirementEvidence || []).map(item => item.requirementId),
  );
  for (const id of ['P-EWO-011', 'P-EWO-012']) {
    if (!requirementIds.has(id))
      findings.push(finding('APM-REQUIREMENT-001', id, 'required migration evidence is missing'));
  }
  return findings;
}

function main() {
  const inputIndex = process.argv.indexOf('--input');
  const inputRef = inputIndex >= 0 ? process.argv[inputIndex + 1] : CANDIDATE_REF;
  const pretty = process.argv.includes('--pretty');
  let candidate;
  try {
    candidate = JSON.parse(fs.readFileSync(path.resolve(REPO_ROOT, inputRef), 'utf8'));
  } catch (error) {
    process.stderr.write(`candidate read failure: ${error.message}\n`);
    return 2;
  }
  const findings = evaluate(candidate);
  process.stdout.write(
    `${JSON.stringify(
      {
        kind: 'artifact-package-migration-check-report/v1',
        status: 'report_only',
        authorityEffect: 'none',
        candidateRef: inputRef,
        candidateDigest: candidate.integrity?.digest || null,
        valid: findings.length === 0,
        findings,
      },
      null,
      pretty ? 2 : 0,
    )}\n`,
  );
  return findings.length ? 1 : 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { evaluate, integrityDigest, liveLegacyReferences, validateTopLevelSchema };
