import { writeFile } from 'node:fs/promises';
import { describe, expect, it, vi } from 'vitest';
import {
  allowedLocalCodexEnvironment,
  runLocalCodexStructured,
} from './localCodexStructuredRunner';

describe('local Codex structured runner', () => {
  it('uses ephemeral read-only execution and reads the schema-constrained final message', async () => {
    const processRunner = vi.fn(async (input: { args: string[] }) => {
      const outputIndex = input.args.indexOf('--output-last-message');
      await writeFile(
        input.args[outputIndex + 1]!,
        JSON.stringify({ directions: [{ id: 'clarity' }] }),
        'utf8',
      );
    });

    const result = await runLocalCodexStructured(
      {
        prompt: 'bounded prompt',
        outputSchema: { type: 'object' },
        workspaceRoot: '/workspace',
        model: 'gpt-test',
      },
      processRunner,
    );

    expect(result).toEqual({
      payload: { directions: [{ id: 'clarity' }] },
      modelId: 'gpt-test',
    });
    expect(processRunner).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'codex',
        cwd: '/workspace',
        prompt: 'bounded prompt',
        args: expect.arrayContaining([
          '--ephemeral',
          '--sandbox',
          'read-only',
          '--output-schema',
          '--output-last-message',
          '--model',
          'gpt-test',
        ]),
      }),
    );
  });
});

describe('allowedLocalCodexEnvironment', () => {
  it('keeps CLI auth paths but rejects provider and project secrets', () => {
    expect(
      allowedLocalCodexEnvironment({
        PATH: '/usr/bin',
        HOME: '/user/home',
        CODEX_HOME: '/user/codex',
        OPENAI_API_KEY: 'sentinel-provider-secret',
        COLLAB_SECRET: 'sentinel-project-secret',
      }),
    ).toEqual({
      PATH: '/usr/bin',
      HOME: '/user/home',
      CODEX_HOME: '/user/codex',
    });
  });
});
