import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CliWorkflowAIClient } from '../adapters/outbound/model-execution/cli-workflow-ai-client.js';
import type {
  CliCommand,
  CliCommandResult,
  CliCommandRunner,
} from '../adapters/outbound/model-execution/cli-command-runner.js';
import type {
  CliModelAdapter,
  CliStructuredCommandInput,
  CliTextCommandInput,
} from '../adapters/outbound/model-execution/cli/cli-model-adapter.js';
import { providerHostReady } from '../application/model-execution/provider-host-enforcement.js';

class RecordingRunner implements CliCommandRunner {
  readonly commands: CliCommand[] = [];
  readonly cancellationSignals: Array<AbortSignal | undefined> = [];

  async run(command: CliCommand, cancellationSignal?: AbortSignal): Promise<CliCommandResult> {
    this.commands.push(command);
    this.cancellationSignals.push(cancellationSignal);
    return { stdout: '{"ok":true}', stderr: '' };
  }
}

class FakeCliModelAdapter implements CliModelAdapter {
  readonly executable = 'fake-cli';
  readonly textInputs: CliTextCommandInput[] = [];
  readonly structuredInputs: CliStructuredCommandInput[] = [];

  constructor(readonly tool: 'claude' | 'codex' = 'claude') {}

  commandForText(input: CliTextCommandInput): CliCommand {
    this.textInputs.push(input);
    return { executable: 'fake-cli', args: ['text'], stdin: input.prompt, sandbox: input.sandbox };
  }

  commandForStructured(input: CliStructuredCommandInput): CliCommand {
    this.structuredInputs.push(input);
    return {
      executable: 'fake-cli',
      args: ['structured'],
      stdin: input.prompt,
      sandbox: input.sandbox,
    };
  }

  commandForStructuredRepair(input: CliStructuredCommandInput): CliCommand {
    return {
      executable: 'fake-cli',
      args: ['repair'],
      stdin: input.prompt,
      sandbox: input.sandbox,
    };
  }

  decodeTextResult(): string {
    return 'fake text';
  }

  decodeStructuredResult<T>(): T {
    return { ok: true } as T;
  }
}

describe('CliWorkflowAIClient DIP contract', () => {
  it('depends on a CLI model adapter abstraction for text generation', async () => {
    const runner = new RecordingRunner();
    const adapter = new FakeCliModelAdapter();
    const client = new CliWorkflowAIClient({
      tool: 'claude',
      model: 'gpt-5.5',
      runner,
      adapter,
      providerHostAttestation: {
        attestCli: async () => providerHostReady('claude_cli'),
        attestOpenAIAgents: () => providerHostReady('openai_agents_sdk'),
        attestStrandsAgents: () => providerHostReady('strands_agents_sdk'),
      },
    });

    await expect(
      client.generateText({
        messages: [{ role: 'user', content: 'hello' }],
        model: 'gpt-5.5',
      }),
    ).resolves.toBe('fake text');

    expect(adapter.textInputs).toHaveLength(1);
    expect(runner.commands[0]).toEqual(
      expect.objectContaining({
        executable: 'fake-cli',
        args: ['text'],
      }),
    );
  });

  it('uses the adapter for structured generation and repair decoding', async () => {
    const runner = new RecordingRunner();
    const adapter = new FakeCliModelAdapter();
    const client = new CliWorkflowAIClient({
      tool: 'claude',
      model: 'gpt-5.5',
      runner,
      adapter,
      providerHostAttestation: {
        attestCli: async () => providerHostReady('claude_cli'),
        attestOpenAIAgents: () => providerHostReady('openai_agents_sdk'),
        attestStrandsAgents: () => providerHostReady('strands_agents_sdk'),
      },
    });

    await expect(
      client.generateStructured<{ ok: boolean }>({
        system: 'system',
        user: 'return json',
        schema: { type: 'object' },
        model: 'gpt-5.5',
      }),
    ).resolves.toEqual({ ok: true });

    expect(adapter.structuredInputs).toHaveLength(1);
    expect(runner.commands[0]).toEqual(
      expect.objectContaining({
        executable: 'fake-cli',
        args: ['structured'],
      }),
    );
  });

  it('passes the process-local cancellation signal to the CLI runner invocation', async () => {
    const controller = new AbortController();
    const runner = new RecordingRunner();
    const client = new CliWorkflowAIClient({
      tool: 'claude',
      model: 'gpt-5.5',
      runner,
      adapter: new FakeCliModelAdapter(),
      providerHostAttestation: {
        attestCli: async () => providerHostReady('claude_cli'),
        attestOpenAIAgents: () => providerHostReady('openai_agents_sdk'),
        attestStrandsAgents: () => providerHostReady('strands_agents_sdk'),
      },
    });
    const input = {
      messages: [{ role: 'user' as const, content: 'hello' }],
      model: 'gpt-5.5',
      cancellationSignal: controller.signal,
    };

    await client.generateText(input);

    expect(runner.cancellationSignals).toEqual([controller.signal]);
  });

  it('does not inject ambient local skill inventory or reasoning-output instructions', async () => {
    const skillRoot = await mkdtemp(join(tmpdir(), 'collab-cli-skill-'));
    const skillDirectory = join(skillRoot, 'ambient-secret-skill');
    await mkdir(skillDirectory);
    await writeFile(
      join(skillDirectory, 'SKILL.md'),
      [
        '---',
        'name: ambient-secret-skill',
        'description: AMBIENT_SKILL_MARKER must never enter a model prompt',
        '---',
        'AMBIENT_SKILL_BODY_MARKER',
      ].join('\n'),
      'utf8',
    );
    const previousSkillDirs = process.env['COLLAB_SKILL_DIRS'];
    process.env['COLLAB_SKILL_DIRS'] = skillRoot;

    try {
      const runner = new RecordingRunner();
      const adapter = new FakeCliModelAdapter('codex');
      const client = new CliWorkflowAIClient({
        tool: 'codex',
        model: 'gpt-5.5',
        runner,
        adapter,
        providerHostAttestation: {
          attestCli: async () => providerHostReady('codex_cli'),
          attestOpenAIAgents: () => providerHostReady('openai_agents_sdk'),
          attestStrandsAgents: () => providerHostReady('strands_agents_sdk'),
        },
      });

      await client.generateText({
        messages: [{ role: 'user', content: 'ambient-secret-skill 없이 답해줘' }],
        model: 'gpt-5.5',
      });

      const prompt = adapter.textInputs[0]?.prompt ?? '';
      expect(prompt).not.toContain('[Collab Local Skill Inventory');
      expect(prompt).not.toContain('AMBIENT_SKILL_MARKER');
      expect(prompt).not.toContain('AMBIENT_SKILL_BODY_MARKER');
      expect(prompt).not.toContain('표시 가능한 사고 과정');
      expect(prompt).not.toContain('Thinking 블록');
    } finally {
      if (previousSkillDirs === undefined) delete process.env['COLLAB_SKILL_DIRS'];
      else process.env['COLLAB_SKILL_DIRS'] = previousSkillDirs;
      await rm(skillRoot, { recursive: true, force: true });
    }
  });
});
