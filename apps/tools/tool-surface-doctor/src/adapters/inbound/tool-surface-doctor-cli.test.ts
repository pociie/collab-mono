import { describe, expect, it } from 'vitest';

import { EvaluateQualification } from '../../application/evaluate-qualification.js';
import type { ToolSurfaceInspectionPort } from '../../application/tool-surface-inspection-port.js';
import { InspectToolSurface } from '../../application/tool-surface-inspection-port.js';
import { ToolSurfaceDoctorCli, type CliFilePort } from './tool-surface-doctor-cli.js';

const validRecord = {
  kind: 'tool-adapter-qualification/v1',
  qualificationId: 'qualification:test',
  adapterRef: 'adapter:test',
  adapterRevision: 1,
  targetClass: 'target:test',
  observedAt: '2026-08-20T10:00:00Z',
  status: 'qualified',
  requiredStages: ['process_started'],
  stages: [
    'process_started',
    'session_reported',
    'protocol_initialized',
    'capabilities_negotiated',
    'agent_ready',
    'input_accepted',
    'task_acknowledged',
    'executing',
    'output_verified',
    'completion_observed',
    'dispatch_closed',
    'evidence_archived',
    'resource_released',
  ].map(stage => ({ stage, result: 'verified', evidenceRefs: [`evidence:${stage}`] })),
  stop: { initiatedBy: 'none', terminal: false, reasonCode: 'not_stopped' },
  rootCause: { status: 'unproven', owner: 'unknown', code: 'no_failure' },
  providerFailureConfirmed: false,
  evidencePolicy: {
    rawEvidence: 'private_only',
    portableProjection: 'sanitized',
    archiveResult: 'verified',
  },
  fallback: { selected: 'none', reasonCodes: [] },
  authorityEffect: 'none',
};

const files: CliFilePort = {
  byteLength: async () => JSON.stringify(validRecord).length,
  readUtf8: async () => JSON.stringify(validRecord),
};
const inspection: ToolSurfaceInspectionPort = {
  inspect: async profile => ({
    kind: 'tool-surface-inspection/v1',
    profile,
    observedAt: '2026-08-20T10:00:00.000Z',
    surfaces: {},
    limitations: ['read_only'],
    authorityEffect: 'none',
  }),
};

const cli = (): ToolSurfaceDoctorCli =>
  new ToolSurfaceDoctorCli(files, new EvaluateQualification(), new InspectToolSurface(inspection));

describe('ToolSurfaceDoctorCli', () => {
  it('declares a report-only capability surface', async () => {
    const result = await cli().execute(['capabilities', '--json']);
    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({
      authorityEffect: 'none',
      effects: ['read_only'],
    });
  });

  it('evaluates a qualification record', async () => {
    const result = await cli().execute(['evaluate', '--input', 'record.json', '--json']);
    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({ ok: true, status: 'qualified' });
  });

  it('routes bounded inspection', async () => {
    const result = await cli().execute(['inspect', '--profile', 'orca-codex', '--json']);
    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({
      profile: 'orca-codex',
      authorityEffect: 'none',
    });
  });

  it('fails closed on missing json mode or unsupported profile', async () => {
    expect((await cli().execute(['capabilities'])).exitCode).toBe(2);
    expect((await cli().execute(['inspect', '--profile', 'other', '--json'])).exitCode).toBe(2);
  });

  it('fails closed on an unknown command and oversized input', async () => {
    expect((await cli().execute(['unknown', '--json'])).exitCode).toBe(2);
    const oversized: CliFilePort = {
      byteLength: async () => 1024 * 1024 + 1,
      readUtf8: async () => '',
    };
    const subject = new ToolSurfaceDoctorCli(
      oversized,
      new EvaluateQualification(),
      new InspectToolSurface(inspection),
    );
    expect((await subject.execute(['evaluate', '--input', 'large.json', '--json'])).exitCode).toBe(
      2,
    );
  });
});
