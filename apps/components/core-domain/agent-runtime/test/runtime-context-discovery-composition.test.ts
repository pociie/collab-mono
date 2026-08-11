import { afterEach, describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runtimeContextDiscoveryUseCases } from '../composition/runtime-context-discovery.js';
import type { WorkflowAIClientInput } from '../application/ports/outbound/workflow-ai-client.js';

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map(root => rm(root, { recursive: true, force: true })),
  );
});

describe('runtime context discovery composition', () => {
  it('connects repository discovery, model recommendation, and deterministic admission', async () => {
    const root = await mkdtemp(join(tmpdir(), 'runtime-context-composition-'));
    temporaryRoots.push(root);
    const skillRoot = join(root, 'skills', 'context-engineering');
    await mkdir(skillRoot, { recursive: true });
    await writeFile(
      join(skillRoot, 'SKILL.md'),
      [
        '---',
        'name: context-engineering',
        'description: Select repository context for runtime requests.',
        '---',
        '# Context Engineering',
      ].join('\n'),
      'utf8',
    );

    const modelInputs: unknown[] = [];
    const composition = runtimeContextDiscoveryUseCases({
      structuredModelClient: {
        async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
          modelInputs.push(input);
          const material = JSON.parse(input.user) as {
            descriptors: readonly { id: string }[];
          };
          return {
            candidates: [
              {
                capabilityId: material.descriptors[0]?.id,
                requestedLevel: 'descriptor',
                confidence: 'high',
                reasonSummary: 'The request directly matches context engineering.',
              },
            ],
          } as T;
        },
      },
    });

    const result = await composition.planRuntimeContextDisclosure.conduct({
      workspaceRoot: root,
      requestRefId: 'request-1',
      requestSummary: 'Select repository context for this runtime request.',
      sourceRevision: 'revision-1',
      budget: {
        maxRounds: 1,
        maxCandidates: 4,
        maxAdmittedItems: 2,
        maxBodyItems: 1,
        maxEstimatedTokens: 1_000,
      },
    });

    expect(modelInputs).toHaveLength(1);
    expect(result).toMatchObject({
      source: 'report_only',
      authorityEffect: 'none',
      recommendation: { selector: 'model', authorityEffect: 'none' },
      admission: {
        authorityEffect: 'none',
        decisions: [
          {
            decision: 'admitted',
            level: 'descriptor',
            authorityEffect: 'none',
          },
        ],
      },
    });
  });
});
