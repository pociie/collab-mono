import { describe, expect, it } from 'vitest';
import { editOperationSourceIntentFromCandidate } from './editOperationSourceCandidate';
import type { SourcePatchCandidate } from './sourceCandidateModel';

describe('edit operation source candidate', () => {
  it('classifies layout edit candidates as CSS layout source intents without opening source apply', () => {
    const intent = editOperationSourceIntentFromCandidate(
      candidate({
        sourceAdapter: 'layout-edit',
        editStrategy: 'flex-order',
        layoutContextSummary: 'parent:flex · target:block',
        guardrailLevel: 'responsive-layout-review',
        status: 'approval-required',
      }),
    );

    expect(intent).toMatchObject({
      schemaVersion: 'design-editor/edit-operation-source-intent/v1',
      candidateId: 'candidate-edit',
      family: 'css-layout',
      strategy: 'flex-order',
      exactPatchRequired: true,
      sourceApplyAllowed: false,
      writesSource: false,
      requiredApproval: 'responsive-source-contract',
    });
  });

  it('classifies text, asset, and delete edits as source-mapping-gated JSX intents', () => {
    expect(
      editOperationSourceIntentFromCandidate(
        candidate({
          sourceAdapter: 'text-replace',
          editStrategy: 'text-replace',
          guardrailLevel: 'structural-review',
          status: 'blocked',
        }),
      ),
    ).toMatchObject({
      family: 'jsx-text',
      requiredApproval: 'runtime-data-review',
      sourceApplyAllowed: false,
      writesSource: false,
    });

    expect(
      editOperationSourceIntentFromCandidate(
        candidate({
          sourceAdapter: 'asset-replace',
          editStrategy: 'asset-replace',
          guardrailLevel: 'structural-review',
          status: 'blocked',
        }),
      ),
    ).toMatchObject({
      family: 'jsx-asset',
      requiredApproval: 'runtime-data-review',
      sourceApplyAllowed: false,
      writesSource: false,
    });

    expect(
      editOperationSourceIntentFromCandidate(
        candidate({
          sourceAdapter: 'icon-replace',
          editStrategy: 'icon-replace',
          guardrailLevel: 'structural-review',
          status: 'blocked',
        }),
      ),
    ).toMatchObject({
      family: 'jsx-icon',
      requiredApproval: 'runtime-data-review',
      sourceApplyAllowed: false,
      writesSource: false,
    });

    expect(
      editOperationSourceIntentFromCandidate(
        candidate({
          sourceAdapter: 'component-replace',
          editStrategy: 'component-replace',
          guardrailLevel: 'structural-review',
          status: 'blocked',
        }),
      ),
    ).toMatchObject({
      family: 'jsx-component',
      requiredApproval: 'coordinator-structural-review',
      sourceApplyAllowed: false,
      writesSource: false,
    });

    expect(
      editOperationSourceIntentFromCandidate(
        candidate({
          editStrategy: 'structural-delete-proposal',
          property: 'data-design-structural-proposal',
          guardrailLevel: 'structural-review',
          status: 'blocked',
        }),
      ),
    ).toMatchObject({
      family: 'jsx-structure',
      requiredApproval: 'coordinator-structural-review',
      sourceApplyAllowed: false,
      writesSource: false,
    });
  });
});

function candidate(overrides: Partial<SourcePatchCandidate>): SourcePatchCandidate {
  return {
    id: 'candidate-edit',
    nodeId: 'runtime-risk-overview',
    targetSelector: "[data-component='runtime-risk-overview']",
    operationKind: 'inline-style',
    property: 'transform',
    value: 'translate(24px, 8px)',
    targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
    guardrailChecks: ['preview-review-accepted', 'source-approval-required'],
    guardrailLevel: 'responsive-layout-review',
    sourceRisk: 'medium',
    status: 'approval-required',
    sourceApplyAllowed: false,
    reason: 'Candidate fixture.',
    ...overrides,
  };
}
