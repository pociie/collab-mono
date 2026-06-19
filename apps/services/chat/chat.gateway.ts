import 'reflect-metadata';
import { Inject } from '@nestjs/common';
import {
  WebSocketGateway, WebSocketServer,
  SubscribeMessage, MessageBody, ConnectedSocket,
  OnGatewayConnection, OnGatewayDisconnect,
} from '@nestjs/websockets';
import { mkdir, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { isAbsolute, relative, resolve, dirname } from 'node:path';
import { promisify } from 'node:util';
import type { Server, Socket } from 'socket.io';
import type {
  OpenChatSession, PublishMessage, ReceiveInstruction,
  HaltExecution, ConfirmExecutionPlan, SubmitAdjustment, CloseDiscussion,
} from '@collab/feature-chat';
import type { WorkflowAIStreamEvent, WorkflowAIToolPolicy } from '@collab/feature-agent';
import { parseWorkflowModification } from './ai/workflow-modification-parser.js';
import type { StepContextDto } from './ai/workflow-modification-parser.js';
import { fetchTeamModelSettings } from './ai/team-settings-client.js';
import { createServerAIClient } from './ai/server-ai-clients.js';

const ORCHESTRATOR_SYSTEM_PROMPT = [
  '당신은 Collab 워크스페이스의 오케스트레이터 AI입니다. 사용자의 미션 진행을 돕습니다.',
  '실행 환경은 사용자의 로컬에서 인증된 AI CLI/SDK를 통해 제공됩니다.',
  '첨부된 로컬 파일 컨텍스트가 있으면 해당 내용을 우선 참고합니다.',
  '도구 사용 여부는 사용자 개인 모델 설정의 Tool 정책을 따릅니다.',
  '응답은 한국어로 작성해주세요. 추론 과정도 가능하면 한국어로 작성해주세요.',
].join('\n');

const execFileAsync = promisify(execFile);

// 채팅에서는 로컬에 설치된 CLI 내장 도구(git, 파일 편집 등)를 자유롭게 사용할 수 있도록 허용
const DEFAULT_CHAT_TOOL_POLICY: WorkflowAIToolPolicy = {
  executionProfile: 'guided',
  webSearch: 'allowed',
  browserFetch: 'allowed',
  fileRead: 'workspaceOnly',
  shellCommand: 'disabled',
  workspaceEdit: 'proposalOnly',
  providerNativeTools: 'disabled',
};

function authAliases(providerId: string | undefined): readonly string[] {
  if (!providerId) return [];
  if (providerId === 'claude') return ['claude', 'anthropic'];
  if (providerId === 'codex') return ['codex', 'openai'];
  if (providerId === 'ollama') return ['ollama', 'ollama-local'];
  return [providerId];
}

function replyChunks(text: string): string[] {
  const chunks = text.match(/[\s\S]{1,180}/g) ?? [];
  return chunks.length > 0 ? chunks : [text];
}

function compactRoots(...roots: Array<string | undefined>): string[] {
  return [...new Set(roots.map(root => root?.trim()).filter((root): root is string => Boolean(root)))];
}

function chatToolPolicy(
  base: WorkflowAIToolPolicy | undefined,
  workspacePath: string | undefined,
): WorkflowAIToolPolicy {
  const approvedRoots = compactRoots(...(base?.approvedRoots ?? []), workspacePath);
  return {
    ...DEFAULT_CHAT_TOOL_POLICY,
    ...base,
    webSearch: 'allowed',
    browserFetch: 'allowed',
    approvedRoots,
  };
}

function chatSystemPrompt(workspacePath: string | undefined): string {
  const path = workspacePath?.trim();
  if (!path) return ORCHESTRATOR_SYSTEM_PROMPT;
  return [
    ORCHESTRATOR_SYSTEM_PROMPT,
    '',
    `현재 사용자가 연결한 로컬 워크스페이스 루트는 ${path} 입니다.`,
    '파일 탐색이나 문서 확인이 필요하면 이 워크스페이스 루트 안에서 CLI 내장 도구를 사용해 확인하세요.',
  ].join('\n');
}

type ChatContextRefDto =
  | {
      kind: 'chat_message';
      id: string;
      label: string;
      excerpt: string;
      content: string;
    }
  | {
      kind: 'workspace_file';
      path: string;
      name: string;
      content?: string;
    }
  | {
      kind: 'workspace_directory';
      path: string;
      name: string;
      role?: 'target' | 'context';
    }
  | {
      kind: 'mission_doc';
      id: string;
      label: string;
      excerpt?: string;
    }
  | {
      kind: 'orchestrator_run';
      runId: string;
      label: string;
      excerpt?: string;
    }
  | {
      kind: 'sub_agent_run';
      runId: string;
      label: string;
      excerpt?: string;
    };

type WorkspaceEditPlan = {
  summary: string;
  files: Array<{
    path: string;
    action: 'create' | 'update';
    content: string;
  }>;
  verification?: string[];
};

type ApprovalStatusDto = 'pending' | 'approved' | 'rejected' | 'cancelled';

type ApprovalRequestDto = {
  id: string;
  orchestratorRunId: string;
  subAgentRunId: string;
  requestRefId: string;
  title: string;
  summary: string;
  reason: string;
  action: 'workspace_edit' | 'tool_use' | 'shell_command';
  status: ApprovalStatusDto;
  requestedAt: number;
  resolvedAt?: number;
  files?: Array<{ path: string; action: 'create' | 'update' }>;
};

type PendingWorkspaceApproval = {
  approval: ApprovalRequestDto;
  socketId: string;
  workspacePath: string;
  plan: WorkspaceEditPlan;
  allowedTargetDirs: string[];
  requestRef: { id: string; label: string; excerpt: string };
  taskRef?: { id: string; label: string; status?: 'queued' | 'running' | 'completed' | 'failed' };
};

const WORKSPACE_EDIT_PLAN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'files'],
  properties: {
    summary: { type: 'string' },
    files: {
      type: 'array',
      maxItems: 24,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['path', 'action', 'content'],
        properties: {
          path: { type: 'string' },
          action: { type: 'string', enum: ['create', 'update'] },
          content: { type: 'string' },
        },
      },
    },
    verification: {
      type: 'array',
      items: { type: 'string' },
    },
  },
};

function isWorkspaceEditRequest(text: string): boolean {
  return /(?:파일|코드|문서|예제|README|readme|소프트웨어|프로젝트|워크스페이스).*(?:작성|생성|만들|구현|개발|추가|저장)|(?:작성|생성|만들|구현|개발|추가|저장).*(?:파일|코드|문서|예제|README|readme|소프트웨어|프로젝트|워크스페이스)/i.test(text);
}

