import { describe, expect, it } from 'vitest';
import { PromptRunContextAssemblySettlement } from '../index.js';

describe('PromptRunContextAssemblySettlement', () => {
  it('settles route missing context requirements into requested refs and trace input', () => {
    const settlement = PromptRunContextAssemblySettlement.fromRoute({
      route: {
        missingRequirementKinds: ['plan'],
        contextEvidence: {
          id: 'route-1',
          requiredKinds: ['plan'],
          missingKinds: ['plan'],
        },
      },
      sourcesByRequirement: {
        plan: [
          {
            kind: 'workspace_directory',
            path: 'docs/plan',
            label: 'Planning documents',
          },
        ],
      },
      existingRefs: [
        {
          kind: 'chat_message',
          id: 'msg-1',
          label: 'Original request',
          excerpt: 'Need refactor',
          content: 'Need refactor',
        },
      ],
    });

    expect(settlement.requestedContextRefs()).toEqual([
      {
        kind: 'chat_message',
        id: 'msg-1',
        label: 'Original request',
        excerpt: 'Need refactor',
        content: 'Need refactor',
      },
      {
        kind: 'workspace_directory',
        path: 'docs/plan',
        name: 'Planning documents',
        role: 'context',
      },
    ]);
    expect(settlement.contextEvidenceTraceInput()).toEqual({
      routeContext: {
        id: 'route-1',
        requiredKinds: ['plan'],
        missingKinds: ['plan'],
      },
      refs: [
        {
          kind: 'workspace_directory',
          path: 'docs/plan',
          name: 'Planning documents',
          role: 'context',
        },
      ],
      decisions: [
        expect.objectContaining({
          requirementKind: 'plan',
          sourceKind: 'workspace_directory',
          status: 'loaded',
        }),
      ],
    });
  });

  it('keeps routes without missing requirements empty', () => {
    const settlement = PromptRunContextAssemblySettlement.fromRoute({
      route: {
        missingRequirementKinds: [],
        contextEvidence: {
          id: 'route-1',
          requiredKinds: [],
          missingKinds: [],
        },
      },
      sourcesByRequirement: {
        plan: [
          {
            kind: 'workspace_directory',
            path: 'docs/plan',
            label: 'Planning documents',
          },
        ],
      },
    });

    expect(settlement.requestedContextRefs()).toEqual([]);
    expect(settlement.contextEvidenceTraceInput()).toEqual({
      routeContext: {
        id: 'route-1',
        requiredKinds: [],
        missingKinds: [],
      },
      refs: [],
      decisions: [],
    });
  });
});
