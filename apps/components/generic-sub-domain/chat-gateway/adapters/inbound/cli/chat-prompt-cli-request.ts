import path from 'node:path';
import type { SubmitPromptRequest } from '../../../application/ports/inbound/prompt-submission-use-case-ports.js';

export type ChatPromptCliOutputMode = 'pretty' | 'json';

export interface ChatPromptCliConfig {
  readonly request: SubmitPromptRequest;
  readonly outputMode: ChatPromptCliOutputMode;
  readonly helpRequested: boolean;
  readonly harnessEvidence?: ChatPromptCliHarnessEvidenceConfig;
}

export interface ChatPromptCliHarnessEvidenceConfig {
  readonly outputPath: string;
  readonly runId: string;
  readonly scenarioId: string;
  readonly plan: string;
}

export interface ChatPromptCliParseInput {
  readonly argv: readonly string[];
  readonly env?: NodeJS.ProcessEnv;
  readonly stdinText?: string;
  readonly cwd?: string;
}

export class ChatPromptCliUsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ChatPromptCliUsageError';
  }
}

export const CHAT_PROMPT_CLI_USAGE = `Usage:
  npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- --content "질문" [options]
  echo "질문" | npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- --stdin [options]

Options:
  --content <text>             Prompt content. Positional text is also accepted.
  --stdin                      Read prompt content from stdin.
  --team <id>                  Team id. Defaults to CHAT_TEAM_ID or local-team.
  --user <id>                  User id. Defaults to CHAT_USER_ID, USER, or local-user.
  --provider <id>              AI provider id from workspace model selector.
  --model <id>                 AI model id from workspace model selector.
  --reasoning-effort <level>   low, medium, or high. Defaults to medium.
  --workspace <path>           Absolute or relative workspace root.
  --work-session <id>         Select a runtime work session in that workspace.
  --file <path>                Add a workspace_file context ref. Repeatable.
  --dir <path>                 Add a workspace_directory context ref. Repeatable.
  --target-dir <path>          Add a target workspace_directory context ref.
  --attach <path>              Add a file attachment by path. Repeatable.
  --history <role:content>     Add prior user/assistant history. Repeatable.
  --task <id[:label]>          Attach a task ref.
  --evidence-json <path>       Write harness evidence JSON for patch_work_writer.py.
  --patch-run-id <id>          Run id for harness evidence JSON.
  --scenario <id>              Scenario id for harness evidence JSON.
  --plan <path>                Plan path for harness evidence JSON.
  --json                       Print emitted events as JSON lines.
  --help                       Show this help.
`;

type ReasoningEffort = SubmitPromptRequest['reasoningEffort'];

interface ParsedCliOptions {
  content?: string;
  stdin: boolean;
  teamId?: string;
  userId?: string;
  providerId?: string;
  model?: string;
  reasoningEffort?: ReasoningEffort;
  workspacePath?: string;
  workSessionId?: string;
  files: string[];
  directories: string[];
  targetDirectories: string[];
  attachments: string[];
  history: Array<{ readonly role: 'user' | 'assistant'; readonly content: string }>;
  task?: { readonly id: string; readonly label?: string };
  evidenceJsonPath?: string;
  patchRunId?: string;
  scenarioId?: string;
  planPath?: string;
  outputMode: ChatPromptCliOutputMode;
  helpRequested: boolean;
}

export function parseChatPromptCliRequest(input: ChatPromptCliParseInput): ChatPromptCliConfig {
  const options = parseArgs(input.argv);
  const env = input.env ?? {};
  const cwd = cliInvocationCwd(input.cwd ?? process.cwd(), env);
  const content = resolveContent(options, input.stdinText);
  const workspacePath = options.workspacePath
    ? path.resolve(cwd, options.workspacePath)
    : undefined;
  const contextBasePath = workspacePath ?? cwd;

  return {
    request: {
      teamId: options.teamId ?? env['CHAT_TEAM_ID'] ?? 'local-team',
      userId: options.userId ?? env['CHAT_USER_ID'] ?? env['USER'] ?? 'local-user',
      content,
      providerId: options.providerId,
      model: options.model,
      reasoningEffort: options.reasoningEffort ?? 'medium',
      attachments:
        options.attachments.length > 0
          ? options.attachments.map(filePath => fileAttachment(cwd, filePath))
          : undefined,
      contextRefs: [
        ...options.files.map(filePath => workspaceFileRef(contextBasePath, filePath)),
        ...options.directories.map(dirPath =>
          workspaceDirectoryRef(contextBasePath, dirPath, 'context'),
        ),
        ...options.targetDirectories.map(dirPath =>
          workspaceDirectoryRef(contextBasePath, dirPath, 'target'),
        ),
      ],
      workspacePath,
      workSessionId: options.workSessionId ?? env['CHAT_WORK_SESSION_ID'],
      requestRef: createCliRequestRef(content),
      history: options.history,
      taskRef: options.task
        ? {
            id: options.task.id,
            label: options.task.label ?? options.task.id,
            status: 'running',
          }
        : undefined,
    },
    outputMode: options.outputMode,
    helpRequested: options.helpRequested,
    harnessEvidence: createHarnessEvidenceConfig(cwd, options),
  };
}

function cliInvocationCwd(cwd: string, env: NodeJS.ProcessEnv): string {
  const npmInvocationCwd = env['INIT_CWD'];
  if (npmInvocationCwd && path.isAbsolute(npmInvocationCwd)) return npmInvocationCwd;
  return cwd;
}

