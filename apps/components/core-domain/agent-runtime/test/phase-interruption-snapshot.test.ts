import { describe, expect, it } from 'vitest';
import {
  projectAgentRuntimePhaseInterruptionSnapshot,
  type AgentRuntimePhaseInterruptionMaterial,
} from '../read-model.js';

describe('projectAgentRuntimePhaseInterruptionSnapshot', () => {
  it('projects report-only interruption material without hidden runtime ownership', () => {
    const interruptions: readonly AgentRuntimePhaseInterruptionMaterial[] = [
      {
        kind: 'approval_required',
        owner: 'chat_gateway',
        status: 'waiting_resume',
        summary: 'Approval material is required before publication.',
        requiredNextAction: 'Wait for recorded approval settlement.',
        resumeMaterial: {
          phaseId: 'chat-gateway-prompt-run-phase-projection',
          owner: 'chat_gateway',
          evidenceRefs: ['pre_execution_interruption_snapshot'],
          policyRefs: ['approval_policy'],
          requiredNextAction: 'Resume after approval settlement is available.',
        },
      },
    ];

    const snapshot = projectAgentRuntimePhaseInterruptionSnapshot({
      phaseId: 'chat-gateway-prompt-run-phase-projection',
      phaseName: 'Chat Gateway Prompt Run Phase Projection',
      interruptions,
    });

    expect(snapshot).toEqual({
      phaseId: 'chat-gateway-prompt-run-phase-projection',
      phaseName: 'Chat Gateway Prompt Run Phase Projection',
      interruptions: [
        {
          ...interruptions[0],
          source: 'report_only',
        },
      ],
      findingCount: 0,
      source: 'report_only',
    });
    expect(snapshot.interruptions).not.toBe(interruptions);
    expect(snapshot.interruptions[0]?.resumeMaterial).not.toBe(interruptions[0]?.resumeMaterial);
    expect(snapshot.interruptions[0]?.resumeMaterial.evidenceRefs).not.toBe(
      interruptions[0]?.resumeMaterial.evidenceRefs,
    );
  });

  it('keeps advisory finding counts separate from lifecycle state', () => {
    expect(projectAgentRuntimePhaseInterruptionSnapshot({
      phaseId: 'agent-runtime-preparation',
      interruptions: [],
      findings: ['missing_resume_material'],
    })).toMatchObject({
      phaseId: 'agent-runtime-preparation',
      interruptions: [],
      findingCount: 1,
      source: 'report_only',
    });
  });
});
