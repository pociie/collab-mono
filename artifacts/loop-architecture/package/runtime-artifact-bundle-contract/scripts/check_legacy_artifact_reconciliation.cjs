#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');

const DIGEST = /^sha256:[0-9a-f]{64}$/;
const PORTABLE_SOURCE = /^\.collab\/artifacts\/[A-Za-z0-9._/-]+$/;
const PORTABLE_TARGET = /^\.collab\/artifacts\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)$/;
const PORTABLE_PATH = /^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[A-Za-z0-9._/-]+$/;
const FORBIDDEN_TEXT =
  /(?:\/Users\/[A-Za-z0-9._-]+|\/home\/[A-Za-z0-9._-]+|[A-Za-z]:\\Users\\|term_[0-9a-f]{8,}|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i;

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function digestManifest(manifest) {
  const copy = JSON.parse(JSON.stringify(manifest));
  if (copy.integrity) delete copy.integrity.manifestDigest;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonicalize(copy)))
    .digest('hex')}`;
}

function check(manifest) {
  const findings = [];
  const add = (code, message) => findings.push({ code, message });
  if (manifest.kind !== 'legacy-artifact-reconciliation/v1' || manifest.schemaVersion !== 1)
    add('identity', 'kind and schemaVersion must identify v1');
  if (manifest.authorityEffect !== 'none') add('authority_effect', 'authorityEffect must be none');
  if (!manifest.bridgeId || Number.isNaN(Date.parse(manifest.observedAt)))
    add('observation_identity', 'bridgeId and an ISO observedAt are required');
  if (FORBIDDEN_TEXT.test(JSON.stringify(manifest)))
    add(
      'nonportable_value',
      'manifest must not contain machine paths, email-like values, or runtime terminal handles',
    );

  const source = manifest.source || {};
  if (
    !PORTABLE_SOURCE.test(source.relativeRoot || '') ||
    (source.relativeRoot || '').split('/').includes('..')
  )
    add('source_root', 'source root must be canonical and repository-relative');
  if (source.layout !== 'legacy_phase_root')
    add('source_layout', 'source layout must be legacy_phase_root');
  if (source.selectionPolicy !== 'root_files_and_phase_directories_only')
    add('selection_policy', 'legacy inspection must exclude canonical run directories');
  for (const field of [
    'fileCount',
    'logicalBytes',
    'symlinkCount',
    'excludedEntryCount',
    'jsonFileCount',
    'malformedJsonCount',
    'lifecycleControlFileCount',
  ]) {
    if (!Number.isInteger(source[field]) || source[field] < 0)
      add('source_count', `${field} must be a non-negative integer`);
  }
  if (!DIGEST.test(source.sourceSetDigest || ''))
    add('source_digest', 'sourceSetDigest must be sha256');
  if (!source.snapshotRef) add('snapshot_ref', 'source snapshotRef is required');
  if (
    source.jsonFileCount > source.fileCount ||
    source.malformedJsonCount > source.jsonFileCount ||
    source.lifecycleControlFileCount > source.fileCount
  )
    add('source_count_relation', 'source counts are inconsistent');
  const largestFiles = Array.isArray(source.largestFiles) ? source.largestFiles : [];
  if (largestFiles.length > 10)
    add('largest_file_bound', 'largestFiles must contain at most ten entries');
  for (const entry of largestFiles) {
    if (
      !PORTABLE_PATH.test(entry?.path || '') ||
      !Number.isInteger(entry?.bytes) ||
      entry.bytes < 0 ||
      !DIGEST.test(entry?.digest || '')
    )
      add('largest_file_entry', 'largestFiles entries require portable path, bytes, and digest');
  }

  const phases = Array.isArray(manifest.phaseSummaries) ? manifest.phaseSummaries : [];
  if (phases.reduce((sum, item) => sum + (item.fileCount || 0), 0) !== source.fileCount)
    add('phase_file_total', 'phase file counts must equal source fileCount');
  if (phases.reduce((sum, item) => sum + (item.logicalBytes || 0), 0) !== source.logicalBytes)
    add('phase_byte_total', 'phase bytes must equal source logicalBytes');
  const phaseNames = phases.map(item => item.phase);
  if (
    phases.some(
      item =>
        !/^(phase-[0-9]+|unclassified)$/.test(item?.phase || '') ||
        !Number.isInteger(item?.fileCount) ||
        item.fileCount < 0 ||
        !Number.isInteger(item?.logicalBytes) ||
        item.logicalBytes < 0,
    )
  )
    add('phase_shape', 'phase summaries require a bounded phase name and non-negative counts');
  if (
    new Set(phaseNames).size !== phaseNames.length ||
    phaseNames.join('\0') !== phaseNames.slice().sort().join('\0')
  )
    add('phase_order', 'phase summaries must be unique and sorted');

  const sanitation = manifest.sanitation || {};
  const findingCounts = sanitation.findingCounts || {};
  if (
    ['terminal_handle', 'machine_local_path', 'email_like'].some(
      key => !Number.isInteger(findingCounts[key]) || findingCounts[key] < 0,
    )
  )
    add('sanitation_counts', 'sanitation finding counts must be non-negative integers');
  const sensitiveCount = ['terminal_handle', 'machine_local_path', 'email_like'].reduce(
    (sum, key) => sum + (Number.isInteger(findingCounts[key]) ? findingCounts[key] : 0),
    0,
  );
  if (sanitation.contentIncluded !== false)
    add('content_boundary', 'reconciliation must not include source contents');
  if ((sensitiveCount === 0) !== (sanitation.status === 'ready'))
    add('sanitation_status', 'sanitation status must match aggregate finding counts');
  if (
    !Number.isInteger(sanitation.affectedFileCount) ||
    sanitation.affectedFileCount < 0 ||
    sanitation.affectedFileCount > source.fileCount
  )
    add('affected_files', 'affectedFileCount must be within the source population');

  const target = manifest.target || {};
  const targetMatch = PORTABLE_TARGET.exec(target.generatedArtifactRoot || '');
  if (!targetMatch || targetMatch[1] !== target.workId || targetMatch[2] !== target.runId)
    add('target_root', 'target root must equal .collab/artifacts/<workId>/<runId>');
  const compatible =
    sanitation.status === 'ready' && source.symlinkCount === 0 && source.malformedJsonCount === 0;
  if ((target.qualification === 'bridge_candidate') !== compatible)
    add('qualification', 'bridge qualification must match sanitation, symlink, and JSON validity');

  const properties = manifest.propertySummary || {};
  for (const field of [
    'parsedJsonCount',
    'topLevelKindCoverageCount',
    'topLevelIntegrityCoverageCount',
    'recursivePropertyCount',
    'maximumDepth',
    'maximumTopLevelProperties',
    'maximumJsonBytes',
  ]) {
    if (!Number.isInteger(properties[field]) || properties[field] < 0)
      add('property_count', `${field} must be a non-negative integer`);
  }
  if (properties.parsedJsonCount + source.malformedJsonCount !== source.jsonFileCount)
    add('json_parse_total', 'parsed and malformed JSON counts must equal jsonFileCount');
  if (
    properties.topLevelKindCoverageCount > properties.parsedJsonCount ||
    properties.topLevelIntegrityCoverageCount > properties.parsedJsonCount
  )
    add('property_coverage', 'top-level coverage cannot exceed parsed JSON count');
  if (properties.maximumTopLevelProperties > properties.recursivePropertyCount)
    add('property_relation', 'maximum top-level properties cannot exceed recursive properties');
  if (properties.maximumJsonBytes > source.logicalBytes)
    add('property_bytes', 'maximum JSON bytes cannot exceed source logical bytes');

  const currentness = manifest.currentness || {};
  if (
    !['completed_claim', 'accepted_candidate', 'partial_history', 'unknown'].includes(
      currentness.historicalDisposition,
    ) ||
    !['unassessed', 'current', 'stale', 'incompatible', 'deferred'].includes(
      currentness.currentQualification,
    )
  )
    add('currentness_shape', 'currentness disposition and qualification must use closed values');
  if (currentness.runtimeEffect !== 'none') add('runtime_effect', 'runtimeEffect must be none');
  if (!currentness.requalificationOwner)
    add('requalification_owner', 'requalification owner is required');
  if (
    currentness.currentQualification === 'current' &&
    (!DIGEST.test(currentness.acceptedCandidateDigest || '') ||
      !currentness.acceptedAtRevision ||
      (currentness.invalidatedBy || []).length)
  )
    add('currentness_proof', 'current qualification requires accepted identity and no invalidator');
  if (currentness.currentQualification === 'stale' && !(currentness.invalidatedBy || []).length)
    add('stale_invalidator', 'stale qualification requires invalidatedBy');

  if (
    manifest.integrity?.algorithm !== 'sha256' ||
    !DIGEST.test(manifest.integrity?.manifestDigest || '')
  )
    add('integrity_shape', 'integrity must contain a sha256 manifest digest');
  else if (manifest.integrity.manifestDigest !== digestManifest(manifest))
    add('integrity_mismatch', 'manifest digest does not match canonical content');
  return findings;
}

function main() {
  const inputIndex = process.argv.indexOf('--input');
  if (inputIndex < 0 || !process.argv[inputIndex + 1]) {
    process.stderr.write(
      'usage: check_legacy_artifact_reconciliation.cjs --input <manifest.json> [--format json]\n',
    );
    process.exitCode = 2;
    return;
  }
  const manifest = JSON.parse(fs.readFileSync(process.argv[inputIndex + 1], 'utf8'));
  const findings = check(manifest);
  const result = {
    kind: 'legacy-artifact-reconciliation-check/v1',
    authorityEffect: 'none',
    valid: findings.length === 0,
    findings,
  };
  if (
    process.argv.includes('--format') &&
    process.argv[process.argv.indexOf('--format') + 1] === 'json'
  )
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  else
    process.stdout.write(
      `${result.valid ? 'PASS' : 'FAIL'} legacy artifact reconciliation (${findings.length} findings)\n${findings.map(item => `- ${item.code}: ${item.message}`).join('\n')}${findings.length ? '\n' : ''}`,
    );
  if (findings.length) process.exitCode = 1;
}

if (require.main === module) main();
module.exports = { check, digestManifest };
