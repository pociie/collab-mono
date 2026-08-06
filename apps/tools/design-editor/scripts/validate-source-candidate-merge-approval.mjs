import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertCandidateMergeIntegrity } from '../../agent-runtime-observer/scripts/source-candidate-merge-integrity.mjs';

// Ajv exposes its Draft 2020 constructor through a package-internal entry.
// `createRequire` keeps the external package entry distinct from repository
// generated-output imports guarded by governance fitness.
const require = createRequire(import.meta.url);
const Ajv2020 = require('ajv/dist/2020.js').default;

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const args = process.argv.slice(2);
const runId =
  args.find(arg => !arg.startsWith('--')) || '2026-07-09-module-priority-preview-scaffold';
const artifactRoot =
  args.find(arg => arg.startsWith('--artifact-root='))?.slice('--artifact-root='.length) ??
  '.collab.artifact/tools/design-editor/runs';
const runDir = path.resolve(repoRoot, artifactRoot, runId);
const reportPath = path.join(runDir, 'source-candidate-merge-approval-validation-report.json');
const markdownPath = path.join(runDir, 'source-candidate-merge-approval-validation-report.md');

const errors = [];
const [workPackets, proposal, approval, approvalSchema] = await Promise.all([
  readJson('source-candidate-work-packets.json', errors),
  readJson('source-candidate-merge-proposal.json', errors),
  readJson('source-candidate-merge-approval.json', errors),
  readSchema('source-candidate-merge-approval.schema.json', errors),
]);

if (approval && approvalSchema) {
  const validate = new Ajv2020({ allErrors: true }).compile(approvalSchema);
  if (!validate(approval)) {
    errors.push(
      ...(validate.errors ?? []).map(error => ({
        path: error.instancePath || '$',
        message: error.message ?? 'Schema validation failed.',
      })),
    );
  }
}

if (workPackets && proposal && approval) {
  try {
    assertCandidateMergeIntegrity({ workPackets, proposal, approval });
  } catch (error) {
    errors.push({ path: '$chain', message: messageFrom(error) });
  }
}

const status = errors.length === 0 ? 'pass' : 'fail';
const report = {
  schemaVersion: 'schema-validation-report/v1',
  id: `source-candidate-merge-approval-validation-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  summary: {
    artifactCount: 3,
    schemaCount: approvalSchema ? 1 : 0,
    passedCount: status === 'pass' ? 1 : 0,
    failedCount: status === 'pass' ? 0 : 1,
    errorCount: errors.length,
  },
  validations: [
    {
      id: 'source-candidate-merge-approval-chain',
      artifact: path.relative(repoRoot, path.join(runDir, 'source-candidate-merge-approval.json')),
      schema: 'docs/plan/design/editor-model/source-candidate-merge-approval.schema.json',
      mode: 'cross-artifact-exact-chain',
      status,
      errorCount: errors.length,
      errors,
    },
  ],
  assertions: {
    allArtifactsParsed: Boolean(workPackets && proposal && approval),
    approvalSchemaValidated: Boolean(approval && approvalSchema && status === 'pass'),
    exactWorkProposalApprovalChainValidated: status === 'pass',
    explicitApplyStillRequired: approval?.requiresExplicitApply === true,
    approvalDoesNotWriteSource:
      approval?.writesSource === false && approval?.writesSourceApplyWorkPackets === false,
  },
  notes: [
    'This validator checks the merge approval schema and the exact work-packet to proposal to approval integrity chain.',
    'It does not write source files or source apply work packets.',
  ],
};

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
await writeFile(
  markdownPath,
  [
    '# Source Candidate Merge Approval Validation',
    '',
    `- Status: ${status}`,
    `- Run: ${runId}`,
    `- Errors: ${errors.length}`,
    '',
    errors.length > 0
      ? errors.map(error => `- ${error.path}: ${error.message}`).join('\n')
      : 'The exact approval chain is valid.',
    '',
  ].join('\n'),
  'utf8',
);

if (status === 'fail') {
  console.error(`source candidate merge approval validation failed: ${errors.length} error(s)`);
  process.exitCode = 1;
} else {
  console.log(
    `source candidate merge approval validation passed: ${path.relative(repoRoot, reportPath)}`,
  );
}

async function readJson(filename, sink) {
  try {
    return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
  } catch (error) {
    sink.push({ path: filename, message: messageFrom(error) });
    return null;
  }
}

async function readSchema(filename, sink) {
  try {
    return JSON.parse(
      await readFile(path.join(repoRoot, 'docs/plan/design/editor-model', filename), 'utf8'),
    );
  } catch (error) {
    sink.push({ path: filename, message: messageFrom(error) });
    return null;
  }
}

function messageFrom(error) {
  return error instanceof Error ? error.message : String(error);
}
