#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/runtime-artifact-bundle.schema.json'), 'utf8'),
);
const CLOSED_STATES = new Set(['completed', 'settled', 'archived']);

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

function computedDigest(manifest) {
  const copy = JSON.parse(JSON.stringify(manifest));
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.manifestDigest;
  const encoded = JSON.stringify(canonicalize(copy));
  return `sha256:${crypto.createHash('sha256').update(encoded).digest('hex')}`;
}

function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}

function schemaFindings(manifest) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(SCHEMA);
  if (validate(manifest)) return [];
  return (validate.errors || []).map(error =>
    issue(
      'schema',
      error.message || 'schema validation failed',
      error.instancePath ? `$${error.instancePath.replaceAll('/', '.')}` : '$',
    ),
  );
}

function semanticFindings(manifest) {
  const findings = [];
  const root = manifest.boundary?.generatedArtifactRoot || '';
  const memoryRoot = manifest.boundary?.mutableStateRoot || '';
  if (
    root === memoryRoot ||
    root.startsWith(`${memoryRoot}/`) ||
    memoryRoot.startsWith(`${root}/`)
  ) {
    findings.push(
      issue(
        'state_artifact_root_overlap',
        'mutable state and generated artifact roots must not overlap',
        '$.boundary',
      ),
    );
  }

  const artifacts = Array.isArray(manifest.artifacts) ? manifest.artifacts : [];
  const artifactPaths = artifacts.map(entry => entry?.path).filter(Boolean);
  if (new Set(artifactPaths).size !== artifactPaths.length) {
    findings.push(issue('duplicate_artifact_path', 'artifact paths must be unique', '$.artifacts'));
  }
  const artifactByFullRef = new Map(artifacts.map(entry => [`${root}/${entry.path}`, entry]));
  const artifactByPath = new Map(artifacts.map(entry => [entry?.path, entry]));
  const representationEdges = new Map();
  for (const artifact of artifacts) {
    const extensionMediaType = artifact?.path?.endsWith('.json')
      ? 'application/json'
      : artifact?.path?.endsWith('.md')
        ? 'text/markdown'
        : artifact?.path?.endsWith('.html')
          ? 'text/html'
          : null;
    if (artifact?.mediaType && artifact.mediaType !== extensionMediaType) {
      findings.push(
        issue(
          'artifact_media_type_mismatch',
          `artifact mediaType must match its file extension: ${artifact?.path}`,
          '$.artifacts',
        ),
      );
    }
    if (extensionMediaType !== 'application/json') {
      if (artifact?.role !== 'output' || artifact?.digestScope !== 'serialized_bytes') {
        findings.push(
          issue(
            'expression_artifact_boundary_invalid',
            `Markdown and HTML are output views with serialized-byte digests only: ${artifact?.path}`,
            '$.artifacts',
          ),
        );
      }
      const representation = artifact?.representation;
      if (!representation) {
        findings.push(
          issue(
            'expression_representation_missing',
            `non-JSON output requires representation metadata: ${artifact?.path}`,
            '$.artifacts',
          ),
        );
      } else {
        const sources = representation.sourceArtifactPaths || [];
        representationEdges.set(artifact.path, sources);
        for (const sourcePath of sources) {
          if (sourcePath === artifact.path || !artifactByPath.has(sourcePath)) {
            findings.push(
              issue(
                'expression_source_invalid',
                `representation source must resolve to a distinct bundle artifact: ${artifact.path} -> ${sourcePath}`,
                '$.artifacts',
              ),
            );
            continue;
          }
          const sourceRepresentation = artifactByPath.get(sourcePath)?.representation;
          if (sourceRepresentation) {
            if (sourceRepresentation.semanticArtifactId !== representation.semanticArtifactId) {
              findings.push(
                issue(
                  'expression_semantic_identity_mismatch',
                  `linked expression views must preserve semanticArtifactId: ${artifact.path} -> ${sourcePath}`,
                  '$.artifacts',
                ),
              );
            }
            const sourceUnits = new Set(sourceRepresentation.semanticUnitRefs || []);
            const targetUnits = new Set(representation.semanticUnitRefs || []);
            const omittedUnits = new Set(representation.omittedSemanticUnitRefs || []);
            const missingUnits = [...sourceUnits].filter(unit => !targetUnits.has(unit));
            if (representation.fidelity === 'lossless_declared' && missingUnits.length) {
              findings.push(
                issue(
                  'lossless_expression_semantic_unit_mismatch',
                  `lossless representation must preserve source semantic units: ${artifact.path}`,
                  '$.artifacts',
                ),
              );
            }
            if (
              representation.fidelity === 'lossy_disclosed' &&
              missingUnits.some(unit => !omittedUnits.has(unit))
            ) {
              findings.push(
                issue(
                  'lossy_expression_omission_undisclosed',
                  `lossy representation must disclose every omitted source semantic unit: ${artifact.path}`,
                  '$.artifacts',
                ),
              );
            }
          }
        }
        if (representation.representationRole !== 'authored_explanation' && sources.length === 0) {
          findings.push(
            issue(
              'derived_expression_source_missing',
              `derived representation requires at least one source artifact: ${artifact.path}`,
              '$.artifacts',
            ),
          );
        }
        if (
          representation.fidelity === 'lossless_declared' &&
          (representation.omittedSemanticUnitRefs || []).length > 0
        ) {
          findings.push(
            issue(
              'lossless_expression_has_omissions',
              `lossless representation cannot declare omitted semantic units: ${artifact.path}`,
              '$.artifacts',
            ),
          );
        }
      }
    }
  }
  function representationHasCycle(start, current, visited) {
    for (const next of representationEdges.get(current) || []) {
      if (!representationEdges.has(next)) continue;
      if (next === start) return true;
      if (visited.has(next)) continue;
      visited.add(next);
      if (representationHasCycle(start, next, visited)) return true;
    }
    return false;
  }
  for (const artifactPath of representationEdges.keys()) {
    if (representationHasCycle(artifactPath, artifactPath, new Set([artifactPath]))) {
      findings.push(
        issue(
          'expression_source_cycle',
          `representation source graph must be acyclic: ${artifactPath}`,
          '$.artifacts',
        ),
      );
    }
  }
  const components = [
    ...(manifest.composition?.loopEntries || []),
    ...(manifest.composition?.agentEntries || []),
  ];
  const componentIds = components.map(entry => entry?.id).filter(Boolean);
  if (new Set(componentIds).size !== componentIds.length) {
    findings.push(
      issue(
        'duplicate_component_id',
        'loop and agent component ids must be unique',
        '$.composition',
      ),
    );
  }
  for (const component of components) {
    if (component?.origin === 'reusable_source' && !component.ref?.startsWith('artifacts/')) {
      findings.push(
        issue(
          'reusable_component_outside_source_root',
          `reusable component must point at artifacts/**: ${component.ref}`,
          '$.composition',
        ),
      );
    }
    if (
      component?.origin === 'loop_local_source' &&
      !component.ref?.startsWith('artifacts/agent-loop/')
    ) {
      findings.push(
        issue(
          'loop_local_component_outside_loop_root',
          `loop-local component must point at artifacts/agent-loop/**: ${component.ref}`,
          '$.composition',
        ),
      );
    }
    if (component?.origin === 'dynamic_blueprint') {
      const artifact = artifactByFullRef.get(component.ref);
      if (!artifact || !['loop_blueprint', 'agent_blueprint'].includes(artifact.role)) {
        findings.push(
          issue(
            'dynamic_component_artifact_missing',
            `dynamic component ref must resolve to a blueprint artifact in this bundle: ${component.ref}`,
            '$.composition',
          ),
        );
      } else if (artifact.digest !== component.digest) {
        findings.push(
          issue(
            'dynamic_component_digest_mismatch',
            `dynamic component digest must match artifact entry: ${component.id}`,
            '$.composition',
          ),
        );
      }
    }
  }

  const loopIds = new Set((manifest.composition?.loopEntries || []).map(entry => entry?.id));
  const agentIds = new Set((manifest.composition?.agentEntries || []).map(entry => entry?.id));
  const trace = manifest.executionTrace || {};
  const executionBinding = artifactByFullRef.get(trace.workExecutionBindingRef);
  if (!executionBinding || executionBinding.role !== 'execution_binding') {
    findings.push(
      issue(
        'work_execution_binding_missing',
        'execution trace must resolve one execution_binding artifact in this bundle',
        '$.executionTrace.workExecutionBindingRef',
      ),
    );
  }
  if (!loopIds.has(trace.workflow?.rootLoopId)) {
    findings.push(
      issue(
        'workflow_root_loop_missing',
        'execution workflow rootLoopId must resolve to a selected loop component',
        '$.executionTrace.workflow.rootLoopId',
      ),
    );
  }

  const worktrees = Array.isArray(trace.worktrees) ? trace.worktrees : [];
  const worktreeRefs = worktrees.map(entry => entry?.worktreeRef).filter(Boolean);
  if (new Set(worktreeRefs).size !== worktreeRefs.length) {
    findings.push(
      issue(
        'duplicate_worktree_ref',
        'worktree trace refs must be unique',
        '$.executionTrace.worktrees',
      ),
    );
  }
  const worktreeByRef = new Map(worktrees.map(entry => [entry?.worktreeRef, entry]));
  const rootWorktree = worktreeByRef.get(manifest.sourceSnapshot?.worktreeRef);
  if (!rootWorktree || rootWorktree.branchRef !== manifest.sourceSnapshot?.branchRef) {
    findings.push(
      issue(
        'source_worktree_trace_missing',
        'source snapshot worktree and branch must resolve to the execution worktree topology',
        '$.sourceSnapshot',
      ),
    );
  }
  for (const worktree of worktrees) {
    if (
      worktree?.parentWorktreeRef &&
      (!worktreeByRef.has(worktree.parentWorktreeRef) ||
        worktree.parentWorktreeRef === worktree.worktreeRef)
    ) {
      findings.push(
        issue(
          'worktree_parent_invalid',
          `worktree parent must resolve to a distinct worktree: ${worktree?.worktreeRef}`,
          '$.executionTrace.worktrees',
        ),
      );
    }
    const visited = new Set();
    let cursor = worktree;
    while (cursor?.parentWorktreeRef) {
      if (visited.has(cursor.worktreeRef)) {
        findings.push(
          issue(
            'worktree_topology_cycle',
            `worktree topology must be acyclic: ${worktree?.worktreeRef}`,
            '$.executionTrace.worktrees',
          ),
        );
        break;
      }
      visited.add(cursor.worktreeRef);
      cursor = worktreeByRef.get(cursor.parentWorktreeRef);
    }
  }

  const producerByRef = new Map();
  const tracePathOwners = new Map();
  function registerProducer(entry, kind, refField) {
    const ref = entry?.[refField];
    if (producerByRef.has(ref)) {
      findings.push(
        issue(
          'duplicate_producer_ref',
          `execution producer refs must be unique: ${ref}`,
          '$.executionTrace',
        ),
      );
      return;
    }
    producerByRef.set(ref, { kind, entry });
    for (const artifactPath of entry?.artifactPaths || []) {
      if (tracePathOwners.has(artifactPath)) {
        findings.push(
          issue(
            'artifact_multiple_producers',
            `artifact path must have exactly one trace producer: ${artifactPath}`,
            '$.executionTrace',
          ),
        );
      } else {
        tracePathOwners.set(artifactPath, ref);
      }
      if (!artifactPaths.includes(artifactPath)) {
        findings.push(
          issue(
            'trace_artifact_missing',
            `producer trace references an undeclared artifact: ${artifactPath}`,
            '$.executionTrace',
          ),
        );
      }
    }
  }

  for (const assignment of trace.assignments || []) {
    registerProducer(assignment, 'assignment', 'assignmentRef');
    if (!loopIds.has(assignment?.loopId) || !agentIds.has(assignment?.agentId)) {
      findings.push(
        issue(
          'assignment_component_missing',
          `assignment must resolve loop and agent components: ${assignment?.assignmentRef}`,
          '$.executionTrace.assignments',
        ),
      );
    }
    const worktree = worktreeByRef.get(assignment?.worktreeRef);
    if (!worktree || worktree.branchRef !== assignment?.branchRef) {
      findings.push(
        issue(
          'assignment_worktree_branch_mismatch',
          `assignment worktree and branch must resolve together: ${assignment?.assignmentRef}`,
          '$.executionTrace.assignments',
        ),
      );
    }
    if (
      typeof assignment?.mutableStateRef !== 'string' ||
      !assignment.mutableStateRef.startsWith(`${memoryRoot}/`)
    ) {
      findings.push(
        issue(
          'assignment_state_outside_memory_root',
          `assignment mutable state must remain under bundle mutableStateRoot: ${assignment?.assignmentRef}`,
          '$.executionTrace.assignments',
        ),
      );
    }
  }
  for (const activity of trace.activities || []) {
    registerProducer(activity, 'workflow_activity', 'activityRef');
    if (!loopIds.has(activity?.loopId)) {
      findings.push(
        issue(
          'activity_loop_missing',
          `workflow activity must resolve a loop component: ${activity?.activityRef}`,
          '$.executionTrace.activities',
        ),
      );
    }
    const worktree = worktreeByRef.get(activity?.worktreeRef);
    if (!worktree || worktree.branchRef !== activity?.branchRef) {
      findings.push(
        issue(
          'activity_worktree_branch_mismatch',
          `workflow activity worktree and branch must resolve together: ${activity?.activityRef}`,
          '$.executionTrace.activities',
        ),
      );
    }
  }
  for (const artifact of artifacts) {
    const producer = producerByRef.get(artifact?.producerRef);
    if (
      !producer ||
      producer.kind !== artifact?.producerKind ||
      tracePathOwners.get(artifact?.path) !== artifact?.producerRef
    ) {
      findings.push(
        issue(
          'artifact_producer_trace_mismatch',
          `artifact must resolve to exactly one matching execution producer: ${artifact?.path}`,
          '$.artifacts',
        ),
      );
    }
    if (
      ['agent_blueprint', 'assignment_projection', 'output'].includes(artifact?.role) &&
      artifact?.producerKind !== 'assignment'
    ) {
      findings.push(
        issue(
          'agent_artifact_requires_assignment',
          `agent work artifact must be produced by a traced assignment: ${artifact?.path}`,
          '$.artifacts',
        ),
      );
    }
  }

  const state = manifest.lifecycle?.state;
  const roles = new Set(artifacts.map(entry => entry?.role));
  if (CLOSED_STATES.has(state)) {
    for (const role of ['execution_binding', 'validation', 'settlement', 'improvement_review']) {
      if (!roles.has(role)) {
        findings.push(
          issue(
            'closed_bundle_artifact_missing',
            `closed bundle requires artifact role: ${role}`,
            '$.artifacts',
          ),
        );
      }
    }
    if (!manifest.lifecycle?.completionRef || !manifest.lifecycle?.settlementRef) {
      findings.push(
        issue(
          'closed_bundle_reference_missing',
          'closed bundle requires completionRef and settlementRef',
          '$.lifecycle',
        ),
      );
    }
    if (manifest.reuseReview?.status !== 'completed' || !manifest.reuseReview?.outputRef) {
      findings.push(
        issue(
          'closed_bundle_improvement_review_missing',
          'closed bundle requires a completed reuse review and output ref',
          '$.reuseReview',
        ),
      );
    }
  }
  if (
    ['settled', 'archived'].includes(state) &&
    manifest.lifecycle?.terminalResources?.activeCount !== 0
  ) {
    findings.push(
      issue(
        'settled_bundle_has_active_resources',
        'settled or archived bundles cannot report active terminal resources',
        '$.lifecycle.terminalResources.activeCount',
      ),
    );
  }

  const candidateGroups = [
    ...(manifest.reuseReview?.loopCandidates || []),
    ...(manifest.reuseReview?.agentCandidates || []),
    ...(manifest.reuseReview?.skillCandidates || []),
  ];
  const hasPromotionCandidate = candidateGroups.some(
    candidate => candidate?.disposition === 'promotion_candidate',
  );
  for (const candidate of candidateGroups) {
    if (
      candidate?.disposition === 'promotion_candidate' &&
      (candidate.evidenceRefs || []).length === 0
    ) {
      findings.push(
        issue(
          'promotion_candidate_evidence_missing',
          `promotion candidate requires evidence refs: ${candidate.id}`,
          '$.reuseReview',
        ),
      );
    }
  }
  if (hasPromotionCandidate && !roles.has('promotion_review')) {
    findings.push(
      issue(
        'promotion_review_artifact_missing',
        'promotion candidates require a separate promotion_review artifact',
        '$.artifacts',
      ),
    );
  }

  const observedDigest = manifest.integrity?.manifestDigest;
  const expectedDigest = computedDigest(manifest);
  if (observedDigest !== expectedDigest) {
    findings.push(
      issue(
        'integrity_digest_mismatch',
        `manifestDigest must equal ${expectedDigest}`,
        '$.integrity.manifestDigest',
      ),
    );
  }
  return findings;
}