function contextRefsPrompt(contextRefs: readonly ChatContextRefDto[] | undefined): string {
  if (!contextRefs || contextRefs.length === 0) return '';
  const blocks = contextRefs.map((ref, index) => {
    if (ref.kind === 'chat_message') {
      return [
        `[참조 컨텍스트 ${index + 1}: 이전 AI 답변]`,
        `id: ${ref.id}`,
        `label: ${ref.label}`,
        `excerpt: ${ref.excerpt}`,
        ref.content,
      ].join('\n');
    }
    if (ref.kind === 'workspace_file') {
      return [
        `[참조 컨텍스트 ${index + 1}: 워크스페이스 파일]`,
        `path: ${ref.path}`,
        `name: ${ref.name}`,
        ref.content ? `content:\n${ref.content}` : '',
      ].filter(Boolean).join('\n');
    }
    if (ref.kind === 'workspace_directory') {
      return [
        `[참조 컨텍스트 ${index + 1}: 워크스페이스 디렉터리]`,
        `path: ${ref.path}`,
        `name: ${ref.name}`,
        `role: ${ref.role ?? 'context'}`,
        ref.role === 'target'
          ? '이 디렉터리는 사용자가 파일 생성/수정 대상으로 지정한 위치입니다.'
          : '',
      ].filter(Boolean).join('\n');
    }
    if (ref.kind === 'orchestrator_run') {
      const run = orchestratorRuns.get(ref.runId);
      return [
        `[참조 컨텍스트 ${index + 1}: Orchestrator Run]`,
        `runId: ${ref.runId}`,
        `label: ${ref.label}`,
        ref.excerpt ? `excerpt: ${ref.excerpt}` : '',
        run ? `instruction:\n${run.userInstruction}` : '',
        run?.finalAnswer ? `finalAnswer:\n${run.finalAnswer}` : '',
      ].filter(Boolean).join('\n');
    }
    if (ref.kind === 'sub_agent_run') {
      const run = subAgentRuns.get(ref.runId);
      return [
        `[참조 컨텍스트 ${index + 1}: Sub-agent Run]`,
        `runId: ${ref.runId}`,
        `label: ${ref.label}`,
        ref.excerpt ? `excerpt: ${ref.excerpt}` : '',
        run ? `instruction:\n${run.instruction}` : '',
        run?.output?.content ? `output:\n${run.output.content}` : '',
        run?.output?.data ? `data:\n${JSON.stringify(run.output.data, null, 2)}` : '',
      ].filter(Boolean).join('\n');
    }
    return [
      `[참조 컨텍스트 ${index + 1}: 미션 문서]`,
      `id: ${ref.id}`,
      `label: ${ref.label}`,
      ref.excerpt ? `excerpt: ${ref.excerpt}` : '',
    ].filter(Boolean).join('\n');
  });

  return [
    '아래는 사용자가 @ 멘션으로 명시한 구조화 컨텍스트입니다. 일반 대화 기록보다 우선해서 참고하세요.',
    blocks.join('\n\n'),
  ].join('\n\n');
}

function withContextRefs(content: string, contextRefs: readonly ChatContextRefDto[] | undefined): string {
  const context = contextRefsPrompt(contextRefs);
  return context ? `${content}\n\n${context}` : content;
}

function pathWithin(root: string, target: string): boolean {
  const rel = relative(root, target);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

function isBlockedWorkspacePath(path: string): boolean {
  return /(^|\/)(?:\.env(?:\..*)?|\.ssh|secrets)(?:\/|$)|token/i.test(path);
}

function resolveWorkspaceFile(root: string, filePath: string): string {
  const workspaceRoot = resolve(root);
  const target = isAbsolute(filePath)
    ? resolve(filePath)
    : resolve(workspaceRoot, filePath);
  if (!pathWithin(workspaceRoot, target)) {
    throw new Error(`워크스페이스 밖 파일은 수정할 수 없습니다: ${filePath}`);
  }
  const rel = relative(workspaceRoot, target);
  if (isBlockedWorkspacePath(rel)) {
    throw new Error(`보호된 경로는 수정할 수 없습니다: ${filePath}`);
  }
  return target;
}

function workspaceDirectoryTargets(contextRefs: readonly ChatContextRefDto[] | undefined): string[] {
  return [...new Set((contextRefs ?? [])
    .filter((ref): ref is Extract<ChatContextRefDto, { kind: 'workspace_directory' }> => (
      ref.kind === 'workspace_directory' && ref.role === 'target'
    ))
    .map(ref => ref.path.trim())
    .filter(Boolean))];
}

function targetDirectoryPrompt(targetDirectories: readonly string[]): string {
  if (targetDirectories.length === 0) return '';
  return [
    '사용자가 파일 작성 대상으로 지정한 디렉터리:',
    ...targetDirectories.map(dir => `- ${dir}`),
    '',
    '새 파일은 가능한 한 위 대상 디렉터리 아래에 작성하세요.',
    '대상 디렉터리가 지정된 경우 files[].path는 대상 디렉터리 내부 상대 경로여야 합니다.',
  ].join('\n');
}

async function applyWorkspaceEditPlan(
  root: string,
  plan: WorkspaceEditPlan,
  allowedTargetDirs: readonly string[] = [],
): Promise<{ writtenPaths: string[]; relativePaths: string[] }> {
  const writtenPaths: string[] = [];
  const relativePaths: string[] = [];
  const workspaceRoot = resolve(root);
  const allowedDirs = allowedTargetDirs.map(dir => resolveWorkspaceFile(workspaceRoot, dir));

  for (const file of plan.files ?? []) {
    if (!file.path?.trim()) continue;
    const target = resolveWorkspaceFile(workspaceRoot, file.path);
    if (allowedDirs.length > 0 && !allowedDirs.some(dir => pathWithin(dir, target))) {
      throw new Error(`대상 디렉터리 밖 파일은 수정할 수 없습니다: ${file.path}`);
    }
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, file.content ?? '', 'utf8');
    writtenPaths.push(target);
    relativePaths.push(relative(workspaceRoot, target));
  }

  return { writtenPaths, relativePaths };
}

type GitDiffFileSummary = {
  path: string;
  additions?: number;
  deletions?: number;
  binary?: boolean;
  status?: string;
};

async function summarizeGitDiff(
  root: string,
  relativePaths: readonly string[],
): Promise<{ summary: string; files: GitDiffFileSummary[] }> {
  const paths = relativePaths.filter(Boolean);
  if (paths.length === 0) return { summary: '변경된 파일이 없습니다.', files: [] };

  try {
    const [numstat, status] = await Promise.all([
      execFileAsync('git', ['-C', root, 'diff', '--numstat', '--', ...paths], {
        timeout: 8_000,
        maxBuffer: 1024 * 256,
      }).catch(() => ({ stdout: '', stderr: '' })),
      execFileAsync('git', ['-C', root, 'status', '--short', '--', ...paths], {
        timeout: 8_000,
        maxBuffer: 1024 * 256,
      }).catch(() => ({ stdout: '', stderr: '' })),
    ]);
    const statusByPath = new Map<string, string>();
    for (const line of String(status.stdout ?? '').split(/\r?\n/)) {
      const match = /^(.{2})\s+(.+)$/.exec(line.trimEnd());
      if (match) statusByPath.set(match[2].replace(/^"|"$/g, ''), match[1].trim());
    }
    const files: GitDiffFileSummary[] = [];
    for (const line of String(numstat.stdout ?? '').split(/\r?\n/).filter(Boolean)) {
      const [addedRaw, deletedRaw, ...pathParts] = line.split('\t');
      const path = pathParts.join('\t');
      const binary = addedRaw === '-' || deletedRaw === '-';
      files.push({
        path,
        additions: binary ? undefined : Number(addedRaw),
        deletions: binary ? undefined : Number(deletedRaw),
        binary,
        status: statusByPath.get(path),
      });
    }
    for (const path of paths) {
      if (!files.some(file => file.path === path) && statusByPath.has(path)) {
        files.push({ path, status: statusByPath.get(path) });
      }
    }
    const additions = files.reduce((sum, file) => sum + (file.additions ?? 0), 0);
    const deletions = files.reduce((sum, file) => sum + (file.deletions ?? 0), 0);
    const binaryCount = files.filter(file => file.binary).length;
    return {
      summary: `${files.length} files · +${additions} -${deletions}${binaryCount ? ` · binary ${binaryCount}` : ''}`,
      files,
    };
  } catch (err) {
    return {
      summary: friendlyAIErrorMessage(err),
      files: paths.map(path => ({ path })),
    };
  }
}

