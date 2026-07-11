import path from 'node:path';
import type {
  ChatPromptClientConnectionPort,
} from '../../../application/ports/client/chat-client-port.js';
import type {
  SubmitPromptRequest,
} from '../../../application/ports/inbound/prompt-submission-use-case-ports.js';
import {
  CHAT_PROMPT_CLI_USAGE,
  ChatPromptCliUsageError,
  parseChatPromptCliRequest,
} from './chat-prompt-cli-request.js';
import {
  writeChatPromptCliHarnessEvidence,
} from './chat-prompt-cli-runner.js';
import {
  type SocketEvidencePromptGateway,
} from './chat-prompt-socket-evidence-runner.js';
import {
  createPromptRunSocketEvidenceCapture,
  writePromptRunSocketEvidence,
} from '../websocket/prompt-run-socket-evidence-capture.js';
import {
  comparePromptRunEventEnvelopeEvidenceFiles,
} from './prompt-run-event-envelope-evidence-comparator.js';
import type {
  PromptRunCapturedEvent,
  PromptRunDirectDownstreamParityEvidence,
} from './prompt-run-event-envelope-parity.js';
import { TerminalChatClient } from './terminal-chat-client.js';

export interface ChatPromptPairedEvidenceRuntimeIo {
  readonly cwd: string;
  readonly env: NodeJS.ProcessEnv;
  readonly stdin: NodeJS.ReadableStream;
  readonly stdout: NodeJS.WritableStream;
  readonly stderr: NodeJS.WritableStream;
}

export interface ChatPromptPairedEvidenceRunnerInput {
  readonly argv: readonly string[];
  readonly io: ChatPromptPairedEvidenceRuntimeIo;
  readonly gateway: SocketEvidencePromptGateway;
}

interface PairedEvidenceOptions {
  readonly commonArgv: readonly string[];
  readonly cliEvidencePath: string;
  readonly socketEvidencePath: string;
  readonly comparisonOutputPath?: string;
  readonly intakeOutputPath?: string;
  readonly captureId?: string;
  readonly runId?: string;
}

export const CHAT_PROMPT_PAIRED_EVIDENCE_USAGE = `${CHAT_PROMPT_CLI_USAGE}
Paired downstream parity evidence capture:
  node dist/paired-evidence-cli.js --content "질문" \\
    --cli-evidence-json tmp/cli-evidence.json \\
    --socket-evidence-json tmp/socket-evidence.json \\
    --comparison-json tmp/comparison.json \\
    --intake-output tmp/promotion-intake.json \\
    --patch-run-id run-1 --scenario scenario-1 --plan resources/plan/harness/downstream-websocket-parity-production-evidence-task.md [options]

This command runs one support-only gateway prompt execution and tees emitted events into
CLI-style terminal evidence plus socket evidence with a shared paired capture id, then
optionally compares the stored evidence. It does not change SubmitPromptRequest or public
socket payloads.
`;

export async function runChatPromptPairedEvidenceCli(
  input: ChatPromptPairedEvidenceRunnerInput,
): Promise<number> {
  try {
    const options = resolvePairedEvidencePaths(
      parseChatPromptPairedEvidenceArgs(input.argv),
      invocationCwd(input.io),
    );
    const stdinText = options.commonArgv.includes('--stdin')
      ? await readStdin(input.io.stdin)
      : undefined;
    const config = parseChatPromptCliRequest({
      argv: [
        ...options.commonArgv,
        '--evidence-json',
        options.cliEvidencePath,
      ],
      env: input.io.env,
      stdinText,
      cwd: input.io.cwd,
    });
    if (config.helpRequested) {
      input.io.stdout.write(CHAT_PROMPT_PAIRED_EVIDENCE_USAGE);
      return 0;
    }
    if (!config.harnessEvidence) {
      throw new ChatPromptCliUsageError('--cli-evidence-json could not be resolved for paired evidence capture.');
    }

    const proof: PromptRunDirectDownstreamParityEvidence = {
      kind: 'paired_cli_socket_same_execution',
      captureId: options.captureId ?? `paired-${config.harnessEvidence.runId}`,
    };
    const cliEvents: PromptRunCapturedEvent[] = [];
    const terminalClient = TerminalChatClient.from({
      outputMode: config.outputMode,
      output: {
        write: line => input.io.stdout.write(line),
      },
      onEmit: event => cliEvents.push(event),
    });
    const socketCapture = createPromptRunSocketEvidenceCapture({
      runId: config.harnessEvidence.runId,
      scenarioId: config.harnessEvidence.scenarioId,
      plan: config.harnessEvidence.plan,
      providerId: config.request.providerId,
      model: config.request.model,
      workspacePath: config.request.workspacePath,
      directDownstreamParityEvidence: proof,
    });

    try {
      await input.gateway.handleSendChatPrompt(
        pairedClient(proof.captureId, terminalClient, socketCapture.client),
        config.request,
      );
    } catch (error) {
      await writePairedEvidence({
        cliEvidencePath: options.cliEvidencePath,
        socketEvidencePath: options.socketEvidencePath,
        config: config.harnessEvidence,
        request: config.request,
        cliEvents,
        socketEvidence: socketCapture.evidence(),
        proof,
        executionError: error,
      });
      input.io.stderr.write(`${errorMessage(error)}\n`);
      return 1;
    }

    await writePairedEvidence({
      cliEvidencePath: options.cliEvidencePath,
      socketEvidencePath: options.socketEvidencePath,
      config: config.harnessEvidence,
      request: config.request,
      cliEvents,
      socketEvidence: socketCapture.evidence(),
      proof,
    });

    if (options.comparisonOutputPath || options.intakeOutputPath) {
      const report = await comparePromptRunEventEnvelopeEvidenceFiles({
        cliEvidencePath: options.cliEvidencePath,
        socketEvidencePath: options.socketEvidencePath,
        outputPath: options.comparisonOutputPath,
        intakeOutputPath: options.intakeOutputPath,
      });
      input.io.stdout.write(`${JSON.stringify({
        status: report.status,
        classification: report.classification,
        decisionClassification: report.decisionClassification,
        directDownstreamParityEvidenceSignal: report.directDownstreamParityEvidenceSignal,
        comparedEventCount: report.comparedEventCount,
        findingCount: report.findings.length,
      })}\n`);
    }

    return 0;
  } catch (error) {
    if (error instanceof ChatPromptCliUsageError) {
      input.io.stderr.write(`${error.message}\n\n${CHAT_PROMPT_PAIRED_EVIDENCE_USAGE}`);
      return 2;
    }
    throw error;
  }
}

