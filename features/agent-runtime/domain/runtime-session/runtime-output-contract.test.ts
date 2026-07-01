import { describe, expect, it } from 'vitest';
import {
  ChatRuntimeRouteRequirement,
  RuntimeAgentOutputRecord,
  RuntimeOutputEvidence,
  runtimeOutputContractOf,
  RuntimeWorkflowOutputPurpose,
  RuntimeWorkspaceEditPlanningNeed,
} from './index.js';

describe('RuntimeOutputContractModel', () => {
  it('provides the default empty runtime output as an isolated domain record', () => {
    const record = RuntimeAgentOutputRecord.emptyText();
    const firstRead = record.output();

    expect(firstRead).toEqual({
      kind: 'text',
      content: '',
      summary: 'No runtime output was produced.',
    });

    (firstRead as { content: string }).content = 'mutated';

    expect(record.output()).toEqual({
      kind: 'text',
      content: '',
      summary: 'No runtime output was produced.',
    });
  });

  it('expresses text output as the default final answer contract', () => {
    const contract = runtimeOutputContractOf({ kind: 'text', summary: 'plain answer' });

    expect(contract.requiresStructuredGeneration()).toBe(false);
    expect(contract.requiresHumanApproval()).toBe(false);
    expect(contract.requiresVerification()).toBe(false);
    expect(contract.declaresOutputContract()).toBe(true);
    expect(contract.requirement().snapshot()).toEqual({
      kind: 'text',
      requiresStructuredGeneration: false,
      requiresHumanApproval: false,
      requiresVerification: false,
      workflowExpectedOutput: 'final_answer',
    });
    expect(contract.workflowExpectedOutput()).toBe('final_answer');
    expect(contract.outputFromText('done')).toEqual({
      kind: 'text',
      content: 'done',
      summary: 'plain answer',
    });
    expect(contract.toRuntimeDto()).toEqual({
      kind: 'text',
      summary: 'plain answer',
    });
  });

  it('adds schema prompt discipline for structured output contracts', () => {
    const contract = runtimeOutputContractOf({
      kind: 'structured',
      schemaName: 'TEST_SCHEMA',
      schema: { type: 'object', properties: { ok: { type: 'boolean' } } },
    });

    expect(contract.requiresStructuredGeneration()).toBe(true);
    expect(contract.declaresOutputContract()).toBe(true);
    expect(contract.requirement().snapshot()).toEqual({
      kind: 'structured',
      requiresStructuredGeneration: true,
      requiresHumanApproval: false,
      requiresVerification: false,
      workflowExpectedOutput: 'final_answer',
    });
    expect(contract.structuredOutput()).toEqual({
      schemaName: 'TEST_SCHEMA',
      schema: { type: 'object', properties: { ok: { type: 'boolean' } } },
    });
    expect(contract.promptFor('USER: test')).toContain('Return only one valid JSON object');
    expect(contract.outputFromStructuredValue({ ok: true })).toEqual({
      kind: 'structured',
      value: { ok: true },
      summary: 'TEST_SCHEMA',
    });
    expect(contract.toRuntimeDto()).toEqual({
      kind: 'structured',
      schemaName: 'TEST_SCHEMA',
      schema: { type: 'object', properties: { ok: { type: 'boolean' } } },
    });
  });

  it('keeps structured schema and output values isolated from caller mutation', () => {
    const schema: Record<string, unknown> = {
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
      },
      generatedAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    const contract = runtimeOutputContractOf({
      kind: 'structured',
      schemaName: 'ISOLATED_SCHEMA',
      schema,
    });

    (schema.properties as Record<string, unknown>).mutated = { type: 'string' };
    (schema.generatedAt as Date).setUTCFullYear(2030);

    const structuredOutput = contract.structuredOutput()!;
    const runtimeDto = contract.toRuntimeDto() as { schema: Record<string, unknown> };
    const output = contract.outputFromStructuredValue({
      ok: true,
      nested: { count: 1 },
      generatedAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    (structuredOutput.schema.properties as Record<string, unknown>).returnedMutation = { type: 'number' };
    (runtimeDto.schema.properties as Record<string, unknown>).dtoMutation = {
      type: 'null',
    };
    ((output as { value: { nested: { count: number }; generatedAt: Date } }).value.nested).count = 99;
    ((output as { value: { generatedAt: Date } }).value.generatedAt).setUTCFullYear(2030);

    expect(contract.structuredOutput()!.schema).toEqual({
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
      },
      generatedAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    expect((contract.toRuntimeDto() as { schema: Record<string, unknown> }).schema).toEqual({
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
      },
      generatedAt: new Date('2026-01-01T00:00:00.000Z'),
    });
  });

  it('treats workspace edit plans as approval and verification gated output', () => {
    const contract = runtimeOutputContractOf({ kind: 'workspace_edit_plan', requiresApproval: true });
    const verificationEvidence = contract.requirement().verificationEvidence();
    const verificationEvidenceSnapshot = verificationEvidence.snapshot();

    expect(contract.requiresHumanApproval()).toBe(true);
    expect(contract.requiresVerification()).toBe(true);
    expect(verificationEvidence.required()).toBe(true);
    expect(verificationEvidence.evidenceIds()).toEqual(['output_contract.requires_verification']);
    expect(verificationEvidence.snapshot()).toEqual({
      required: true,
      evidenceIds: ['output_contract.requires_verification'],
    });
    (verificationEvidenceSnapshot.evidenceIds as string[]).push('mutated');

    expect(verificationEvidence.evidenceIds()).toEqual(['output_contract.requires_verification']);
    expect(contract.requirement().verificationEvidenceIds()).toEqual(['output_contract.requires_verification']);
    expect(contract.requirement().snapshot()).toEqual({
      kind: 'workspace_edit_plan',
      requiresStructuredGeneration: false,
      requiresHumanApproval: true,
      requiresVerification: true,
      workflowExpectedOutput: 'workspace_edit_plan',
    });
    expect(contract.workflowExpectedOutput()).toBe('workspace_edit_plan');
    expect(contract.outputFromText('plan')).toEqual({
      kind: 'workspace_edit_plan',
      value: 'plan',
      summary: 'workspace edit plan',
      requiresApproval: true,
    });
    expect(contract.toRuntimeDto()).toEqual({
      kind: 'workspace_edit_plan',
      requiresApproval: true,
    });
  });

  it('answers whether route or output material requires workspace edit planning', () => {
    const textOutput = runtimeOutputContractOf({ kind: 'text' });
    const workspaceOutput = runtimeOutputContractOf({ kind: 'workspace_edit_plan', requiresApproval: true });
    const modelResponseRoute = ChatRuntimeRouteRequirement.from({
      route: 'model_response',
      requiresWorkspaceRoot: false,
      requiresWorkspaceEditApprovalHook: false,
      producesWorkspaceEditPlan: false,
      requiredCapabilities: [],
    });
    const workspaceRoute = ChatRuntimeRouteRequirement.from({
      route: 'workspace_edit_plan',
      requiresWorkspaceRoot: true,
      requiresWorkspaceEditApprovalHook: true,
      producesWorkspaceEditPlan: true,
      requiredCapabilities: ['workspace.edit.proposal'],
    });

    expect(RuntimeWorkspaceEditPlanningNeed.from({
      route: modelResponseRoute,
      output: textOutput,
    }).required()).toBe(false);
    expect(RuntimeWorkspaceEditPlanningNeed.from({
      route: workspaceRoute,
      output: textOutput,
    }).required()).toBe(true);
    expect(RuntimeWorkspaceEditPlanningNeed.from({
      route: modelResponseRoute,
      output: workspaceOutput,
    }).required()).toBe(true);
  });

  it('expresses workflow output purpose before workspace edit planning decisions reuse it', () => {
    const finalAnswerPurpose = RuntimeWorkflowOutputPurpose.from('final_answer');
    const workspaceEditPurpose = RuntimeWorkflowOutputPurpose.from('workspace_edit_plan');

    expect(finalAnswerPurpose.expectedOutputKind()).toBe('final_answer');
    expect(finalAnswerPurpose.requiresWorkspaceEditPlanning()).toBe(false);
    expect(workspaceEditPurpose.expectedOutputKind()).toBe('workspace_edit_plan');
    expect(workspaceEditPurpose.requiresWorkspaceEditPlanning()).toBe(true);
  });

  it('packages reusable workflow evidence for output contracts', () => {
    const outputEvidence = RuntimeOutputEvidence.fromContract({
      kind: 'workspace_edit_plan',
      schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
      requiresApproval: true,
    });
    const modelResponseRoute = ChatRuntimeRouteRequirement.from({
      route: 'model_response',
      requiresWorkspaceRoot: false,
      requiresWorkspaceEditApprovalHook: false,
      producesWorkspaceEditPlan: false,
      requiredCapabilities: [],
    });

    expect(outputEvidence.kindLabel()).toBe('workspace_edit_plan');
    expect(outputEvidence.schemaName()).toBe('WORKSPACE_EDIT_PLAN_SCHEMA');
    expect(outputEvidence.declaresContract()).toBe(true);
    expect(outputEvidence.verificationEvidence().snapshot()).toEqual({
      required: true,
      evidenceIds: ['output_contract.requires_verification'],
    });
    expect(outputEvidence.taskProfileMaterial()).toMatchObject({
      kind: 'workspace_edit_plan',
      hasContract: true,
    });
    expect(outputEvidence.taskProfileMaterial().verification.snapshot()).toEqual({
      required: true,
      evidenceIds: ['output_contract.requires_verification'],
    });
    expect(outputEvidence.workspaceEditPlanningNeed(modelResponseRoute).required()).toBe(true);
  });
});