function workspaceEditPrompt(input: {
  content: string;
  workspacePath: string;
  history: readonly { role: 'user' | 'assistant'; content: string }[];
  contextRefs?: readonly ChatContextRefDto[];
  attachments?: readonly { path: string; name: string; content?: string }[];
  targetDirectories?: readonly string[];
}): string {
  const history = input.history.slice(-8)
    .map(message => `${message.role === 'assistant' ? 'assistant' : 'user'}:\n${message.content}`)
    .join('\n\n');
  const attachments = (input.attachments ?? []).map((attachment, index) => [
    `[첨부 ${index + 1}] ${attachment.name}`,
    `path: ${attachment.path}`,
    attachment.content ? `content:\n${attachment.content}` : '',
  ].filter(Boolean).join('\n')).join('\n\n');

  return [
    `워크스페이스 루트: ${input.workspacePath}`,
    '',
    '사용자 요청을 실제 파일 생성/수정 계획으로 변환하세요.',
    '반드시 워크스페이스 루트 기준 상대 경로를 사용하세요.',
    'README와 예제 코드는 사용자가 바로 실행하거나 읽을 수 있도록 완성된 내용으로 작성하세요.',
    '설명만 하지 말고 생성해야 할 모든 파일의 전체 content를 files 배열에 포함하세요.',
    targetDirectoryPrompt(input.targetDirectories ?? []),
    '',
    history ? `[최근 대화]\n${history}` : '',
    contextRefsPrompt(input.contextRefs),
    attachments ? `[첨부 파일]\n${attachments}` : '',
    `[사용자 요청]\n${input.content}`,
  ].filter(Boolean).join('\n\n');
}

function emitStreamEvent(
  client: Socket,
  event: WorkflowAIStreamEvent,
  refs: {
    requestRef?: { id: string; label: string; excerpt: string };
    taskRef?: { id: string; label: string; status?: 'queued' | 'running' | 'completed' | 'failed' };
  },
) {
  const taskRef = refs.taskRef ? { ...refs.taskRef, status: 'running' as const } : undefined;
  if (event.type === 'text_delta') {
    client.emit('chat_reply_delta', {
      delta: event.text,
      requestRef: refs.requestRef,
      taskRef,
    });
    return;
  }
  if (event.type === 'reasoning_summary_delta') {
    client.emit('chat_reasoning_delta', {
      delta: event.text,
      requestRef: refs.requestRef,
      taskRef,
    });
    return;
  }
  if (event.type === 'trace_event') {
    client.emit('chat_trace_event', {
      event: event.event,
      requestRef: refs.requestRef,
      taskRef,
    });
  }
}

function stripTerminalControls(text: string): string {
  return text
    .replace(/\u001b\][^\u0007]*(?:\u0007|\u001b\\)/g, '')
    .replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/\u001b[@-Z\\-_]/g, '')
    .replace(/\r/g, '\n')
    .replace(/\u0008+/g, '')
    .replace(/[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]\s*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function friendlyAIErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const message = stripTerminalControls(raw);
  if (/ollama/i.test(message) && /pull model manifest|file does not exist/i.test(message)) {
    return '선택한 Ollama 모델을 현재 CLI에서 찾을 수 없습니다. Preset에서 로컬 Ollama Library 모델을 다시 선택해 주세요.';
  }
  if (/ollama/i.test(message) && /unknown flag.*think/i.test(message)) {
    return '현재 설치된 Ollama CLI가 추론 옵션을 지원하지 않습니다. Ollama를 업데이트하거나 다른 모델을 선택해 주세요.';
  }
  return message || '응답 생성 실패';
}

type RunStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

type OrchestratorRunDto = {
  id: string;
  requestRefId: string;
  userInstruction: string;
  status: RunStatus;
  contextRefs: ChatContextRefDto[];
  subAgentRunIds: string[];
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  finalAnswer?: string;
};

type SubAgentRunDto = {
  id: string;
  orchestratorRunId: string;
  label: string;
  purpose: string;
  instruction: string;
  status: RunStatus;
  contextRefs: ChatContextRefDto[];
  providerId?: string;
  model?: string;
  manifestSnapshotId?: string;
  output?: {
    kind: 'text' | 'structured' | 'workspace_edit' | 'error';
    summary: string;
    content?: string;
    data?: unknown;
  };
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
};

type RunTraceEventDto = {
  id: string;
  runId: string;
  runKind: 'orchestrator' | 'sub_agent';
  ts: number;
  type:
    | 'instruction_created'
    | 'context_resolved'
    | 'model_started'
    | 'reasoning_delta'
    | 'tool_call'
    | 'tool_result'
    | 'web_fetch'
    | 'file_plan'
    | 'file_edit'
    | 'verification'
    | 'handoff'
    | 'output_created'
    | 'error';
  status?: 'running' | 'success' | 'failed';
  summary: string;
  detail?: unknown;
};

type RuntimeManifestSnapshotDto = {
  id: string;
  runId: string;
  providerId?: string;
  model?: string;
  workspacePath?: string;
  instructions?: string;
  toolPolicy?: string;
  skills: Array<{ name: string; source: string }>;
  mcps: Array<{ name: string; transport?: string }>;
  initScripts: string[];
};

const orchestratorRuns = new Map<string, OrchestratorRunDto>();
const subAgentRuns = new Map<string, SubAgentRunDto>();
const runTraceEvents = new Map<string, RunTraceEventDto[]>();
const manifestSnapshots = new Map<string, RuntimeManifestSnapshotDto>();
const approvalRequests = new Map<string, ApprovalRequestDto>();
const pendingWorkspaceApprovals = new Map<string, PendingWorkspaceApproval>();
const cancelledRunIds = new Set<string>();
const chatRequestRefs = new Map<string, { id: string; label: string; excerpt: string }>();
const chatTaskRefs = new Map<string, { id: string; label: string; status?: 'queued' | 'running' | 'completed' | 'failed' } | undefined>();

function runId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function requestRefFor(dto: {
  content: string;
  requestRef?: { id: string; label: string; excerpt: string };
}): { id: string; label: string; excerpt: string } {
  return dto.requestRef ?? {
    id: runId('req'),
    label: '요청',
    excerpt: dto.content.replace(/\s+/g, ' ').trim().slice(0, 48),
  };
}

function isStatusQuery(text: string): boolean {
  return /(?:현재|지금).*(?:작업|진행|상태)|(?:작업|진행).*(?:뭐|무엇|어떤|상태)|status/i.test(text);
}

function emitOrchestratorRun(client: Socket, run: OrchestratorRunDto, event = 'orchestrator_run_updated') {
  client.emit(event, { run });
}

function emitSubAgentRun(client: Socket, run: SubAgentRunDto, event = 'sub_agent_run_updated') {
  client.emit(event, { run });
}

function emitRunTrace(
  client: Socket,
  event: Omit<RunTraceEventDto, 'id' | 'ts'>,
): RunTraceEventDto {
  const trace: RunTraceEventDto = {
    ...event,
    id: runId('trace'),
    ts: Date.now(),
  };
  runTraceEvents.set(trace.runId, [...(runTraceEvents.get(trace.runId) ?? []), trace]);
  client.emit('run_trace_event', { event: trace });
  return trace;
}

function createOrchestratorRun(
  client: Socket,
  input: {
    requestRef: { id: string; label: string; excerpt: string };
    content: string;
    contextRefs?: ChatContextRefDto[];
  },
): OrchestratorRunDto {
  const run: OrchestratorRunDto = {
    id: runId('orch'),
    requestRefId: input.requestRef.id,
    userInstruction: input.content,
    status: 'running',
    contextRefs: input.contextRefs ?? [],
    subAgentRunIds: [],
    createdAt: Date.now(),
    startedAt: Date.now(),
  };
  orchestratorRuns.set(run.id, run);
  emitOrchestratorRun(client, run, 'orchestrator_run_started');
  emitRunTrace(client, {
    runId: run.id,
    runKind: 'orchestrator',
    type: 'instruction_created',
    status: 'success',
    summary: input.content,
  });
  if (run.contextRefs.length > 0) {
    emitRunTrace(client, {
      runId: run.id,
      runKind: 'orchestrator',
      type: 'context_resolved',
      status: 'success',
      summary: `@ 컨텍스트 ${run.contextRefs.length}개를 현재 요청에 연결했습니다.`,
      detail: run.contextRefs,
    });
  }
  return run;
}

