import { describe, expect, it } from 'vitest';
import {
  ConsensusCandidate,
  ConsensusCandidateCollection,
} from '../domain/confidence/index.js';
import {
  createProjectAgentConsensusOutputsUseCase,
  type ConsensusAgentOutputProjectionAssembly,
  type ConsensusCandidateCollectionAssembly,
} from '../application/use-cases/project-agent-consensus-outputs-use-case.js';

describe('ConsensusCandidate', () => {
  it('exposes candidate projection state as a reusable value object', () => {
    const candidate = ConsensusCandidate.fromRun({
      id: 'run-edit',
      output: {
        kind: 'workspace_edit',
        summary: 'Edit ready.',
        data: { requiresApproval: true },
      },
    });

    expect(candidate.profile().snapshot()).toEqual({
      scaffoldOnly: false,
      requiresApproval: true,
      content: 'Edit ready.',
      risks: undefined,
    });
  });

  it('projects source runs into consensus candidates through domain behavior', () => {
    expect(ConsensusCandidate.fromRun({
      id: 'run-scaffold',
      output: {
        kind: 'text',
        summary: 'Scaffold only.',
        data: { scaffoldOnly: true },
      },
    }).toOutput()).toBeUndefined();

    expect(ConsensusCandidate.fromRun({
      id: 'run-error',
      label: 'Reviewer',
      output: {
        kind: 'error',
        summary: 'Verification failed.',
      },
    }).toOutput()).toMatchObject({
      agentId: 'run-error',
      label: 'Reviewer',
      content: 'Verification failed.',
      risks: ['Verification failed.'],
      requiresApproval: false,
    });

    expect(ConsensusCandidate.fromRun({
      id: 'run-edit',
      output: {
        kind: 'workspace_edit',
        summary: 'Edit ready.',
        data: { requiresApproval: true },
      },
    }).toOutput()).toMatchObject({
      requiresApproval: true,
    });
  });

  it('keeps the project consensus use-case as a thin projection loop', () => {
    const outputs = createProjectAgentConsensusOutputsUseCase().conduct({
      runs: [{
        id: 'run-scaffold',
        output: {
          kind: 'text',
          summary: 'Scaffold only.',
          data: { scaffoldOnly: true },
        },
      }, {
        id: 'run-ready',
        label: 'Implementer',
        output: {
          kind: 'text',
          summary: 'Ready.',
          content: 'Final content.',
        },
      }],
    });

    expect(outputs).toEqual([{
      agentId: 'run-ready',
      label: 'Implementer',
      content: 'Final content.',
      risks: undefined,
      requiresApproval: false,
    }]);
  });

  it('assembles consensus candidate collection and output projection through injected collaborators', () => {
    const received: unknown[] = [];
    const collectionAssembler: ConsensusCandidateCollectionAssembly = {
      assemble(input) {
        received.push({
          stage: 'collection',
          runCount: input.runs.length,
        });
        return ConsensusCandidateCollection.fromRuns([{
          id: 'injected-run',
          label: 'Injected Reviewer',
          output: {
            kind: 'text',
            summary: 'Injected summary.',
            content: 'Injected content.',
          },
        }]);
      },
    };
    const outputAssembler: ConsensusAgentOutputProjectionAssembly = {
      assemble(input) {
        const outputs = input.collection.outputs();
        received.push({
          stage: 'output',
          outputCount: outputs.length,
        });
        return outputs.map(output => ({
          ...output,
          content: `${output.content} via injected projection`,
        }));
      },
    };
    const outputs = createProjectAgentConsensusOutputsUseCase({
      collectionAssembler,
      outputAssembler,
    }).conduct({
      runs: [{
        id: 'source-run',
        output: {
          kind: 'text',
          summary: 'Source summary.',
        },
      }],
    });

    expect(outputs).toEqual([{
      agentId: 'injected-run',
      label: 'Injected Reviewer',
      content: 'Injected content. via injected projection',
      risks: undefined,
      requiresApproval: false,
    }]);
    expect(received).toEqual([
      {
        stage: 'collection',
        runCount: 1,
      },
      {
        stage: 'output',
        outputCount: 1,
      },
    ]);
  });

  it('projects consensus output collections without exposing source run mutation', () => {
    const runs = [{
      id: 'run-ready',
      output: {
        kind: 'text',
        summary: 'Ready.',
        content: 'Final content.',
        data: { nested: { scaffoldOnly: false } },
      },
    }, {
      id: 'run-scaffold',
      output: {
        kind: 'text',
        summary: 'Scaffold only.',
        data: { scaffoldOnly: true },
      },
    }];
    const collection = ConsensusCandidateCollection.fromRuns(runs);
    runs[0]!.output!.content = 'mutated';
    (runs[1]!.output!.data as { scaffoldOnly: boolean }).scaffoldOnly = false;

    expect(collection.outputs()).toEqual([{
      agentId: 'run-ready',
      label: undefined,
      content: 'Final content.',
      risks: undefined,
      requiresApproval: false,
    }]);
  });
});
