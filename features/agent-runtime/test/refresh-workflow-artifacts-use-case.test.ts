import { describe, expect, it } from 'vitest';
import {
  createRefreshWorkflowArtifactsUseCase,
  type WorkflowArtifactRefreshAssembly,
  type WorkflowArtifactRefreshOutcomeAssembly,
} from '../application/use-cases/refresh-workflow-artifacts-use-case.js';
import type { WorkflowDeclarationRepository } from '../application/ports/outbound/repositories.js';
import {
  flowDeclared,
  workflowScriptEdited,
  type WorkflowDeclaration,
} from '../domain/workflow-declaration/index.js';

describe('createRefreshWorkflowArtifactsUseCase', () => {
  it('refreshes generated workflow artifacts through the workflow declaration domain', () => {
    const declaration = workflowScriptEdited(flowDeclared(
      'flow-refresh',
      'planner',
      'reviewer',
      {
        trigger: 'on risky change',
        content: 'share implementation summary',
        reviewGate: 'approval required',
        conflictRule: 'planner wins',
      },
    ), 'stale script');
    const saved: WorkflowDeclaration[] = [];
    const repository: WorkflowDeclarationRepository = {
      findById: id => (id === declaration.id ? declaration : undefined),
      findAll: () => [declaration],
      save: next => saved.push(next),
    };

    expect(createRefreshWorkflowArtifactsUseCase(repository).conduct({
      declarationId: 'flow-refresh',
    })).toEqual({ declarationId: 'flow-refresh' });
    expect(saved).toHaveLength(1);
    expect(saved[0]!.artifacts.workflowScript).toContain('workflow "flow-refresh"');
    expect(saved[0]!.artifacts.workflowScript).not.toBe('stale script');
    expect(saved[0]!.artifacts.markdownDoc).toContain('share implementation summary');
  });

  it('fails fast when the workflow declaration does not exist', () => {
    const repository: WorkflowDeclarationRepository = {
      findById: () => undefined,
      findAll: () => [],
      save: () => {},
    };

    expect(() => createRefreshWorkflowArtifactsUseCase(repository).conduct({
      declarationId: 'missing',
    })).toThrow('WorkflowDeclaration not found: missing');
  });

  it('assembles refreshed declaration and outcome through injected collaborators', () => {
    const declaration = flowDeclared(
      'flow-injected-refresh',
      'planner',
      'reviewer',
      {
        trigger: 'on risky change',
        content: 'share implementation summary',
        reviewGate: 'approval required',
        conflictRule: 'planner wins',
      },
    );
    const saved: WorkflowDeclaration[] = [];
    const received: unknown[] = [];
    const repository: WorkflowDeclarationRepository = {
      findById: id => (id === declaration.id ? declaration : undefined),
      findAll: () => [declaration],
      save: next => saved.push(next),
    };
    const refreshAssembler: WorkflowArtifactRefreshAssembly = {
      assemble(input) {
        received.push({
          stage: 'refresh',
          declarationId: input.declaration.id,
        });
        return workflowScriptEdited(input.declaration, 'injected refreshed script');
      },
    };
    const outcomeAssembler: WorkflowArtifactRefreshOutcomeAssembly = {
      assemble(input) {
        received.push({
          stage: 'outcome',
          declarationId: input.declarationId,
        });
        return {
          declarationId: `${input.declarationId}:projected`,
        };
      },
    };

    expect(createRefreshWorkflowArtifactsUseCase(repository, {
      refreshAssembler,
      outcomeAssembler,
    }).conduct({
      declarationId: 'flow-injected-refresh',
    })).toEqual({ declarationId: 'flow-injected-refresh:projected' });
    expect(saved[0]?.artifacts.workflowScript).toBe('injected refreshed script');
    expect(received).toEqual([
      {
        stage: 'refresh',
        declarationId: 'flow-injected-refresh',
      },
      {
        stage: 'outcome',
        declarationId: 'flow-injected-refresh',
      },
    ]);
  });
});