function createSubAgentRun(
  client: Socket,
  orchestratorRun: OrchestratorRunDto,
  input: {
    label: string;
    purpose: string;
    instruction: string;
    contextRefs?: ChatContextRefDto[];
    providerId?: string;
    model?: string;
  },
): SubAgentRunDto {
  const run: SubAgentRunDto = {
    id: runId('sub'),
    orchestratorRunId: orchestratorRun.id,
    label: input.label,
    purpose: input.purpose,
    instruction: input.instruction,
    status: 'running',
    contextRefs: input.contextRefs ?? [],
    providerId: input.providerId,
    model: input.model,
    createdAt: Date.now(),
    startedAt: Date.now(),
  };
  subAgentRuns.set(run.id, run);
  orchestratorRun.subAgentRunIds = [...orchestratorRun.subAgentRunIds, run.id];
  orchestratorRuns.set(orchestratorRun.id, orchestratorRun);
  emitSubAgentRun(client, run, 'sub_agent_run_started');
  emitOrchestratorRun(client, orchestratorRun);
  emitRunTrace(client, {
    runId: orchestratorRun.id,
    runKind: 'orchestrator',
    type: 'handoff',
    status: 'success',
    summary: `${run.label} sub-agent run을 시작했습니다.`,
    detail: { subAgentRunId: run.id, instruction: run.instruction },
  });
  emitRunTrace(client, {
    runId: run.id,
    runKind: 'sub_agent',
    type: 'instruction_created',
    status: 'success',
    summary: run.instruction,
  });
  return run;
}

function updateSubAgentRun(
  client: Socket,
  run: SubAgentRunDto,
  patch: Partial<SubAgentRunDto>,
): SubAgentRunDto {
  const next = { ...run, ...patch };
  subAgentRuns.set(next.id, next);
  emitSubAgentRun(client, next);
  return next;
}

function updateOrchestratorRun(
  client: Socket,
  run: OrchestratorRunDto,
  patch: Partial<OrchestratorRunDto>,
): OrchestratorRunDto {
  const next = { ...run, ...patch };
  orchestratorRuns.set(next.id, next);
  emitOrchestratorRun(client, next);
  return next;
}

function createManifestSnapshot(
  client: Socket,
  subAgentRun: SubAgentRunDto,
  input: {
    providerId?: string;
    model?: string;
    workspacePath?: string;
    toolPolicy: WorkflowAIToolPolicy;
  },
): RuntimeManifestSnapshotDto {
  const manifest: RuntimeManifestSnapshotDto = {
    id: runId('manifest'),
    runId: subAgentRun.id,
    providerId: input.providerId,
    model: input.model,
    workspacePath: input.workspacePath,
    instructions: chatSystemPrompt(input.workspacePath),
    toolPolicy: JSON.stringify(input.toolPolicy),
    skills: [],
    mcps: [],
    initScripts: [],
  };
  manifestSnapshots.set(manifest.id, manifest);
  client.emit('runtime_manifest_snapshot', { manifest });
  updateSubAgentRun(client, subAgentRun, { manifestSnapshotId: manifest.id });
  return manifest;
}

function isCancelled(...runs: Array<OrchestratorRunDto | SubAgentRunDto | undefined>): boolean {
  return runs.some(run => run && (run.status === 'cancelled' || cancelledRunIds.has(run.id)));
}

function updateApproval(
  client: Socket,
  approval: ApprovalRequestDto,
  patch: Partial<ApprovalRequestDto>,
): ApprovalRequestDto {
  const next = { ...approval, ...patch };
  approvalRequests.set(next.id, next);
  client.emit('approval_updated', { approval: next });
  return next;
}

function statusSnapshot() {
  const orchestrators = [...orchestratorRuns.values()].sort((a, b) => b.createdAt - a.createdAt);
  const subs = [...subAgentRuns.values()].sort((a, b) => b.createdAt - a.createdAt);
  const activeOrchestratorRuns = orchestrators.filter(run => run.status === 'running' || run.status === 'queued');
  const activeSubAgentRuns = subs.filter(run => run.status === 'running' || run.status === 'queued');
  const recentCompletedOrchestratorRuns = orchestrators.filter(run => run.status === 'completed').slice(0, 8);
  const recentCompletedSubAgentRuns = subs.filter(run => run.status === 'completed').slice(0, 12);
  const recentFailedRuns = [
    ...orchestrators.filter(run => run.status === 'failed'),
    ...subs.filter(run => run.status === 'failed'),
  ].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
  const visibleRunIds = new Set([
    ...activeOrchestratorRuns.map(run => run.id),
    ...activeSubAgentRuns.map(run => run.id),
    ...recentCompletedOrchestratorRuns.map(run => run.id),
    ...recentCompletedSubAgentRuns.map(run => run.id),
    ...recentFailedRuns.map(run => run.id),
  ]);
  const tracesByRunId: Record<string, RunTraceEventDto[]> = {};
  for (const id of visibleRunIds) tracesByRunId[id] = (runTraceEvents.get(id) ?? []).slice(-20);
  return {
    now: new Date().toISOString(),
    activeOrchestratorRuns,
    activeSubAgentRuns,
    recentCompletedOrchestratorRuns,
    recentCompletedSubAgentRuns,
    recentFailedRuns,
    tracesByRunId,
    manifestsById: Object.fromEntries(manifestSnapshots),
  };
}

function isSubAgentRunDto(run: OrchestratorRunDto | SubAgentRunDto | undefined): run is SubAgentRunDto {
  return Boolean(run && 'orchestratorRunId' in run);
}

function publicStatusView(snapshot: ReturnType<typeof statusSnapshot>) {
  const visibleSubAgents = new Set([
    ...snapshot.activeSubAgentRuns.map(run => run.id),
    ...snapshot.recentCompletedSubAgentRuns.map(run => run.id),
    ...snapshot.recentFailedRuns
      .filter((run): run is SubAgentRunDto => 'orchestratorRunId' in run)
      .map(run => run.id),
  ]);
  const compactTrace = (runId: string) => (snapshot.tracesByRunId[runId] ?? [])
    .slice(-4)
    .map(trace => ({
      phase: trace.type,
      status: trace.status,
      summary: trace.summary.length > 160 ? `${trace.summary.slice(0, 160)}…` : trace.summary,
    }));
  const compactSubAgent = (run: SubAgentRunDto) => ({
    label: run.label,
    purpose: run.purpose,
    status: run.status,
    instruction: run.instruction.replace(/\s+/g, ' ').trim().slice(0, 220),
    provider: run.providerId,
    model: run.model,
    phase: compactTrace(run.id),
    outputSummary: run.output?.summary,
    output: run.output?.content?.replace(/\s+/g, ' ').trim().slice(0, 280),
  });
  const pendingApprovals = [...approvalRequests.values()]
    .filter(approval => approval.status === 'pending')
    .map(approval => ({
      title: approval.title,
      summary: approval.summary,
      reason: approval.reason,
      action: approval.action,
      fileCount: approval.files?.length ?? 0,
    }));

  return {
    now: snapshot.now,
    counts: {
      activeOrchestratorRuns: snapshot.activeOrchestratorRuns.length,
      activeSubAgentRuns: snapshot.activeSubAgentRuns.length,
      pendingApprovals: pendingApprovals.length,
      recentCompleted: snapshot.recentCompletedSubAgentRuns.length,
      recentFailed: snapshot.recentFailedRuns.length,
    },
    activeTasks: snapshot.activeOrchestratorRuns.map(run => ({
      request: run.userInstruction.replace(/\s+/g, ' ').trim().slice(0, 180),
      status: run.status,
      phase: compactTrace(run.id),
      subAgents: run.subAgentRunIds
        .map(id => snapshot.activeSubAgentRuns.find(sub => sub.id === id) ?? subAgentRuns.get(id))
        .filter(isSubAgentRunDto)
        .filter(sub => visibleSubAgents.has(sub.id))
        .map(compactSubAgent),
    })),
    pendingApprovals,
    recentCompleted: snapshot.recentCompletedSubAgentRuns.slice(0, 5).map(compactSubAgent),
    recentFailed: snapshot.recentFailedRuns.slice(0, 5).map(run => ({
      kind: isSubAgentRunDto(run) ? 'sub_agent' : 'orchestrator',
      label: 'label' in run ? run.label : 'Orchestrator',
      status: run.status,
      summary: isSubAgentRunDto(run) ? run.output?.summary : run.finalAnswer,
    })),
  };
}

