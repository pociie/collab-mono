import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { evaluateQualification } from './qualification.js';

const fixture = (): Record<string, unknown> =>
  JSON.parse(
    readFileSync(
      resolve(
        '../../../artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/orca-orchestration-qualification.failed.example.json',
      ),
      'utf8',
    ),
  ) as Record<string, unknown>;

describe('evaluateQualification', () => {
  it('preserves the closed-unsuccessful Orca fixture', () => {
    expect(evaluateQualification(fixture())).toEqual({
      ok: true,
      status: 'closed_unsuccessful',
      stageCounts: { failed: 3, not_applicable: 0, unknown: 6, verified: 4 },
      providerFailureConfirmed: false,
      authorityEffect: 'none',
      issues: [],
    });
  });

  it('does not promote unknown required stages', () => {
    const value = fixture();
    value.status = 'qualified';
    expect(evaluateQualification(value).issues).toContain(
      'qualified requires every required stage to be verified',
    );
  });

  it('keeps release and archive independent', () => {
    const value = fixture();
    const stages = value.stages as Array<Record<string, unknown>>;
    const archive = stages.find(stage => stage.stage === 'evidence_archived');
    expect(archive).toBeDefined();
    if (archive) {
      archive.result = 'verified';
      delete archive.failure;
    }
    expect(evaluateQualification(value).issues).toContain(
      'archiveResult must match the evidence_archived stage',
    );
  });

  it.each([
    ['terminalHandle', 'term_123456abcdef'],
    ['promptBody', 'private prompt'],
    ['note', '/Users/example/private/file.json'],
    ['note', 'ghp_1234567890abcdefghij'],
  ])('rejects private portable content in %s', (key, content) => {
    const value = fixture();
    value[key] = content;
    expect(evaluateQualification(value).ok).toBe(false);
  });

  it('requires provider-failure proof to match root cause', () => {
    const value = fixture();
    value.providerFailureConfirmed = true;
    expect(evaluateQualification(value).issues).toContain(
      'providerFailureConfirmed must exactly match a confirmed provider root cause',
    );
  });

  it('requires an explicit provider-failure confirmation boolean', () => {
    const value = fixture();
    delete value.providerFailureConfirmed;
    expect(evaluateQualification(value).issues).toContain(
      'providerFailureConfirmed must be boolean',
    );
  });

  it('fails closed for a non-record input', () => {
    const report = evaluateQualification(null);
    expect(report.ok).toBe(false);
    expect(report.status).toBe('invalid');
    expect(report.issues).toContain('kind must be tool-adapter-qualification/v1');
    expect(report.issues).toContain('stages must be an array');
  });

  it('reports malformed stage, root-cause, evidence and fallback vocabulary', () => {
    const value = fixture();
    value.authorityEffect = 'grant';
    value.requiredStages = ['not_a_stage', 'not_a_stage'];
    value.stop = { initiatedBy: 'nobody', terminal: 'yes', reasonCode: '' };
    value.rootCause = { status: 'certain', owner: 'runtime', code: '' };
    value.evidencePolicy = {
      rawEvidence: 'portable',
      portableProjection: 'raw',
      archiveResult: 'implied',
    };
    value.fallback = { selected: 'shell', reasonCodes: ['same', 'same'] };
    const stages = value.stages as Array<Record<string, unknown>>;
    stages[0] = { stage: 'invalid', result: 'verified', evidenceRefs: [] };
    stages[1] = {
      stage: 'session_reported',
      result: 'unknown',
      evidenceRefs: [],
      failure: { category: 'provider_magic', detailCode: 'INVALID-DETAIL' },
    };

    const report = evaluateQualification(value);
    expect(report.ok).toBe(false);
    expect(report.authorityEffect).toBe('invalid');
    expect(report.issues).toContain('requiredStages must use unique canonical lifecycle stages');
    expect(report.issues).toContain('rootCause.status is invalid');
    expect(report.issues).toContain('evidencePolicy.archiveResult is invalid');
    expect(report.issues).toContain('fallback.selected is invalid');
  });

  it('rejects failure payloads on verified stages and terminal incomplete records', () => {
    const value = fixture();
    value.status = 'incomplete';
    (value.stop as Record<string, unknown>).terminal = true;
    const stages = value.stages as Array<Record<string, unknown>>;
    stages[0].failure = { category: 'degraded', detailCode: 'unexpected_failure' };
    const report = evaluateQualification(value);
    expect(report.issues).toContain('process_started verified must not contain a failure');
    expect(report.issues).toContain(
      'incomplete requires unverified evidence and a non-terminal observation',
    );
  });
});
