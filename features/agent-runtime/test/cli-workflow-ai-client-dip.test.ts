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

class RecordingRunner implements CliCommandRunner {
  readonly commands: CliCommand[] = [];

  async run(command: CliCommand): Promise<CliCommandResult> {
    this.commands.push(command);
    return { stdout: '{"ok":true}', stderr: '' };
  }
}

class FakeCliModelAdapter implements CliModelAdapter {
  readonly tool = 'codex' as const;
  readonly textInputs: CliTextCommandInput[] = [];
  readonly structuredInputs: CliStructuredCommandInput[] = [];

  commandForText(input: CliTextCommandInput): CliCommand {
    this.textInputs.push(input);
    return { executable: 'fake-cli', args: ['text'], stdin: input.prompt, sandbox: input.sandbox };
  }

  commandForStructured(input: CliStructuredCommandInput): CliCommand {
    this.structuredInputs.push(input);
    return { executable: 'fake-cli', args: ['structured'], stdin: input.prompt, sandbox: input.sandbox };
  }

  commandForStructuredRepair(input: CliStructuredCommandInput): CliCommand {
    return { executable: 'fake-cli', args: ['repair'], stdin: input.prompt, sandbox: input.sandbox };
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
      tool: 'codex',
      model: 'gpt-5.5',
      runner,
      adapter,
    });

    await expect(client.generateText({
      messages: [{ role: 'user', content: 'hello' }],
      model: 'gpt-5.5',
    })).resolves.toBe('fake text');

    expect(adapter.textInputs).toHaveLength(1);
    expect(runner.commands[0]).toEqual(expect.objectContaining({
      executable: 'fake-cli',
      args: ['text'],
    }));
  });

  it('uses the adapter for structured generation and repair decoding', async () => {
    const runner = new RecordingRunner();
    const adapter = new FakeCliModelAdapter();
    const client = new CliWorkflowAIClient({
      tool: 'codex',
      model: 'gpt-5.5',
      runner,
      adapter,
    });

    await expect(client.generateStructured<{ ok: boolean }>({
      system: 'system',
      user: 'return json',
      schema: { type: 'object' },
      model: 'gpt-5.5',
    })).resolves.toEqual({ ok: true });

    expect(adapter.structuredInputs).toHaveLength(1);
    expect(runner.commands[0]).toEqual(expect.objectContaining({
      executable: 'fake-cli',
      args: ['structured'],
    }));
  });
});