function parseArgs(argv: readonly string[]): ParsedCliOptions {
  const options: ParsedCliOptions = {
    stdin: false,
    files: [],
    directories: [],
    targetDirectories: [],
    attachments: [],
    history: [],
    outputMode: 'pretty',
    helpRequested: false,
  };
  const positional: string[] = [];

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg) continue;
    if (!arg.startsWith('--')) {
      positional.push(arg);
      continue;
    }

    if (arg === '--help' || arg === '-h') {
      options.helpRequested = true;
      continue;
    }
    if (arg === '--stdin') {
      options.stdin = true;
      continue;
    }
    if (arg === '--json') {
      options.outputMode = 'json';
      continue;
    }

    const [flag, inlineValue] = arg.split('=', 2) as [string, string | undefined];
    const value = inlineValue ?? argv[index + 1];
    if (inlineValue === undefined) index += 1;
    if (!value || value.startsWith('--')) {
      throw new ChatPromptCliUsageError(`Missing value for ${flag}`);
    }

    assignOption(options, flag, value);
  }

  if (!options.content && positional.length > 0) {
    options.content = positional.join(' ');
  }

  return options;
}

function assignOption(options: ParsedCliOptions, flag: string, value: string): void {
  if (flag === '--content') options.content = value;
  else if (flag === '--team') options.teamId = value;
  else if (flag === '--user') options.userId = value;
  else if (flag === '--provider') options.providerId = value;
  else if (flag === '--model') options.model = value;
  else if (flag === '--reasoning-effort') options.reasoningEffort = parseReasoningEffort(value);
  else if (flag === '--workspace') options.workspacePath = value;
  else if (flag === '--work-session') options.workSessionId = value;
  else if (flag === '--file') options.files.push(value);
  else if (flag === '--dir') options.directories.push(value);
  else if (flag === '--target-dir') options.targetDirectories.push(value);
  else if (flag === '--attach') options.attachments.push(value);
  else if (flag === '--history') options.history.push(parseHistory(value));
  else if (flag === '--task') options.task = parseTask(value);
  else if (flag === '--evidence-json') options.evidenceJsonPath = value;
  else if (flag === '--patch-run-id') options.patchRunId = value;
  else if (flag === '--scenario') options.scenarioId = value;
  else if (flag === '--plan') options.planPath = value;
  else throw new ChatPromptCliUsageError(`Unknown option: ${flag}`);
}

function createHarnessEvidenceConfig(
  cwd: string,
  options: ParsedCliOptions,
): ChatPromptCliHarnessEvidenceConfig | undefined {
  if (!options.evidenceJsonPath) return undefined;
  if (!options.patchRunId) {
    throw new ChatPromptCliUsageError('--patch-run-id is required when --evidence-json is used.');
  }
  if (!options.scenarioId) {
    throw new ChatPromptCliUsageError('--scenario is required when --evidence-json is used.');
  }
  if (!options.planPath) {
    throw new ChatPromptCliUsageError('--plan is required when --evidence-json is used.');
  }
  return {
    outputPath: path.resolve(cwd, options.evidenceJsonPath),
    runId: options.patchRunId,
    scenarioId: options.scenarioId,
    plan: options.planPath,
  };
}

function parseReasoningEffort(value: string): ReasoningEffort {
  if (value === 'low' || value === 'medium' || value === 'high') return value;
  throw new ChatPromptCliUsageError('--reasoning-effort must be low, medium, or high');
}

function parseHistory(value: string): {
  readonly role: 'user' | 'assistant';
  readonly content: string;
} {
  const separator = value.indexOf(':');
  if (separator <= 0) {
    throw new ChatPromptCliUsageError('--history must use role:content format');
  }
  const role = value.slice(0, separator);
  const content = value.slice(separator + 1);
  if (role !== 'user' && role !== 'assistant') {
    throw new ChatPromptCliUsageError('--history role must be user or assistant');
  }
  return { role, content };
}

function parseTask(value: string): { readonly id: string; readonly label?: string } {
  const separator = value.indexOf(':');
  if (separator < 0) return { id: value };
  return {
    id: value.slice(0, separator),
    label: value.slice(separator + 1) || undefined,
  };
}

function resolveContent(options: ParsedCliOptions, stdinText?: string): string {
  const content = options.stdin ? stdinText : options.content;
  const trimmed = content?.trim();
  if (!trimmed && !options.helpRequested) {
    throw new ChatPromptCliUsageError(
      'Prompt content is required. Use --content, positional text, or --stdin.',
    );
  }
  return trimmed ?? '';
}

function workspaceFileRef(
  cwd: string,
  filePath: string,
): NonNullable<SubmitPromptRequest['contextRefs']>[number] {
  const resolved = path.resolve(cwd, filePath);
  return {
    kind: 'workspace_file',
    path: resolved,
    name: path.basename(resolved),
  };
}

function workspaceDirectoryRef(
  cwd: string,
  dirPath: string,
  role: 'target' | 'context',
): NonNullable<SubmitPromptRequest['contextRefs']>[number] {
  const resolved = path.resolve(cwd, dirPath);
  return {
    kind: 'workspace_directory',
    path: resolved,
    name: path.basename(resolved) || resolved,
    role,
  };
}

function fileAttachment(
  cwd: string,
  filePath: string,
): NonNullable<SubmitPromptRequest['attachments']>[number] {
  const resolved = path.resolve(cwd, filePath);
  return {
    path: resolved,
    name: path.basename(resolved),
  };
}

function createCliRequestRef(content: string): NonNullable<SubmitPromptRequest['requestRef']> {
  const compact = content.replace(/\s+/g, ' ').trim();
  return {
    id: `cli-${Date.now().toString(36)}`,
    label: 'CLI prompt',
    excerpt: compact.length > 72 ? `${compact.slice(0, 72)}...` : compact,
  };
}