function checkManifest(manifest) {
  return [...schemaFindings(manifest), ...semanticFindings(manifest)].sort((left, right) =>
    `${left.pointer}:${left.id}:${left.reason}`.localeCompare(
      `${right.pointer}:${right.id}:${right.reason}`,
    ),
  );
}

function reportFor(file, manifest) {
  const findings = checkManifest(manifest);
  return {
    schemaVersion: 'runtime-artifact-bundle-report/v1',
    status: 'report_only',
    file,
    acceptedAsEvidence: findings.length === 0,
    findings,
  };
}

function main(argv) {
  const args = [...argv];
  const digestOnly = args.includes('--digest-only');
  const pretty = args.includes('--pretty');
  const positional = args.filter(arg => !arg.startsWith('--'));
  if (positional.length !== 1) {
    process.stderr.write(
      'usage: check_runtime_artifact_bundle.cjs [--pretty] [--digest-only] <manifest.json>\n',
    );
    return 2;
  }
  const file = path.resolve(positional[0]);
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (digestOnly) {
    process.stdout.write(`${computedDigest(manifest)}\n`);
    return 0;
  }
  const report = reportFor(file, manifest);
  process.stdout.write(`${JSON.stringify(report, null, pretty ? 2 : 0)}\n`);
  return report.acceptedAsEvidence ? 0 : 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { checkManifest, computedDigest, reportFor };
