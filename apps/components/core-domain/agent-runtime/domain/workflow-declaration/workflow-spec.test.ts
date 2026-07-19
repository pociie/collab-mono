import { describe, expect, it } from 'vitest';
import {
  WorkflowDeclarationPresence,
  flowDeclared,
  WorkflowSpecModel,
} from './index.js';

describe('WorkflowSpecBehavior', () => {
  it('requires a workflow declaration as domain material before runtime collaboration', () => {
    const declaration = flowDeclared('flow-runtime', 'agent-a', 'agent-b', {
      trigger: 'approved',
      content: 'handoff content',
      reviewGate: 'review',
      conflictRule: 'prefer latest',
    });
    const presence = WorkflowDeclarationPresence.from({
      declarationId: declaration.id,
      declaration,
    });
    const selected = presence.declaration();

    (selected as unknown as {
      artifacts: { workflowScript: string };
    }).artifacts.workflowScript = 'mutated';

    expect(presence.declaration().artifacts.workflowScript).toContain('workflow "flow-runtime"');
    expect(() => WorkflowDeclarationPresence.from({
      declarationId: 'missing-flow',
    }).declaration()).toThrow('WorkflowDeclaration not found: missing-flow');
  });

  it('describes routing and context behavior as a reusable value object', () => {
    const model = WorkflowSpecModel.default().merge({
      trigger: 'approval_required',
      context: 'full_mission',
      autoRoute: false,
    });
    const behavior = model.behavior();

    expect(behavior.requiresApproval()).toBe(true);
    expect(behavior.passesFullContext()).toBe(true);
    expect(behavior.requiresUpstreamCompletion()).toBe(false);
    expect(behavior.prefersDynamicRouting()).toBe(false);
    expect(behavior.allowsAutoRouting()).toBe(false);
    expect(behavior.snapshot()).toEqual({
      requiresApproval: true,
      passesFullContext: true,
      requiresUpstreamCompletion: false,
      prefersDynamicRouting: false,
      allowsAutoRouting: false,
    });
    expect(model.requiresApproval()).toBe(true);
    expect(model.isFullContextPass()).toBe(true);
    expect(model.allowsAutoRouting()).toBe(false);
  });

  it('keeps upstream and dynamic routing predicates as wrappers over behavior', () => {
    const upstream = WorkflowSpecModel.default().merge({
      trigger: 'upstream_complete',
    });
    const dynamic = WorkflowSpecModel.default().merge({
      trigger: 'always',
    });

    expect(upstream.behavior().requiresUpstreamCompletion()).toBe(true);
    expect(upstream.requiresUpstreamCompletion()).toBe(true);
    expect(dynamic.behavior().prefersDynamicRouting()).toBe(true);
    expect(dynamic.prefersDynamicRouting()).toBe(true);
  });
});