function statusReportPrompt(snapshot: ReturnType<typeof statusSnapshot>): string {
  return [
    '아래 PublicStatusView만 근거로 현재 Collab 작업 상태를 설명하세요.',
    '대화 로그를 보고 추측하지 마세요. snapshot에 없는 작업은 확인되지 않는다고 말하세요.',
    '사용자에게 raw id, JSON 필드명, 내부 trace detail을 길게 노출하지 마세요.',
    '진행 중인 작업, 확인 대기 중인 승인, 최근 완료/실패를 짧고 명확하게 한국어로 답하세요.',
    '',
    JSON.stringify(publicStatusView(snapshot), null, 2),
  ].join('\n');
}

@WebSocketGateway({ namespace: '/chat', cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(
    @Inject('OPEN_CHAT_SESSION')     private readonly openSession: OpenChatSession,
    @Inject('PUBLISH_MESSAGE')       private readonly publishMessage: PublishMessage,
    @Inject('RECEIVE_INSTRUCTION')   private readonly receiveInstruction: ReceiveInstruction,
    @Inject('HALT_EXECUTION')        private readonly haltExecution: HaltExecution,
    @Inject('CONFIRM_PLAN')          private readonly confirmPlan: ConfirmExecutionPlan,
    @Inject('SUBMIT_ADJUSTMENT')     private readonly submitAdjustment: SubmitAdjustment,
    @Inject('CLOSE_DISCUSSION')      private readonly closeDiscussion: CloseDiscussion,
  ) {}

  handleConnection(client: Socket) {
    client.emit('connected', { socketId: client.id });
  }

  handleDisconnect(_client: Socket) {}

  @SubscribeMessage('open_session')
  handleOpenSession(@MessageBody() dto: Parameters<OpenChatSession['conduct']>[0]) {
    return this.openSession.conduct(dto);
  }

  @SubscribeMessage('publish_message')
  handlePublishMessage(@MessageBody() dto: Parameters<PublishMessage['conduct']>[0]) {
    return this.publishMessage.conduct(dto);
  }

  @SubscribeMessage('receive_instruction')
  handleReceiveInstruction(
    @ConnectedSocket() _client: Socket,
    @MessageBody() dto: Parameters<ReceiveInstruction['conduct']>[0],
  ) {
    return this.receiveInstruction.conduct(dto);
  }

  @SubscribeMessage('halt_execution')
  handleHaltExecution(@MessageBody() dto: Parameters<HaltExecution['conduct']>[0]) {
    return this.haltExecution.conduct(dto);
  }

  @SubscribeMessage('confirm_plan')
  handleConfirmPlan(@MessageBody() dto: Parameters<ConfirmExecutionPlan['conduct']>[0]) {
    return this.confirmPlan.conduct(dto);
  }

  @SubscribeMessage('submit_adjustment')
  handleSubmitAdjustment(@MessageBody() dto: Parameters<SubmitAdjustment['conduct']>[0]) {
    this.submitAdjustment.conduct(dto);
    return { ok: true };
  }

  @SubscribeMessage('close_discussion')
  handleCloseDiscussion(@MessageBody() dto: Parameters<CloseDiscussion['conduct']>[0]) {
    return this.closeDiscussion.conduct(dto);
  }

  private async applyApprovedWorkspaceEdit(
    client: Socket,
    pending: PendingWorkspaceApproval,
  ): Promise<void> {
    const approval = updateApproval(client, pending.approval, {
      status: 'approved',
      resolvedAt: Date.now(),
    });
    pendingWorkspaceApprovals.delete(approval.id);

    const subAgentRun = subAgentRuns.get(approval.subAgentRunId);
    const orchestratorRun = orchestratorRuns.get(approval.orchestratorRunId);
    if (!subAgentRun || !orchestratorRun) {
      client.emit('chat_reply_error', {
        message: '승인된 작업을 찾을 수 없습니다.',
        requestRef: pending.requestRef,
        taskRef: pending.taskRef ? { ...pending.taskRef, status: 'failed' } : undefined,
      });
      return;
    }
    if (isCancelled(orchestratorRun, subAgentRun)) return;

    emitRunTrace(client, {
      runId: subAgentRun.id,
      runKind: 'sub_agent',
      type: 'file_edit',
      status: 'running',
      summary: '사용자 승인을 받아 워크스페이스 파일 작성을 시작합니다.',
    });

    try {
      const applied = await applyWorkspaceEditPlan(
        pending.workspacePath,
        pending.plan,
        pending.allowedTargetDirs,
      );
      for (const path of applied.relativePaths) {
        client.emit('chat_trace_event', {
          event: {
            type: 'workspace_file_edit',
            action: 'create',
            path,
            status: 'success',
            summary: '파일을 워크스페이스에 기록했습니다.',
          },
          requestRef: pending.requestRef,
          taskRef: pending.taskRef ? { ...pending.taskRef, status: 'running' } : undefined,
        });
        emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'file_edit',
          status: 'success',
          summary: path,
        });
      }
      client.emit('chat_trace_event', {
        event: {
          type: 'file',
          action: 'edited',
          count: applied.relativePaths.length,
          paths: applied.relativePaths,
        },
        requestRef: pending.requestRef,
        taskRef: pending.taskRef ? { ...pending.taskRef, status: 'running' } : undefined,
      });
      const diff = await summarizeGitDiff(pending.workspacePath, applied.relativePaths);
      client.emit('chat_trace_event', {
        event: {
          type: 'git_diff',
          status: diff.files.length > 0 ? 'success' : 'failed',
          summary: diff.summary,
          files: diff.files,
        },
        requestRef: pending.requestRef,
        taskRef: pending.taskRef ? { ...pending.taskRef, status: 'running' } : undefined,
      });
      emitRunTrace(client, {
        runId: subAgentRun.id,
        runKind: 'sub_agent',
        type: 'verification',
        status: diff.files.length > 0 ? 'success' : 'failed',
        summary: `git diff: ${diff.summary}`,
        detail: diff.files,
      });

      const reply = [
        pending.plan.summary || '워크스페이스 파일 작성을 완료했습니다.',
        '',
        applied.relativePaths.length > 0
          ? `작성/수정한 파일:\n${applied.relativePaths.map(path => `- ${path}`).join('\n')}`
          : '작성된 파일이 없습니다.',
        pending.plan.verification?.length
          ? `\n확인 방법:\n${pending.plan.verification.map(step => `- ${step}`).join('\n')}`
          : '',
      ].filter(Boolean).join('\n');

      for (const delta of replyChunks(reply)) {
        client.emit('chat_reply_delta', {
          delta,
          requestRef: pending.requestRef,
          taskRef: pending.taskRef ? { ...pending.taskRef, status: 'running' } : undefined,
        });
      }

      updateSubAgentRun(client, subAgentRun, {
        status: 'completed',
        completedAt: Date.now(),
        output: {
          kind: 'workspace_edit',
          summary: pending.plan.summary,
          content: reply,
          data: { files: applied.relativePaths, verification: pending.plan.verification ?? [] },
        },
      });
      emitRunTrace(client, {
        runId: subAgentRun.id,
        runKind: 'sub_agent',
        type: 'output_created',
        status: 'success',
        summary: '워크스페이스 파일 작성 작업을 완료했습니다.',
        detail: { files: applied.relativePaths },
      });
      updateOrchestratorRun(client, orchestratorRun, {
        status: 'completed',
        completedAt: Date.now(),
        finalAnswer: reply,
      });
      client.emit('chat_reply', {
        content: reply,
        requestRef: pending.requestRef,
        taskRef: pending.taskRef ? { ...pending.taskRef, status: 'completed' } : undefined,
        completedAt: Date.now(),
      });
    } catch (err) {
      const message = friendlyAIErrorMessage(err);
      updateSubAgentRun(client, subAgentRun, {
        status: 'failed',
        completedAt: Date.now(),
        output: { kind: 'error', summary: message },
      });
      updateOrchestratorRun(client, orchestratorRun, {
        status: 'failed',
        completedAt: Date.now(),
        finalAnswer: message,
      });
      emitRunTrace(client, {
        runId: subAgentRun.id,
        runKind: 'sub_agent',
        type: 'error',
        status: 'failed',
        summary: message,
      });
      client.emit('chat_reply_error', {
        message,
        requestRef: pending.requestRef,
        taskRef: pending.taskRef ? { ...pending.taskRef, status: 'failed' } : undefined,
      });
    }
  }

  @SubscribeMessage('resolve_approval')
  async handleResolveApproval(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: { approvalId: string; approved: boolean },
  ): Promise<void> {
    const pending = pendingWorkspaceApprovals.get(dto.approvalId);
    const approval = approvalRequests.get(dto.approvalId);
    if (!pending || !approval || approval.status !== 'pending') return;

    if (!dto.approved) {
      const rejected = updateApproval(client, approval, {
        status: 'rejected',
        resolvedAt: Date.now(),
      });
      pendingWorkspaceApprovals.delete(dto.approvalId);
      const subAgentRun = subAgentRuns.get(rejected.subAgentRunId);
      const orchestratorRun = orchestratorRuns.get(rejected.orchestratorRunId);
      if (subAgentRun) {
        updateSubAgentRun(client, subAgentRun, {
          status: 'cancelled',
          completedAt: Date.now(),
          output: { kind: 'error', summary: '사용자가 권한 확인을 거부했습니다.' },
        });
      }
      if (orchestratorRun) {
        updateOrchestratorRun(client, orchestratorRun, {
          status: 'cancelled',
          completedAt: Date.now(),
          finalAnswer: '사용자가 권한 확인을 거부해 작업을 중단했습니다.',
        });
      }
      client.emit('chat_reply_error', {
        message: '사용자가 권한 확인을 거부해 작업을 중단했습니다.',
        requestRef: pending.requestRef,
        taskRef: pending.taskRef ? { ...pending.taskRef, status: 'failed' } : undefined,
      });
      return;
    }

    await this.applyApprovedWorkspaceEdit(client, pending);
  }

  @SubscribeMessage('cancel_run')
  handleCancelRun(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: { runId: string },
  ): void {
    const orchestratorRun = orchestratorRuns.get(dto.runId);
    const subAgentRun = subAgentRuns.get(dto.runId);
    if (!orchestratorRun && !subAgentRun) return;

    const now = Date.now();
    let cancelledRequestRefId: string | undefined;
    if (orchestratorRun) {
      cancelledRequestRefId = orchestratorRun.requestRefId;
      cancelledRunIds.add(orchestratorRun.id);
      const next = updateOrchestratorRun(client, orchestratorRun, {
        status: 'cancelled',
        completedAt: now,
        finalAnswer: '사용자가 작업을 중단했습니다.',
      });
      for (const subId of next.subAgentRunIds) {
        const sub = subAgentRuns.get(subId);
        if (!sub || sub.status === 'completed' || sub.status === 'failed') continue;
        cancelledRunIds.add(sub.id);
        updateSubAgentRun(client, sub, {
          status: 'cancelled',
          completedAt: now,
          output: { kind: 'error', summary: '사용자가 작업을 중단했습니다.' },
        });
      }
    }
    if (subAgentRun) {
      cancelledRunIds.add(subAgentRun.id);
      updateSubAgentRun(client, subAgentRun, {
        status: 'cancelled',
        completedAt: now,
        output: { kind: 'error', summary: '사용자가 작업을 중단했습니다.' },
      });
      const parent = orchestratorRuns.get(subAgentRun.orchestratorRunId);
      if (parent && parent.status !== 'completed' && parent.status !== 'failed') {
        cancelledRequestRefId = parent.requestRefId;
        cancelledRunIds.add(parent.id);
        updateOrchestratorRun(client, parent, {
          status: 'cancelled',
          completedAt: now,
          finalAnswer: '사용자가 작업을 중단했습니다.',
        });
      }
    }

    for (const pending of pendingWorkspaceApprovals.values()) {
      if (
        pending.approval.orchestratorRunId === dto.runId ||
        pending.approval.subAgentRunId === dto.runId
      ) {
        pendingWorkspaceApprovals.delete(pending.approval.id);
        updateApproval(client, pending.approval, {
          status: 'cancelled',
          resolvedAt: now,
        });
      }
    }

    if (cancelledRequestRefId) {
      const requestRef = chatRequestRefs.get(cancelledRequestRefId);
      const taskRef = chatTaskRefs.get(cancelledRequestRefId);
      client.emit('chat_reply_error', {
        message: '사용자가 작업을 중단했습니다.',
        requestRef,
        taskRef: taskRef ? { ...taskRef, status: 'failed' } : undefined,
      });
    }
  }

  @SubscribeMessage('parse_workflow_modification')
  async handleParseWorkflowModification(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: { teamId: string; userId: string; text: string; stepContext: StepContextDto[] },
  ): Promise<void> {
    try {
      const { modelProviders, modelAuth } = await fetchTeamModelSettings(dto.teamId, dto.userId);
      const { client: aiClient } = createServerAIClient({
        providers: modelProviders,
        auth: modelAuth,
      });
      if (!aiClient) {
        client.emit('workflow_modification_proposed', { modification: null });
        return;
      }

      const modification = await parseWorkflowModification(dto.text, dto.stepContext, aiClient);
      client.emit('workflow_modification_proposed', { modification });
    } catch {
      client.emit('workflow_modification_proposed', { modification: null });
    }
  }

  @SubscribeMessage('send_chat_prompt')
  async handleSendChatPrompt(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: {
      teamId: string;
      userId: string;
      content: string;
      history: { role: 'user' | 'assistant'; content: string }[];
      providerId?: string;
      model?: string;
      reasoningEffort?: 'low' | 'medium' | 'high';
      attachments?: { path: string; name: string; content?: string }[];
      contextRefs?: ChatContextRefDto[];
      workspacePath?: string;
      requestRef?: { id: string; label: string; excerpt: string };
      taskRef?: { id: string; label: string; status?: 'queued' | 'running' | 'completed' | 'failed' };
    },
  ): Promise<void> {
    const requestRef = requestRefFor(dto);
    chatRequestRefs.set(requestRef.id, requestRef);
    chatTaskRefs.set(requestRef.id, dto.taskRef);
    let orchestratorRun: OrchestratorRunDto | undefined;
    let subAgentRun: SubAgentRunDto | undefined;
    try {
      const { modelProviders, modelAuth } = await fetchTeamModelSettings(dto.teamId, dto.userId);
      const { client: aiClient, error } = createServerAIClient({
        providers: modelProviders,
        auth: modelAuth,
        preferredProviderId: dto.providerId,
        preferredModel: dto.model,
        preferredReasoningEffort: dto.reasoningEffort,
      });
      if (!aiClient) {
        client.emit('chat_reply_error', {
          message: error ?? 'Preset 설정에서 AI 모델을 구성해 주세요.',
          requestRef,
          taskRef: dto.taskRef,
        });
        return;
      }
      orchestratorRun = createOrchestratorRun(client, {
        requestRef,
        content: dto.content,
        contextRefs: dto.contextRefs,
      });
      const aliases = authAliases(dto.providerId);
      const selectedAuth = modelAuth.find(entry => aliases.includes(entry.providerId))
        ?? modelAuth.find(entry => entry.authenticated);
      const toolPolicy = chatToolPolicy(selectedAuth?.toolPolicy, dto.workspacePath);
      const effectiveAttachments = toolPolicy.fileRead === 'disabled' ? [] : dto.attachments;

      client.emit('chat_reply_started', {
        requestRef,
        taskRef: dto.taskRef ? { ...dto.taskRef, status: 'running' } : undefined,
        startedAt: Date.now(),
      });

      if (isStatusQuery(dto.content)) {
        subAgentRun = createSubAgentRun(client, orchestratorRun, {
          label: '작업 상태 보고',
          purpose: '현재 Orchestrator/Sub-agent run registry를 확인해 사용자에게 설명합니다.',
          instruction: 'RunStatusSnapshot만 근거로 현재 진행 중인 작업, 최근 완료/실패 작업, sub-agent 지시와 trace를 설명하세요.',
          contextRefs: dto.contextRefs,
          providerId: dto.providerId,
          model: dto.model,
        });
        createManifestSnapshot(client, subAgentRun, {
          providerId: dto.providerId,
          model: dto.model,
          workspacePath: dto.workspacePath,
          toolPolicy,
        });
        emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'model_started',
          status: 'running',
          summary: 'Status Reporter LLM이 RunStatusSnapshot을 읽는 중입니다.',
        });

        const chatInput = {
          system: [
            chatSystemPrompt(dto.workspacePath),
            '당신은 Collab Orchestrator의 상태 보고 sub-agent입니다.',
            '제공된 snapshot 밖의 작업 상태는 추측하지 마세요.',
          ].join('\n\n'),
          messages: [{ role: 'user' as const, content: statusReportPrompt(statusSnapshot()) }],
          model: dto.model,
          reasoningEffort: dto.reasoningEffort,
          toolPolicy,
        };

        let reply = '';
        if (aiClient.streamText) {
          for await (const event of aiClient.streamText(chatInput)) {
            if (isCancelled(orchestratorRun, subAgentRun)) return;
            if (event.type === 'text_delta') reply += event.text;
            if (event.type === 'completed') {
              reply = event.text;
              continue;
            }
            if (event.type === 'reasoning_summary_delta') {
              emitRunTrace(client, {
                runId: subAgentRun.id,
                runKind: 'sub_agent',
                type: 'reasoning_delta',
                status: 'running',
                summary: event.text.slice(0, 240),
              });
            }
            if (event.type !== 'started') {
              emitStreamEvent(client, event, {
                requestRef,
                taskRef: dto.taskRef,
              });
            }
          }
        } else {
          reply = await aiClient.generateText(chatInput);
          for (const delta of replyChunks(reply)) {
            client.emit('chat_reply_delta', {
              delta,
              requestRef,
              taskRef: dto.taskRef ? { ...dto.taskRef, status: 'running' } : undefined,
            });
          }
        }
        subAgentRun = updateSubAgentRun(client, subAgentRun, {
          status: 'completed',
          completedAt: Date.now(),
          output: { kind: 'text', summary: '작업 상태 보고를 완료했습니다.', content: reply },
        });
        emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'output_created',
          status: 'success',
          summary: '상태 보고 답변을 생성했습니다.',
        });
        orchestratorRun = updateOrchestratorRun(client, orchestratorRun, {
          status: 'completed',
          completedAt: Date.now(),
          finalAnswer: reply,
        });
        client.emit('chat_reply', {
          content: reply,
          requestRef,
          taskRef: dto.taskRef ? { ...dto.taskRef, status: 'completed' } : undefined,
          completedAt: Date.now(),
        });
        return;
      }

      if (dto.workspacePath?.trim() && isWorkspaceEditRequest(dto.content)) {
        if (toolPolicy.workspaceEdit === 'disabled') {
          const reply = [
            '현재 선택한 AI 모델 권한에서 워크스페이스 수정이 비활성화되어 있어 파일을 작성하지 않았습니다.',
            'Preset의 개인 환경 설정에서 워크스페이스 수정을 `제안만` 또는 `허용`으로 바꾸면, 다음 요청부터 파일 작성 계획과 승인 절차를 진행할 수 있습니다.',
          ].join('\n');
          subAgentRun = createSubAgentRun(client, orchestratorRun, {
            label: '워크스페이스 파일 작성 권한 확인',
            purpose: '선택한 모델 권한에 따라 파일 수정 요청을 처리할 수 있는지 확인합니다.',
            instruction: dto.content,
            contextRefs: dto.contextRefs,
            providerId: dto.providerId,
            model: dto.model,
          });
          subAgentRun = updateSubAgentRun(client, subAgentRun, {
            status: 'completed',
            completedAt: Date.now(),
            output: { kind: 'text', summary: '워크스페이스 수정 권한이 비활성화되어 작업을 중단했습니다.', content: reply },
          });
          orchestratorRun = updateOrchestratorRun(client, orchestratorRun, {
            status: 'completed',
            completedAt: Date.now(),
            finalAnswer: reply,
          });
          for (const delta of replyChunks(reply)) {
            client.emit('chat_reply_delta', {
              delta,
              requestRef,
              taskRef: dto.taskRef ? { ...dto.taskRef, status: 'running' } : undefined,
            });
          }
          client.emit('chat_reply', {
            content: reply,
            requestRef,
            taskRef: dto.taskRef ? { ...dto.taskRef, status: 'completed' } : undefined,
            completedAt: Date.now(),
          });
          return;
        }
        const targetDirectories = workspaceDirectoryTargets(dto.contextRefs);
        subAgentRun = createSubAgentRun(client, orchestratorRun, {
          label: '워크스페이스 파일 작성',
          purpose: '사용자 요청을 파일 생성/수정 계획으로 변환하고 런타임이 적용할 산출물을 준비합니다.',
          instruction: workspaceEditPrompt({
            content: dto.content,
            workspacePath: dto.workspacePath,
            history: dto.history,
            contextRefs: dto.contextRefs,
            attachments: effectiveAttachments,
            targetDirectories,
          }),
          contextRefs: dto.contextRefs,
          providerId: dto.providerId,
          model: dto.model,
        });
        createManifestSnapshot(client, subAgentRun, {
          providerId: dto.providerId,
          model: dto.model,
          workspacePath: dto.workspacePath,
          toolPolicy,
        });
        client.emit('chat_trace_event', {
          event: {
            type: 'step',
            label: '워크스페이스 파일 작성 계획을 생성하는 중',
            content: dto.workspacePath,
          },
          requestRef,
          taskRef: dto.taskRef ? { ...dto.taskRef, status: 'running' } : undefined,
        });
        emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'file_plan',
          status: 'running',
          summary: '워크스페이스 파일 작성 계획을 생성하는 중입니다.',
        });

        const plan = await aiClient.generateStructured<WorkspaceEditPlan>({
          system: [
            chatSystemPrompt(dto.workspacePath),
            'You are a workspace edit planner. Return only JSON matching the schema.',
          ].join('\n\n'),
          user: workspaceEditPrompt({
            content: dto.content,
            workspacePath: dto.workspacePath,
            history: dto.history,
            contextRefs: dto.contextRefs,
            attachments: effectiveAttachments,
            targetDirectories,
          }),
          schema: WORKSPACE_EDIT_PLAN_SCHEMA,
          model: dto.model,
          provider: dto.providerId,
        });
        client.emit('chat_trace_event', {
          event: {
            type: 'workspace_edit_plan',
            summary: plan.summary,
            fileCount: plan.files.length,
          },
          requestRef,
          taskRef: dto.taskRef ? { ...dto.taskRef, status: 'running' } : undefined,
        });
        emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'file_plan',
          status: 'success',
          summary: `${plan.files.length}개 파일 작성 계획을 생성했습니다.`,
          detail: plan.files.map(file => ({ path: file.path, action: file.action })),
        });

        if (isCancelled(orchestratorRun, subAgentRun)) return;
        const approval: ApprovalRequestDto = {
          id: runId('approval'),
          orchestratorRunId: orchestratorRun.id,
          subAgentRunId: subAgentRun.id,
          requestRefId: requestRef.id,
          title: '워크스페이스 파일 작성 승인',
          summary: plan.summary || `${plan.files.length}개 파일을 작성/수정하려고 합니다.`,
          reason: toolPolicy.workspaceEdit === 'proposalOnly'
            ? '현재 모델 권한이 제안 모드이므로, 파일 적용 전 사용자 승인이 필요합니다.'
            : '워크스페이스 수정 권한이 허용되어 있지만, 로컬 파일 쓰기 전 사용자 확인을 거칩니다.',
          action: 'workspace_edit',
          status: 'pending',
          requestedAt: Date.now(),
          files: plan.files.map(file => ({ path: file.path, action: file.action })),
        };
        approvalRequests.set(approval.id, approval);
        pendingWorkspaceApprovals.set(approval.id, {
          approval,
          socketId: client.id,
          workspacePath: dto.workspacePath,
          plan,
          allowedTargetDirs: targetDirectories,
          requestRef,
          taskRef: dto.taskRef,
        });
        client.emit('approval_requested', { approval });
        client.emit('chat_trace_event', {
          event: {
            type: 'step',
            label: '권한 확인 대기',
            content: `${plan.files.length}개 파일 작성 승인 필요`,
          },
          requestRef,
          taskRef: dto.taskRef ? { ...dto.taskRef, status: 'running' } : undefined,
        });
        emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'tool_call',
          status: 'running',
          summary: '워크스페이스 파일 작성 전 사용자 권한 확인을 기다리는 중입니다.',
          detail: approval.files,
        });
        return;
      }

      subAgentRun = createSubAgentRun(client, orchestratorRun, {
        label: '모델 응답 생성',
        purpose: '사용자 요청과 명시 컨텍스트를 바탕으로 답변을 생성합니다.',
        instruction: withContextRefs(dto.content, dto.contextRefs),
        contextRefs: dto.contextRefs,
        providerId: dto.providerId,
        model: dto.model,
      });
      createManifestSnapshot(client, subAgentRun, {
        providerId: dto.providerId,
        model: dto.model,
        workspacePath: dto.workspacePath,
        toolPolicy,
      });
      emitRunTrace(client, {
        runId: subAgentRun.id,
        runKind: 'sub_agent',
        type: 'model_started',
        status: 'running',
        summary: `${dto.providerId ?? 'selected provider'} 모델 응답 생성을 시작했습니다.`,
      });
      const chatInput = {
        system: chatSystemPrompt(dto.workspacePath),
        messages: [...dto.history, { role: 'user' as const, content: withContextRefs(dto.content, dto.contextRefs) }],
        model: dto.model,
        reasoningEffort: dto.reasoningEffort,
        attachments: effectiveAttachments,
        toolPolicy,
      };

      if (aiClient.streamText) {
        let streamedText = '';
        for await (const event of aiClient.streamText(chatInput)) {
          if (isCancelled(orchestratorRun, subAgentRun)) return;
          if (event.type === 'text_delta') streamedText += event.text;
          if (event.type === 'completed') {
            streamedText = event.text;
            continue;
          }
          if (event.type === 'reasoning_summary_delta' && subAgentRun) {
            emitRunTrace(client, {
              runId: subAgentRun.id,
              runKind: 'sub_agent',
              type: 'reasoning_delta',
              status: 'running',
              summary: event.text.slice(0, 240),
            });
          }
          if (event.type === 'trace_event' && subAgentRun) {
            emitRunTrace(client, {
              runId: subAgentRun.id,
              runKind: 'sub_agent',
              type: event.event.type === 'web' ? 'web_fetch'
                : event.event.type === 'tool' ? 'tool_call'
                : event.event.type === 'file' ? 'file_edit'
                : 'model_started',
              status: 'running',
              summary: JSON.stringify(event.event).slice(0, 240),
              detail: event.event,
            });
          }
          if (event.type !== 'started') {
            emitStreamEvent(client, event, {
              requestRef,
              taskRef: dto.taskRef,
            });
          }
        }
        subAgentRun = updateSubAgentRun(client, subAgentRun, {
          status: 'completed',
          completedAt: Date.now(),
          output: { kind: 'text', summary: '모델 응답 생성을 완료했습니다.', content: streamedText },
        });
        emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'output_created',
          status: 'success',
          summary: '모델 응답을 생성했습니다.',
        });
        orchestratorRun = updateOrchestratorRun(client, orchestratorRun, {
          status: 'completed',
          completedAt: Date.now(),
          finalAnswer: streamedText,
        });
        client.emit('chat_reply', {
          content: streamedText,
          requestRef,
          taskRef: dto.taskRef ? { ...dto.taskRef, status: 'completed' } : undefined,
          completedAt: Date.now(),
        });
        return;
      }

      const reply = await aiClient.generateText(chatInput);
      for (const delta of replyChunks(reply)) {
        client.emit('chat_reply_delta', {
          delta,
          requestRef,
          taskRef: dto.taskRef ? { ...dto.taskRef, status: 'running' } : undefined,
        });
      }
      if (subAgentRun) {
        subAgentRun = updateSubAgentRun(client, subAgentRun, {
          status: 'completed',
          completedAt: Date.now(),
          output: { kind: 'text', summary: '모델 응답 생성을 완료했습니다.', content: reply },
        });
        emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'output_created',
          status: 'success',
          summary: '모델 응답을 생성했습니다.',
        });
      }
      if (orchestratorRun) {
        orchestratorRun = updateOrchestratorRun(client, orchestratorRun, {
          status: 'completed',
          completedAt: Date.now(),
          finalAnswer: reply,
        });
      }
      client.emit('chat_reply', {
        content: reply,
        requestRef,
        taskRef: dto.taskRef ? { ...dto.taskRef, status: 'completed' } : undefined,
        completedAt: Date.now(),
      });
    } catch (err) {
      const message = friendlyAIErrorMessage(err);
      if (subAgentRun) {
        subAgentRun = updateSubAgentRun(client, subAgentRun, {
          status: 'failed',
          completedAt: Date.now(),
          output: { kind: 'error', summary: message },
        });
        emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'error',
          status: 'failed',
          summary: message,
        });
      }
      if (orchestratorRun) {
        orchestratorRun = updateOrchestratorRun(client, orchestratorRun, {
          status: 'failed',
          completedAt: Date.now(),
          finalAnswer: message,
        });
        emitRunTrace(client, {
          runId: orchestratorRun.id,
          runKind: 'orchestrator',
          type: 'error',
          status: 'failed',
          summary: message,
        });
      }
      client.emit('chat_reply_error', {
        message,
        requestRef,
        taskRef: dto.taskRef ? { ...dto.taskRef, status: 'failed' } : undefined,
      });
    }
  }
}
