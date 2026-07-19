import { describe, expect, it } from 'vitest';
import { sourceCandidatesFromPreviewRequest } from '../source/sourceCandidateModel';
import { anatomyGraphForNode, targetById } from './modulePriorityAnatomy';
import {
  buildSelectionActionPreviewRequest,
  selectionActionsForTarget,
} from './selectionActionModel';

describe('selection action model', () => {
  it('exposes preview-safe actions and a structural proposal action for source-scoped targets', () => {
    const graph = anatomyGraphForNode('system-status-strip');
    const labelTarget = targetById(graph, 'system-status-strip/label');

    const actions = selectionActionsForTarget(labelTarget);

    expect(actions.map(action => [action.id, action.enabled])).toEqual([
      ['highlight', true],
      ['hide-preview', false],
      ['show-preview', false],
      ['delete-proposal', true],
    ]);
  });

  it('builds structural proposal preview operations that remain source-apply blocked', () => {
    const graph = anatomyGraphForNode('system-status-strip');
    const labelTarget = targetById(graph, 'system-status-strip/label');
    if (!labelTarget) throw new Error('Missing status label target.');

    const request = buildSelectionActionPreviewRequest(labelTarget, 'delete-proposal');
    const candidates = sourceCandidatesFromPreviewRequest(request, labelTarget);

    expect(request.operations[0]).toMatchObject({
      kind: 'attribute-toggle',
      property: 'data-design-structural-proposal',
      value: 'delete',
      enabled: true,
    });
    expect(candidates[0]).toMatchObject({
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      status: 'blocked',
      sourceApplyAllowed: false,
      targetFile: 'apps/tools/agent-runtime-observer/src/components/status/SystemStatusStrip.tsx',
    });
  });
});