function pairedClient(
  captureId: string,
  cliClient: ChatPromptClientConnectionPort,
  socketClient: ChatPromptClientConnectionPort,
): ChatPromptClientConnectionPort {
  return {
    id: `paired-evidence-${captureId}`,
    emit(event, payload) {
      cliClient.emit(event, payload);
      socketClient.emit(event, payload);
    },
  };
}

async function writePairedEvidence(input: {
  readonly cliEvidencePath: string;
  readonly socketEvidencePath: string;
  readonly config: NonNullable<ReturnType<typeof parseChatPromptCliRequest>['harnessEvidence']>;
  readonly request: SubmitPromptRequest;
  readonly cliEvents: readonly PromptRunCapturedEvent[];
  readonly socketEvidence: Parameters<typeof writePromptRunSocketEvidence>[0]['evidence'];
  readonly proof: PromptRunDirectDownstreamParityEvidence;
  readonly executionError?: unknown;
}): Promise<void> {
  await writeChatPromptCliHarnessEvidence({
    config: {
      ...input.config,
      outputPath: input.cliEvidencePath,
    },
    request: input.request,
    events: input.cliEvents,
    executionError: input.executionError,
    directDownstreamParityEvidence: input.proof,
  });
  await writePromptRunSocketEvidence({
    outputPath: input.socketEvidencePath,
    evidence: input.socketEvidence,
  });
}

function parseChatPromptPairedEvidenceArgs(argv: readonly string[]): PairedEvidenceOptions {
  const runnerOptions: Record<string, string> = {};
  const commonArgv: string[] = [];
  const valueFlags = new Set([
    '--cli-evidence-json',
    '--socket-evidence-json',
    '--comparison-json',
    '--intake-output',
    '--capture-id',
  ]);

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg) continue;
    const [flag, inlineValue] = arg.split('=', 2) as [string, string | undefined];
    if (valueFlags.has(flag)) {
      const value = inlineValue ?? argv[index + 1];
      if (inlineValue === undefined) index += 1;
      if (!value || value.startsWith('--')) {
        throw new ChatPromptCliUsageError(`Missing value for ${flag}`);
      }
      runnerOptions[flag] = value;
      continue;
    }

    commonArgv.push(arg);
  }

  const cliEvidencePath = runnerOptions['--cli-evidence-json'];
  const socketEvidencePath = runnerOptions['--socket-evidence-json'];
  if (!cliEvidencePath) {
    throw new ChatPromptCliUsageError('--cli-evidence-json is required for paired evidence capture.');
  }
  if (!socketEvidencePath) {
    throw new ChatPromptCliUsageError('--socket-evidence-json is required for paired evidence capture.');
  }

  return {
    commonArgv,
    cliEvidencePath,
    socketEvidencePath,
    comparisonOutputPath: runnerOptions['--comparison-json'],
    intakeOutputPath: runnerOptions['--intake-output'],
    captureId: runnerOptions['--capture-id'],
    runId: optionValue(commonArgv, '--patch-run-id'),
  };
}

function resolvePairedEvidencePaths(
  options: PairedEvidenceOptions,
  cwd: string,
): PairedEvidenceOptions {
  return {
    ...options,
    cliEvidencePath: path.resolve(cwd, options.cliEvidencePath),
    socketEvidencePath: path.resolve(cwd, options.socketEvidencePath),
    comparisonOutputPath: options.comparisonOutputPath
      ? path.resolve(cwd, options.comparisonOutputPath)
      : undefined,
    intakeOutputPath: options.intakeOutputPath
      ? path.resolve(cwd, options.intakeOutputPath)
      : undefined,
  };
}

function invocationCwd(io: ChatPromptPairedEvidenceRuntimeIo): string {
  const npmInvocationCwd = io.env['INIT_CWD'];
  if (npmInvocationCwd && path.isAbsolute(npmInvocationCwd)) return npmInvocationCwd;
  return io.cwd;
}

function optionValue(argv: readonly string[], flag: string): string | undefined {
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg) continue;
    const [name, inlineValue] = arg.split('=', 2) as [string, string | undefined];
    if (name !== flag) continue;
    return inlineValue ?? argv[index + 1];
  }
  return undefined;
}

function readStdin(stdin: NodeJS.ReadableStream): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    stdin.setEncoding('utf8');
    stdin.on('data', chunk => {
      data += chunk;
    });
    stdin.on('end', () => resolve(data));
    stdin.on('error', reject);
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
