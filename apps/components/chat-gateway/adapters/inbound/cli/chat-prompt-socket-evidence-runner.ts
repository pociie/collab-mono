import { createPromptRunSocketEvidenceCapture, writePromptRunSocketEvidence } from '../websocket/prompt-run-socket-evidence-capture.js';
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
import type {
  PromptRunDirectDownstreamParityEvidence,
} from './prompt-run-event-envelope-parity.js';

export interface SocketEvidencePromptGateway {
  handleSendChatPrompt(
    client: ChatPromptClientConnectionPort,
    request: SubmitPromptRequest,
  ): Promise<void>;
}

export interface ChatPromptSocketEvidenceRuntimeIo {
  readonly cwd: string;
  readonly env: NodeJS.ProcessEnv;
  readonly stdin: NodeJS.ReadableStream;
  readonly stdout: NodeJS.WritableStream;
  readonly stderr: NodeJS.WritableStream;
}

export interface ChatPromptSocketEvidenceRunnerInput {
  readonly argv: readonly string[];
  readonly io: ChatPromptSocketEvidenceRuntimeIo;
  readonly gateway: SocketEvidencePromptGateway;
  readonly directDownstreamParityEvidence?: PromptRunDirectDownstreamParityEvidence;
}

export const CHAT_PROMPT_SOCKET_EVIDENCE_USAGE = `${CHAT_PROMPT_CLI_USAGE}
Socket evidence capture:
  node dist/socket-evidence-cli.js --content "질문" --evidence-json tmp/socket-evidence.json --patch-run-id run-1 --scenario scenario-1 --plan resources/plan/harness/downstream-websocket-parity-production-evidence-task.md [options]

This command calls the existing ChatGateway.handleSendChatPrompt path with a socket evidence client.
It writes side-channel socket evidence JSON only; it does not change SubmitPromptRequest or public socket payloads.
`;

export async function runChatPromptSocketEvidenceCli(
  input: ChatPromptSocketEvidenceRunnerInput,
): Promise<number> {
  try {
    const readsStdin = input.argv.includes('--stdin');
    const stdinText = readsStdin ? await readStdin(input.io.stdin) : undefined;
    const config = parseChatPromptCliRequest({
      argv: input.argv,
      env: input.io.env,
      stdinText,
      cwd: input.io.cwd,
    });

    if (config.helpRequested) {
      input.io.stdout.write(CHAT_PROMPT_SOCKET_EVIDENCE_USAGE);
      return 0;
    }
    if (!config.harnessEvidence) {
      throw new ChatPromptCliUsageError('--evidence-json is required for socket evidence capture.');
    }

    const capture = createPromptRunSocketEvidenceCapture({
      runId: config.harnessEvidence.runId,
      scenarioId: config.harnessEvidence.scenarioId,
      plan: config.harnessEvidence.plan,
      providerId: config.request.providerId,
      model: config.request.model,
      workspacePath: config.request.workspacePath,
      directDownstreamParityEvidence: input.directDownstreamParityEvidence,
    });

    await input.gateway.handleSendChatPrompt(capture.client, config.request);
    await writePromptRunSocketEvidence({
      outputPath: config.harnessEvidence.outputPath,
      evidence: capture.evidence(),
    });
    return 0;
  } catch (error) {
    if (error instanceof ChatPromptCliUsageError) {
      input.io.stderr.write(`${error.message}\n\n${CHAT_PROMPT_SOCKET_EVIDENCE_USAGE}`);
      return 2;
    }
    throw error;
  }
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
