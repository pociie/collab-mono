import assert from 'node:assert/strict';
import test from 'node:test';
import { taskEvidenceSchema } from './contracts.mjs';
import { createTaskEvidence, evidenceDigest } from './evidence.mjs';

test('normalizes task execution into subject-bound digest evidence', () => {
  const report = createTaskEvidence({
    subject: { gitSha: 'abc123', repository: 'owner/repo', branch: 'feature' },
    pipelineId: 'ci-governance-policy',
    pipelineRunId: '42',
    profileId: 'pr',
    decisionKind: 'merge_admission',
    taskId: 'typecheck',
    required: true,
    declaredExecutionMode: 'affected',
    resolvedExecutionMode: 'full',
    openSsfEvidenceMaxAgeSeconds: null,
    command: ['node', 'typecheck.mjs'],
    affectedContext: { mode: 'full', reason: 'global impact' },
    result: { status: 'passed', exitCode: 0, error: null, signal: null },
    timing: {
      startedAt: new Date('2026-08-27T00:00:00.000Z'),
      finishedAt: new Date('2026-08-27T00:01:00.000Z'),
      durationMs: 60000,
    },
  });

  assert.equal(taskEvidenceSchema.safeParse(report).success, true);
  assert.equal(report.subject.gitSha, 'abc123');
  assert.equal(report.input.resolvedExecutionMode, 'full');
  assert.deepEqual(report.limitations, []);
  assert.match(report.contract.revisionDigest, /^[a-f0-9]{64}$/);
  assert.equal(evidenceDigest({ stable: true }), evidenceDigest({ stable: true }));
});
