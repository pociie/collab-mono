import 'reflect-metadata';
import { Inject } from '@nestjs/common';
import {
  WebSocketGateway, WebSocketServer,
  SubscribeMessage, MessageBody, ConnectedSocket,
  OnGatewayConnection, OnGatewayDisconnect,
} from '@nestjs/websockets';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { isAbsolute, relative, resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { promisify } from 'node:util';
import type { Server, Socket } from 'socket.io';
import type {
  OpenChatSession, PublishMessage, ReceiveInstruction,
  HaltExecution, ConfirmExecutionPlan, SubmitAdjustment, CloseDiscussion,
} from '@collab/feature-chat';
import type { AgentRuntimeUserProfile, WorkflowAIStreamEvent, WorkflowAIToolPolicy } from '@collab/feature-agent';
import {
  nodeWorkspaceContextHydrator,
  createSqliteSessionStore,
  createInspectContextUseCase,
  createEvaluateContextSufficiencyUseCase,
  createEvaluateExecutionConfidenceUseCase,
  createValidateAgentConsensusUseCase,
  createRecordWorkflowObservationUseCase,
  InMemoryHarnessMetricConfigRepository,
  InMemoryWorkflowQualityProfileRepository,
  computeBudgetReport,
  budgetKindForContextKind,
  planBudgetCompaction,
} from '@collab/feature-agent';
import type {
  HydratedWorkspaceRef,
  SessionRecallPort,
  BudgetUsageItem,
  CompactionItem,
  ContextRequestIntent,
  EvaluateContextSufficiency,
  ExecutionTaskClass,
  ConsensusAgentOutput,
  WorkflowObservation,
} from '@collab/feature-agent';
import { createChatContextReviewer } from './ai/context-reviewer-client.js';
import { parseWorkflowModification } from './ai/workflow-modification-parser.js';
import type { StepContextDto } from './ai/workflow-modification-parser.js';
import { fetchTeamModelSettings } from './ai/team-settings-client.js';
import { fetchDocumentBody } from './ai/workspace-document-client.js';
import type {
  CollabAgentEntryDto,
  LocalWorkflowDeclarationDto,
  TeamModelSettings,
} from './ai/team-settings-client.js';
import { createServerAIClient } from './ai/server-ai-clients.js';

const ORCHESTRATOR_SYSTEM_PROMPT = [
  '당신은 Collab 워크스페이스의 오케스트레이터 AI입니다. 사용자의 미션 진행을 돕습니다.',
  '실행 환경은 사용자의 로컬에서 인증된 AI CLI/SDK를 통해 제공됩니다.',
  '첨부된 로컬 파일 컨텍스트가 있으면 해당 내용을 우선 참고합니다.',
  '도구 사용 여부는 사용자 개인 모델 설정의 Tool 정책을 따릅니다.',
  '응답은 한국어로 작성해주세요. 추론 과정도 가능하면 한국어로 작성해주세요.',
].join('\n');

const execFileAsync = promisify(execFile);
const COLLAB_ROOT = process.env['COLLAB_ROOT'] ?? process.cwd();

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
    providerNativeTools: 'disabled',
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
      truncated?: boolean;
    }
  | {
      kind: 'workspace_directory';
      path: string;
      name: string;
      role?: 'target' | 'context';
      tree?: string;
      fileCount?: number;
      // 디렉터리 주변에서 발견한 context 파일(AGENTS/CLAUDE/.collab 등). prompt에만 사용, 표시 불변.
      contextFiles?: Array<{ name: string; path: string; content: string; truncated: boolean }>;
    }
  | {
      kind: 'mission_doc';
      id: string;
      label: string;
      excerpt?: string;
      // workspace 서비스에서 조회한 문서 body 요약. prompt에만 사용, 표시 excerpt는 불변.
      body?: string;
    }
  | {
      kind: 'git_diff';
      id: string;
      label: string;
      excerpt?: string;
      summary?: string;
      files?: GitDiffFileSummary[];
    }
  | {
      kind: 'orchestrator_run';
      runId: string;
      label: string;
      excerpt?: string;
      // durable storage에서 recall된 내용(in-memory hot cache가 비었을 때 채워진다).
      userInstruction?: string;
      finalAnswer?: string;
      recalled?: boolean;
    }
  | {
      kind: 'sub_agent_run';
      runId: string;
      label: string;
      excerpt?: string;
      instruction?: string;
      outputContent?: string;
      recalled?: boolean;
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
  files?: Array<{ path: string; action: 'create' | 'update'; patch?: string }>;
};

// 적용 전 승인 카드에 보여줄 diff를 계획 content로 합성한다(아직 파일 미작성).
function synthesizeApprovalPatch(path: string, action: 'create' | 'update', content: string): string {
  const header = action === 'create'
    ? `--- /dev/null\n+++ b/${path}`
    : `--- a/${path}\n+++ b/${path}`;
  const slice = content.length > MAX_PATCH_CHARS ? `${content.slice(0, MAX_PATCH_CHARS)}\n… (생략됨)` : content;
  const body = slice.split('\n').map(line => `+${line}`).join('\n');
  return `${header}\n${body}`;
}

type PendingWorkspaceApproval = {
  approval: ApprovalRequestDto;
  socketId: string;
  workspacePath: string;
  plan: WorkspaceEditPlan;
  requestRef: { id: string; label: string; excerpt: string };
  taskRef?: { id: string; label: string; status?: 'queued' | 'running' | 'completed' | 'failed' };
};

type DryRunRoute = 'status_query' | 'workspace_edit_plan' | 'model_response';

type ChatPromptDryRunDto = {
  teamId: string;
  userId: string;
  content: string;
  providerId?: string;
  model?: string;
  reasoningEffort?: 'low' | 'medium' | 'high';
  attachments?: { path: string; name: string; content?: string }[];
  contextRefs?: ChatContextRefDto[];
  workspacePath?: string;
  requestRef?: { id: string; label: string; excerpt: string };
};

type ChatPromptDryRunSuccessResult = {
  ok: true;
  mode: 'dry-run';
  route: DryRunRoute;
  requestRef: { id: string; label: string; excerpt: string };
  requiresApproval: boolean;
  toolPolicy: WorkflowAIToolPolicy;
  contextRefCount: number;
  attachmentCount: number;
  expectedEvents: string[];
  notes: string[];
};

type ChatPromptDryRunErrorResult = {
  ok: false;
  mode: 'dry-run';
  route: DryRunRoute;
  requestRef: { id: string; label: string; excerpt: string };
  error: string;
  expectedEvents: string[];
  notes: string[];
};

type ChatPromptDryRunResult = ChatPromptDryRunSuccessResult | ChatPromptDryRunErrorResult;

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

// 클라이언트가 workspacePath를 보내지 않았더라도, @로 명시한 디렉터리(target)의
// 절대 경로가 있으면 그 부모 디렉터리를 워크스페이스 루트로 역추론한다.
// 클라이언트 측 역추론(OrchestratorChat)이 누락된 경우에 대한 서버 방어막이다.
function inferWorkspacePathFromContextRefs(
  refs: readonly ChatContextRefDto[] | undefined,
): string | undefined {
  if (!refs?.length) return undefined;
  const targetDir = refs.find(
    (ref): ref is Extract<ChatContextRefDto, { kind: 'workspace_directory' }> =>
      ref.kind === 'workspace_directory' && ref.role === 'target' && isAbsolute(ref.path),
  );
  if (!targetDir) return undefined;
  const parent = dirname(resolve(targetDir.path));
  return parent && parent !== '.' ? parent : undefined;
}

// @ run 참조(orchestrator_run / sub_agent_run)를 durable storage에서 복원한다.
// in-memory hot cache(Map)에 있으면 그대로 두고, 비었을 때만(재시작 등) store로 recall한다.
async function recallRunRef(
  ref: ChatContextRefDto,
  store: SessionRecallPort | undefined,
): Promise<ChatContextRefDto> {
  if (ref.kind === 'orchestrator_run') {
    if (orchestratorRuns.has(ref.runId) || !store) return ref;
    const snapshot = await store.getRunRecall(ref.runId).catch(() => null);
    if (!snapshot) return ref;
    return {
      ...ref,
      userInstruction: snapshot.userInstruction,
      finalAnswer: snapshot.finalAnswer,
      recalled: true,
    };
  }
  if (ref.kind === 'sub_agent_run') {
    if (subAgentRuns.has(ref.runId) || !store) return ref;
    const snapshot = await store.getRunRecall(ref.runId).catch(() => null);
    if (!snapshot) return ref;
    return {
      ...ref,
      instruction: snapshot.instruction,
      outputContent: snapshot.outputContent ?? snapshot.outputSummary,
      recalled: true,
    };
  }
  return ref;
}

// @document 참조를 workspace 서비스에서 body 요약으로 enrich한다(prompt 전용, 표시 불변).
async function enrichMissionDoc(
  ref: ChatContextRefDto,
  teamId: string | undefined,
): Promise<ChatContextRefDto> {
  if (ref.kind !== 'mission_doc' || !teamId) return ref;
  const summary = await fetchDocumentBody(teamId, ref.id).catch(() => null);
  return summary?.body ? { ...ref, body: summary.body } : ref;
}

async function enrichGitDiffRef(
  ref: ChatContextRefDto,
  workspacePath: string | undefined,
): Promise<ChatContextRefDto> {
  if (ref.kind !== 'git_diff' || !workspacePath?.trim()) return ref;
  const diff = await summarizeGitDiff(workspacePath, []).catch(() => null);
  return diff ? {
    ...ref,
    summary: diff.summary,
    files: diff.files,
    excerpt: diff.summary,
  } : ref;
}

async function hydrateContextRefs(
  refs: readonly ChatContextRefDto[] | undefined,
  workspacePath: string | undefined,
  store?: SessionRecallPort,
  teamId?: string,
): Promise<readonly ChatContextRefDto[]> {
  if (!refs || refs.length === 0) return refs ?? [];

  // 1) @ run 참조는 durable storage로 recall, @document는 workspace 서비스로 body enrich.
  const recalled = await Promise.all(
    refs.map(async ref => enrichMissionDoc(await recallRunRef(ref, store), teamId)),
  );

  if (!workspacePath?.trim()) return recalled;

  const withDiff = await Promise.all(
    recalled.map(ref => enrichGitDiffRef(ref, workspacePath)),
  );

  // 2) workspace 파일/디렉터리는 로컬 파일시스템에서 hydrate
  const workspaceRefs = withDiff.filter(
    (ref): ref is Extract<ChatContextRefDto, { kind: 'workspace_file' | 'workspace_directory' }> =>
      (ref.kind === 'workspace_file' && !ref.content) ||
      ref.kind === 'workspace_directory',
  );
  if (workspaceRefs.length === 0) return withDiff;

  const hydrated = await nodeWorkspaceContextHydrator.hydrate(workspaceRefs, workspacePath);
  const hydratedByPath = new Map<string, HydratedWorkspaceRef>(
    hydrated.map((h: HydratedWorkspaceRef) => [h.path, h]),
  );

  return withDiff.map(ref => {
    if (ref.kind !== 'workspace_file' && ref.kind !== 'workspace_directory') return ref;
    const h = hydratedByPath.get(ref.path);
    if (!h) return ref;
    return h as ChatContextRefDto;
  });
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
        ref.content ? `content:\n${ref.content}` : '(파일 내용을 읽지 못했습니다)',
        ref.truncated ? `(파일이 길어 일부만 포함되었습니다)` : '',
      ].filter(Boolean).join('\n');
    }
    if (ref.kind === 'workspace_directory') {
      // 발견한 주변 context 파일(AGENTS/CLAUDE/.collab 등)은 모델 입력에만 덧붙인다.
      const contextFilesBlock = (ref.contextFiles ?? []).length > 0
        ? [
            '주변 프로젝트 지침 파일:',
            ...(ref.contextFiles ?? []).map(file =>
              `--- ${file.name} (${file.path})${file.truncated ? ' · 일부만 포함' : ''} ---\n${file.content}`,
            ),
          ].join('\n')
        : '';
      return [
        `[참조 컨텍스트 ${index + 1}: 워크스페이스 디렉터리]`,
        `path: ${ref.path}`,
        `name: ${ref.name}`,
        `role: ${ref.role ?? 'context'}`,
        ref.role === 'target'
          ? '이 디렉터리는 사용자가 파일 생성/수정 대상으로 지정한 위치입니다.'
          : '',
        ref.tree ? `directory tree:\n${ref.tree}` : '',
        ref.fileCount !== undefined ? `fileCount: ${ref.fileCount}` : '',
        contextFilesBlock,
      ].filter(Boolean).join('\n');
    }
    if (ref.kind === 'orchestrator_run') {
      // hot cache(Map) 우선, 없으면 durable recall로 채워진 ref 값 사용.
      const run = orchestratorRuns.get(ref.runId);
      const instruction = run?.userInstruction ?? ref.userInstruction;
      const finalAnswer = run?.finalAnswer ?? ref.finalAnswer;
      return [
        `[참조 컨텍스트 ${index + 1}: Orchestrator Run${ref.recalled ? ' · 세션 recall' : ''}]`,
        `runId: ${ref.runId}`,
        `label: ${ref.label}`,
        ref.excerpt ? `excerpt: ${ref.excerpt}` : '',
        instruction ? `instruction:\n${instruction}` : '',
        finalAnswer ? `finalAnswer:\n${finalAnswer}` : '',
      ].filter(Boolean).join('\n');
    }
    if (ref.kind === 'sub_agent_run') {
      const run = subAgentRuns.get(ref.runId);
      const instruction = run?.instruction ?? ref.instruction;
      const output = run?.output?.content ?? ref.outputContent;
      return [
        `[참조 컨텍스트 ${index + 1}: Sub-agent Run${ref.recalled ? ' · 세션 recall' : ''}]`,
        `runId: ${ref.runId}`,
        `label: ${ref.label}`,
        ref.excerpt ? `excerpt: ${ref.excerpt}` : '',
        instruction ? `instruction:\n${instruction}` : '',
        output ? `output:\n${output}` : '',
        run?.output?.data ? `data:\n${JSON.stringify(run.output.data, null, 2)}` : '',
      ].filter(Boolean).join('\n');
    }
    if (ref.kind === 'git_diff') {
      const fileBlocks = (ref.files ?? []).map(file => [
        `--- ${file.path}${file.status ? ` (${file.status})` : ''} ---`,
        file.binary
          ? '(binary file)'
          : file.patch ?? `+${file.additions ?? 0} -${file.deletions ?? 0}`,
      ].join('\n'));
      return [
        `[참조 컨텍스트 ${index + 1}: Git Diff]`,
        `id: ${ref.id}`,
        `label: ${ref.label}`,
        ref.summary ? `summary: ${ref.summary}` : ref.excerpt ? `summary: ${ref.excerpt}` : '',
        fileBlocks.length > 0 ? `files:\n${fileBlocks.join('\n\n')}` : '(변경된 파일이 없거나 diff를 읽지 못했습니다)',
      ].filter(Boolean).join('\n');
    }
    return [
      `[참조 컨텍스트 ${index + 1}: 미션 문서]`,
      `id: ${ref.id}`,
      `label: ${ref.label}`,
      ref.excerpt ? `excerpt: ${ref.excerpt}` : '',
      ref.body ? `body 요약:\n${ref.body}` : '',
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

async function applyWorkspaceEditPlan(
  root: string,
  plan: WorkspaceEditPlan,
): Promise<{ writtenPaths: string[]; relativePaths: string[] }> {
  const writtenPaths: string[] = [];
  const relativePaths: string[] = [];
  const workspaceRoot = resolve(root);

  for (const file of plan.files ?? []) {
    if (!file.path?.trim()) continue;
    const target = resolveWorkspaceFile(workspaceRoot, file.path);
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
  patch?: string;
};

const MAX_PATCH_CHARS = 8_000;
const MAX_PATCH_FILES = 8;

// 파일별 unified diff 본문을 수집한다. untracked(신규) 파일은 git diff에 잡히지
// 않으므로 --no-index로 /dev/null과 비교해 전체 내용을 + 라인으로 얻는다.
async function filePatch(root: string, path: string, untracked: boolean): Promise<string | undefined> {
  const args = untracked
    ? ['-C', root, 'diff', '--no-index', '--unified=3', '--', '/dev/null', path]
    : ['-C', root, 'diff', 'HEAD', '--unified=3', '--', path];
  // --no-index는 차이가 있으면 exit code 1로 reject되지만 stdout에 patch가 담긴다.
  const result = await execFileAsync('git', args, { timeout: 8_000, maxBuffer: 1024 * 512 })
    .catch((err: { stdout?: string }) => ({ stdout: err?.stdout ?? '' }));
  const stdout = String(result.stdout ?? '').trim();
  if (!stdout) return undefined;
  return stdout.length > MAX_PATCH_CHARS ? `${stdout.slice(0, MAX_PATCH_CHARS)}\n… (생략됨)` : stdout;
}

async function summarizeGitDiff(
  root: string,
  relativePaths: readonly string[],
): Promise<{ summary: string; files: GitDiffFileSummary[] }> {
  const paths = relativePaths.filter(Boolean);
  const pathArgs = paths.length > 0 ? ['--', ...paths] : [];

  try {
    const [numstat, status] = await Promise.all([
      execFileAsync('git', ['-C', root, 'diff', 'HEAD', '--numstat', ...pathArgs], {
        timeout: 8_000,
        maxBuffer: 1024 * 256,
      }).catch(() => ({ stdout: '', stderr: '' })),
      execFileAsync('git', ['-C', root, 'status', '--short', ...pathArgs], {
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
    const pathsToEnsure = paths.length > 0 ? paths : [...statusByPath.keys()];
    for (const path of pathsToEnsure) {
      if (!files.some(file => file.path === path) && statusByPath.has(path)) {
        files.push({ path, status: statusByPath.get(path) });
      }
    }

    // 파일별 실제 patch 본문 수집 (앞쪽 일부 파일만)
    await Promise.all(files.slice(0, MAX_PATCH_FILES).map(async file => {
      if (file.binary) return;
      const untracked = (file.status ?? '').includes('?');
      file.patch = await filePatch(root, file.path, untracked);
    }));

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

type RunStatus = 'queued' | 'running' | 'waiting_approval' | 'completed' | 'failed' | 'cancelled';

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
  reasoningStream?: string;
  boundFlowIds?: string[];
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
  flowId?: string;
  output?: {
    kind: 'text' | 'structured' | 'workspace_edit' | 'error';
    summary: string;
    content?: string;
    data?: unknown;
  };
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  reasoningStream?: string;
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
    | 'context_inspection'
    | 'context_compaction'
    | 'context_sufficiency'
    | 'confidence'
    | 'consensus'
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
  skills: Array<{ name: string; source: string; path?: string; description?: string }>;
  mcps: Array<{ name: string; transport?: string; command?: string; description?: string }>;
  initScripts: string[];
  loadedContext?: Array<{
    kind: ChatContextRefDto['kind'] | 'workspace_root' | 'agent_instruction' | 'session_recall';
    label: string;
    path?: string;
    excerpt?: string;
  }>;
  handoff?: {
    flowId: string;
    fromAgentId?: string;
    toAgentId?: string;
    trigger?: string;
    context?: string;
    policy?: {
      maxSessionWait?: string;
      maxCoordination?: number;
    };
    confidencePolicy?: {
      threshold: number;
      spawnBudgetHint: number;
      lowConfidenceAction: 'request_context' | 'add_review_agent' | 'request_approval' | 'stop';
    };
  };
  agentProfile?: {
    activeTeamId: string;
    activeProjectId: string;
    assignedWorkAreaIds: string[];
    overrideCount: number;
    authenticatedModelCount: number;
  };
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

// ── 로컬 세션 저장소 (node:sqlite, 추가 영속 계층) ─────────────────────────────
// in-memory Map(hot cache) 위에 얹는 append-only 영속 계층이다. workspaceRoot가 없으면
// persistence가 undefined가 되어 기존 동작이 그대로 유지된다.
// DB는 워크스페이스별: <workspaceRoot>/.collab.artifact/session/session.db
// 설계: resources/plan/context-engineering-session-store.md
type SessionPersistence = {
  store: SessionRecallPort;
  sessionId: string;
  teamId?: string;
  projectId?: string;
  workspacePath?: string;
};

const sessionStoresByRoot = new Map<string, SessionRecallPort>();
// runId → persistence. 동시 소켓 환경에서 trace/manifest가 어느 store/session에 속하는지 추적한다.
const runPersistence = new Map<string, SessionPersistence>();

function getSessionStore(workspaceRoot: string): SessionRecallPort {
  let store = sessionStoresByRoot.get(workspaceRoot);
  if (!store) {
    store = createSqliteSessionStore({
      dbPath: resolve(workspaceRoot, '.collab.artifact', 'session', 'session.db'),
    });
    sessionStoresByRoot.set(workspaceRoot, store);
  }
  return store;
}

// workspacePath 파생 sessionId. 워크스페이스당 1세션(상의 확정).
function sessionPersistenceFor(input: {
  workspacePath: string | undefined;
  teamId?: string;
  projectId?: string;
}): SessionPersistence | undefined {
  if (!input.workspacePath?.trim()) return undefined;
  const root = resolve(input.workspacePath);
  return {
    store: getSessionStore(root),
    sessionId: `ws:${createHash('sha1').update(root).digest('hex')}`,
    teamId: input.teamId,
    projectId: input.projectId,
    workspacePath: root,
  };
}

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
  // 고빈도 reasoning_delta는 FTS 오염/쓰기 폭증을 피하기 위해 영속화에서 제외한다.
  const persist = runPersistence.get(trace.runId);
  if (persist && trace.type !== 'reasoning_delta') {
    void persist.store.appendTrace({
      sessionId: persist.sessionId,
      traceId: trace.id,
      runId: trace.runId,
      type: trace.type,
      status: trace.status,
      summary: trace.summary,
      detail: trace.detail,
      createdAt: trace.ts,
    }).catch(() => {});
  }
  return trace;
}

function createOrchestratorRun(
  client: Socket,
  input: {
    requestRef: { id: string; label: string; excerpt: string };
    content: string;
    contextRefs?: readonly ChatContextRefDto[];
  },
  persist?: SessionPersistence,
): OrchestratorRunDto {
  const run: OrchestratorRunDto = {
    id: runId('orch'),
    requestRefId: input.requestRef.id,
    userInstruction: input.content,
    status: 'running',
    contextRefs: input.contextRefs ? [...input.contextRefs] : [],
    subAgentRunIds: [],
    createdAt: Date.now(),
    startedAt: Date.now(),
  };
  orchestratorRuns.set(run.id, run);
  // 내부 emitRunTrace가 영속화되도록 persistence를 먼저 등록한다.
  if (persist) {
    runPersistence.set(run.id, persist);
    void persist.store.ensureSession({
      sessionId: persist.sessionId,
      teamId: persist.teamId,
      projectId: persist.projectId,
      workspacePath: persist.workspacePath,
      createdAt: run.createdAt,
    }).catch(() => {});
    void persist.store.appendRun({
      sessionId: persist.sessionId,
      runId: run.id,
      requestRefId: run.requestRefId,
      kind: 'orchestrator',
      status: run.status,
      createdAt: run.createdAt,
    }).catch(() => {});
    void persist.store.appendMessage({
      sessionId: persist.sessionId,
      messageId: `${run.requestRefId}:user`,
      requestRefId: run.requestRefId,
      role: 'user',
      content: input.content,
      createdAt: run.createdAt,
    }).catch(() => {});
  }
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

// ── 협업 흐름(Harness Flow) 선택 ──────────────────────────────────────────────
// 1차 claim planner: 팀 agent scope, 저장소 workflow declaration, 개인 담당 범주를
// 기준으로 동적 sub-agent가 어떤 역할을 가져갈지 결정한다. LLM 판단이 아니라
// 구조화된 설정 기반 분류라서 실패해도 fallback이 예측 가능하다.
const DYNAMIC_FLOW_ID = 'orchestrator-dynamic';

type RuntimeAgentClaim = {
  agent?: CollabAgentEntryDto;
  workAreaIds: string[];
  flowIds: string[];
  primaryFlowId: string;
  reason: string;
};

function inferRequestedWorkAreas(route: DryRunRoute, content: string): string[] {
  const text = content.toLowerCase();
  const areas: string[] = [];
  if (/문서|prd|스펙|spec|요구사항|계획|기획|설명|docs?|readme/.test(text)) areas.push('plan', 'doc');
  if (/디자인|ui|ux|화면|스타일|css|레이아웃|시안/.test(text)) areas.push('design', 'front');
  if (/frontend|프론트|react|tsx|component|컴포넌트|브라우저/.test(text)) areas.push('front');
  if (/backend|백엔드|api|nestjs|service|controller|database|db|schema/.test(text)) areas.push('back');
  if (/ai|agent|모델|추론|데이터|분석|embedding|vector/.test(text)) areas.push('data');
  if (/ci|cd|배포|docker|infra|devops|pipeline|빌드|캐시/.test(text)) areas.push('devops');
  if (/리뷰|검토|review|테스트|test|검증|품질/.test(text)) areas.push('review');
  if (route === 'workspace_edit_plan') areas.push('front', 'back');
  if (route === 'status_query') areas.push('plan');
  return [...new Set(areas)];
}

function agentMatchesWorkArea(entry: CollabAgentEntryDto, workAreaIds: readonly string[]): boolean {
  if (workAreaIds.length === 0) return true;
  return entry.agent.scope.some(scope => workAreaIds.includes(scope));
}

function selectClaimedAgent(
  entries: readonly CollabAgentEntryDto[],
  workAreaIds: readonly string[],
  profile: AgentRuntimeUserProfile | undefined,
): CollabAgentEntryDto | undefined {
  if (entries.length === 0) return undefined;
  const assigned = new Set(profile?.assignedWorkAreaIds ?? []);
  const candidates = entries.filter(entry => agentMatchesWorkArea(entry, workAreaIds));
  return candidates.find(entry => entry.agent.scope.some(scope => assigned.has(scope)))
    ?? candidates[0]
    ?? entries[0];
}

function selectDeclarationFlows(
  declarations: readonly LocalWorkflowDeclarationDto[],
  claimedAgentId: string | undefined,
  content: string,
): string[] {
  const enabled = declarations.filter(declaration => declaration.spec?.autoRoute !== false);
  const claimed = claimedAgentId
    ? enabled.filter(declaration => (
      declaration.fromAgentId === claimedAgentId || declaration.toAgentId === claimedAgentId
    ))
    : [];
  const review = /리뷰|review|검토|테스트|test|검증|품질/.test(content)
    ? enabled.filter(declaration => /review|검토|리뷰/i.test(`${declaration.id} ${declaration.toAgentId} ${declaration.spec?.trigger ?? ''}`))
    : [];
  return [...new Set([...claimed, ...review].map(declaration => declaration.id))];
}

function selectRuntimeAgentClaim(
  route: DryRunRoute,
  content: string,
  settings: Pick<TeamModelSettings, 'entries' | 'declarations'>,
  profile: AgentRuntimeUserProfile | undefined,
): RuntimeAgentClaim {
  const requested = inferRequestedWorkAreas(route, content);
  const assigned = profile?.assignedWorkAreaIds ?? [];
  const workAreaIds = assigned.length > 0
    ? requested.filter(area => assigned.includes(area))
    : requested;
  const effectiveAreas = workAreaIds.length > 0 ? workAreaIds : requested;
  const agent = selectClaimedAgent(settings.entries, effectiveAreas, profile);
  const declarationFlows = selectDeclarationFlows(settings.declarations, agent?.agent.id, content);
  const flowIds = [...new Set([DYNAMIC_FLOW_ID, ...declarationFlows])];
  const primaryFlowId = declarationFlows[0] ?? DYNAMIC_FLOW_ID;
  const reason = agent
    ? `${agent.agent.name ?? agent.agent.id}가 ${effectiveAreas.length ? effectiveAreas.join(', ') : '일반'} 범주를 담당합니다.`
    : '설정된 팀 agent가 없어 Dynamic Agent로 처리합니다.';
  return { agent, workAreaIds: effectiveAreas, flowIds, primaryFlowId, reason };
}

function appendOrchestratorReasoning(client: Socket, run: OrchestratorRunDto, text: string): OrchestratorRunDto {
  const next = { ...run, reasoningStream: `${run.reasoningStream ?? ''}${text}` };
  orchestratorRuns.set(next.id, next);
  emitOrchestratorRun(client, next);
  return next;
}

function appendSubAgentReasoning(client: Socket, run: SubAgentRunDto, text: string): SubAgentRunDto {
  const next = { ...run, reasoningStream: `${run.reasoningStream ?? ''}${text}` };
  subAgentRuns.set(next.id, next);
  emitSubAgentRun(client, next);
  return next;
}

function createSubAgentRun(
  client: Socket,
  orchestratorRun: OrchestratorRunDto,
  input: {
    label: string;
    purpose: string;
    instruction: string;
    contextRefs?: readonly ChatContextRefDto[];
    providerId?: string;
    model?: string;
    flowId?: string;
  },
): SubAgentRunDto {
  const run: SubAgentRunDto = {
    id: runId('sub'),
    orchestratorRunId: orchestratorRun.id,
    label: input.label,
    purpose: input.purpose,
    instruction: input.instruction,
    status: 'running',
    contextRefs: input.contextRefs ? [...input.contextRefs] : [],
    providerId: input.providerId,
    model: input.model,
    flowId: input.flowId,
    createdAt: Date.now(),
    startedAt: Date.now(),
  };
  subAgentRuns.set(run.id, run);
  orchestratorRun.subAgentRunIds = [...orchestratorRun.subAgentRunIds, run.id];
  orchestratorRuns.set(orchestratorRun.id, orchestratorRun);
  // 부모 orchestrator run의 persistence를 상속한다. 내부 emitRunTrace보다 먼저 등록.
  const persist = runPersistence.get(orchestratorRun.id);
  if (persist) {
    runPersistence.set(run.id, persist);
    void persist.store.appendRun({
      sessionId: persist.sessionId,
      runId: run.id,
      kind: 'sub_agent',
      status: run.status,
      agentLabel: run.label,
      instruction: run.instruction,
      createdAt: run.createdAt,
    }).catch(() => {});
  }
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
  const persist = runPersistence.get(next.id);
  if (persist) {
    if (patch.status) void persist.store.updateRunStatus(next.id, patch.status).catch(() => {});
    if (patch.output) {
      void persist.store.appendRunOutput({
        sessionId: persist.sessionId,
        runId: next.id,
        source: next.label,
        summary: patch.output.summary,
        content: patch.output.content,
        createdAt: Date.now(),
      }).catch(() => {});
    }
  }
  if (patch.status && ['completed', 'failed', 'cancelled', 'waiting_approval'].includes(patch.status)) {
    recordQualityObservationForSubAgent(next, patch.status);
  }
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
  const persist = runPersistence.get(next.id);
  if (persist) {
    if (patch.status) void persist.store.updateRunStatus(next.id, patch.status).catch(() => {});
    if (patch.finalAnswer) {
      void persist.store.appendMessage({
        sessionId: persist.sessionId,
        messageId: `${next.requestRefId}:assistant`,
        requestRefId: next.requestRefId,
        role: 'assistant',
        content: patch.finalAnswer,
        createdAt: Date.now(),
      }).catch(() => {});
    }
  }
  if (patch.status && ['completed', 'failed', 'cancelled', 'waiting_approval'].includes(patch.status)) {
    recordQualityObservationForOrchestrator(next, patch.status);
  }
  emitOrchestratorRun(client, next);
  return next;
}

async function readAgentRuntimeProfile(userId: string): Promise<AgentRuntimeUserProfile | undefined> {
  const paths = [
    resolve(COLLAB_ROOT, '.collab.artifact', 'agents', 'personal', 'active-profile.json'),
    resolve(COLLAB_ROOT, '.collab.artifact', 'agents', 'users', userId, 'profile.json'),
  ];
  for (const path of paths) {
    try {
      const raw = await readFile(path, 'utf-8');
      const parsed = JSON.parse(raw) as AgentRuntimeUserProfile;
      if (parsed?.kind === 'collab-agent-runtime-profile') return parsed;
    } catch {
      // Try the next runtime profile location.
    }
  }
  return undefined;
}

function agentRuntimeProfileSummary(profile: AgentRuntimeUserProfile | undefined): string {
  if (!profile) return '개인 에이전트 런타임 프로필을 찾지 못해 Team/Preset API 설정만 기준으로 실행합니다.';
  const authenticated = profile.modelConnections.filter(entry => entry.authenticated).length;
  const workAreas = profile.assignedWorkAreaIds.length > 0
    ? profile.assignedWorkAreaIds.join(', ')
    : '없음';
  return [
    `개인 에이전트 런타임 프로필을 로드했습니다.`,
    `활성 팀/프로젝트: ${profile.activeTeamId || '미지정'} / ${profile.activeProjectId || '미지정'}.`,
    `담당 범주: ${workAreas}.`,
    `개인 override ${profile.overrides.length}개, 인증 모델 ${authenticated}개를 참고합니다.`,
  ].join(' ');
}

// Context Inspection은 features/agent의 use-case가 수행한다(상위 문서 §8). gateway는 호출만 한다.
const inspectContextUseCase = createInspectContextUseCase();
const evaluateExecutionConfidenceUseCase = createEvaluateExecutionConfidenceUseCase();
const validateAgentConsensusUseCase = createValidateAgentConsensusUseCase();
const workflowQualityRepo = new InMemoryWorkflowQualityProfileRepository();
const workflowMetricRepo = new InMemoryHarnessMetricConfigRepository();
const recordWorkflowObservationUseCase = createRecordWorkflowObservationUseCase(
  workflowQualityRepo,
  workflowMetricRepo,
);

type ConfidenceLowActionDto = NonNullable<LocalWorkflowDeclarationDto['confidencePolicy']>['lowConfidenceAction'];

function intentForRoute(route: DryRunRoute): ContextRequestIntent {
  return route === 'workspace_edit_plan' ? 'workspace_edit' : route;
}

function confidenceTaskClass(input: {
  intent?: ContextRequestIntent;
  agent?: CollabAgentEntryDto['agent'];
  contextRefs?: readonly ChatContextRefDto[];
}): ExecutionTaskClass {
  if (input.intent === 'workspace_edit') return 'code_change';
  const scope = new Set(input.agent?.scope ?? []);
  if (scope.has('design')) return 'ui_design';
  if (scope.has('doc')) return 'document_draft';
  if (scope.has('data') || scope.has('devops')) return 'storage_schema';
  const text = (input.contextRefs ?? [])
    .map(ref => ref.kind === 'mission_doc' ? `${ref.label} ${ref.excerpt ?? ''}` : ref.kind)
    .join(' ');
  if (/인증|권한|보안|토큰|삭제|배포/.test(text)) return 'security_sensitive';
  return input.intent === 'status_query' ? 'simple_answer' : 'code_change';
}

function traceStatusForConfidenceDecision(
  decision: string,
): 'running' | 'success' | 'failed' {
  if (decision === 'single_agent') return 'success';
  if (decision === 'stop' || decision === 'request_context') return 'failed';
  return 'running';
}

function confidenceLowActionLabel(action: ConfidenceLowActionDto | undefined): string {
  if (action === 'request_context') return '추가 컨텍스트 요청';
  if (action === 'add_review_agent') return 'Review Agent 추가';
  if (action === 'request_approval') return '사용자 승인 요청';
  if (action === 'stop') return '실행 중단 권고';
  return '정책 미지정';
}

function confidenceTransitionSummary(input: {
  score: number;
  threshold: number;
  decision: string;
  action?: ConfidenceLowActionDto;
  recommendedAgents?: readonly string[];
}): string {
  const score = Math.round(input.score * 100);
  const threshold = Math.round(input.threshold * 100);
  const action = confidenceLowActionLabel(input.action);
  const agents = input.recommendedAgents?.length
    ? ` · 후보 ${input.recommendedAgents.join(', ')}`
    : '';
  return `신뢰도 ${score}%가 기준 ${threshold}%보다 낮아 ${action}로 전환합니다.${agents}`;
}

function confidenceAgentCandidates(entries: readonly CollabAgentEntryDto[]): {
  id: string;
  role?: string;
  scope?: readonly string[];
}[] {
  return entries
    .filter(entry => entry.agent.id)
    .map(entry => ({
      id: entry.agent.id,
      role: entry.agent.scope?.[0],
      scope: entry.agent.scope,
    }));
}

function consensusOutputsFor(orchestratorRun: OrchestratorRunDto): ConsensusAgentOutput[] {
  return orchestratorRun.subAgentRunIds
    .map(id => subAgentRuns.get(id))
    .filter((run): run is SubAgentRunDto => Boolean(run?.output?.content))
    .map(run => ({
      agentId: run.id,
      label: run.label,
      content: run.output?.content ?? run.output?.summary ?? '',
      risks: run.output?.kind === 'error' ? [run.output.summary] : undefined,
      requiresApproval: run.output?.kind === 'workspace_edit',
    }));
}

function maybeEmitConsensusTrace(
  client: Socket,
  orchestratorRun: OrchestratorRunDto,
): void {
  const outputs = consensusOutputsFor(orchestratorRun);
  if (outputs.length < 2) return;
  const report = validateAgentConsensusUseCase.conduct({
    requestRef: orchestratorRun.requestRefId,
    outputs,
    quorumSize: 2,
    minAgreementScore: 0.55,
    riskyAction: outputs.some(output => output.requiresApproval),
  });
  emitRunTrace(client, {
    runId: orchestratorRun.id,
    runKind: 'orchestrator',
    type: 'consensus',
    status: report.decision === 'proceed' ? 'success' : report.decision === 'stop' ? 'failed' : 'running',
    summary: `합의 ${Math.round(report.agreementScore * 100)}% · ${report.decision}`,
    detail: report,
  });
}

function latestTrace(runId: string, type: RunTraceEventDto['type']): RunTraceEventDto | undefined {
  return [...(runTraceEvents.get(runId) ?? [])].reverse().find(trace => trace.type === type);
}

function confidenceObservation(
  runId: string,
  outcome: WorkflowObservation['outcome'],
): WorkflowObservation['confidence'] {
  const trace = latestTrace(runId, 'confidence');
  if (!trace || !trace.detail || typeof trace.detail !== 'object') return undefined;
  const detail = trace.detail as {
    score?: unknown;
    threshold?: unknown;
    decision?: unknown;
    lowConfidenceAction?: unknown;
  };
  if (typeof detail.score !== 'number' || typeof detail.threshold !== 'number') return undefined;
  const wasLow = detail.score < detail.threshold;
  return {
    score: detail.score,
    threshold: detail.threshold,
    decision: typeof detail.decision === 'string' ? detail.decision : 'unknown',
    lowConfidenceAction: typeof detail.lowConfidenceAction === 'string'
      ? detail.lowConfidenceAction
      : undefined,
    recovered: wasLow ? outcome === 'completed' : undefined,
  };
}

function consensusObservation(runId: string): WorkflowObservation['consensus'] {
  const trace = latestTrace(runId, 'consensus');
  if (!trace || !trace.detail || typeof trace.detail !== 'object') return undefined;
  const detail = trace.detail as {
    agreementScore?: unknown;
    quorumStatus?: unknown;
    dissentCount?: unknown;
    decision?: unknown;
  };
  if (typeof detail.agreementScore !== 'number') return undefined;
  return {
    agreementScore: detail.agreementScore,
    quorumStatus: typeof detail.quorumStatus === 'string' ? detail.quorumStatus : 'unknown',
    dissentCount: typeof detail.dissentCount === 'number' ? detail.dissentCount : 0,
    decision: typeof detail.decision === 'string' ? detail.decision : 'unknown',
  };
}

function outcomeForRunStatus(status: RunStatus): WorkflowObservation['outcome'] {
  if (status === 'completed') return 'completed';
  if (status === 'waiting_approval') return 'approval_required';
  if (status === 'failed' || status === 'cancelled') return 'error';
  return 'policy_exceeded';
}

function recordQualityObservationForSubAgent(run: SubAgentRunDto, status: RunStatus): void {
  const traces = runTraceEvents.get(run.id) ?? [];
  const outcome = outcomeForRunStatus(status);
  const startedAt = run.startedAt ?? run.createdAt;
  const completedAt = run.completedAt ?? Date.now();
  const observation: WorkflowObservation = {
    runId: run.id,
    declarationId: run.flowId ?? DYNAMIC_FLOW_ID,
    capturedAt: new Date(),
    confidence: confidenceObservation(run.id, outcome),
    spans: {
      agentTurns: 1,
      toolCalls: traces.filter(trace => trace.type === 'tool_call' || trace.type === 'web_fetch').length,
      failedToolCalls: traces.filter(trace => (
        (trace.type === 'tool_call' || trace.type === 'web_fetch') && trace.status === 'failed'
      )).length,
      handoffs: traces.filter(trace => trace.type === 'handoff').length,
      guardrailRejections: traces.filter(trace => (
        trace.type === 'confidence' && trace.status === 'failed'
      )).length,
      totalTokens: 0,
      durationMs: Math.max(0, completedAt - startedAt),
      reasoningSteps: traces.filter(trace => trace.type === 'reasoning_delta').length,
    },
    outcome,
  };
  recordWorkflowObservationUseCase.conduct({
    declarationId: observation.declarationId,
    observation,
  });
}

function recordQualityObservationForOrchestrator(run: OrchestratorRunDto, status: RunStatus): void {
  const traces = runTraceEvents.get(run.id) ?? [];
  const consensus = consensusObservation(run.id);
  if (!consensus) return;
  const outcome = outcomeForRunStatus(status);
  const startedAt = run.startedAt ?? run.createdAt;
  const completedAt = run.completedAt ?? Date.now();
  const observation: WorkflowObservation = {
    runId: run.id,
    declarationId: run.boundFlowIds?.[0] ?? DYNAMIC_FLOW_ID,
    capturedAt: new Date(),
    consensus,
    spans: {
      agentTurns: run.subAgentRunIds.length,
      toolCalls: traces.filter(trace => trace.type === 'tool_call' || trace.type === 'web_fetch').length,
      failedToolCalls: traces.filter(trace => (
        (trace.type === 'tool_call' || trace.type === 'web_fetch') && trace.status === 'failed'
      )).length,
      handoffs: traces.filter(trace => trace.type === 'handoff').length,
      guardrailRejections: consensus.decision === 'stop' || consensus.decision === 'request_context' ? 1 : 0,
      totalTokens: 0,
      durationMs: Math.max(0, completedAt - startedAt),
      reasoningSteps: traces.filter(trace => trace.type === 'reasoning_delta').length,
    },
    outcome,
  };
  recordWorkflowObservationUseCase.conduct({
    declarationId: observation.declarationId,
    observation,
  });
}

// 각 ref의 예산 측정 대상이 되는 1차 content 길이.
function refPrimaryContentLength(ref: ChatContextRefDto): number {
  switch (ref.kind) {
    case 'workspace_file': return ref.content?.length ?? 0;
    case 'workspace_directory': return ref.tree?.length ?? 0;
    case 'chat_message': return ref.content?.length ?? 0;
    case 'git_diff': return [
      ref.summary ?? '',
      ...(ref.files ?? []).map(file => file.patch ?? `${file.path} +${file.additions ?? 0} -${file.deletions ?? 0}`),
    ].join('\n').length;
    case 'orchestrator_run': return (ref.finalAnswer ?? ref.userInstruction ?? ref.excerpt)?.length ?? 0;
    case 'sub_agent_run': return (ref.outputContent ?? ref.instruction ?? ref.excerpt)?.length ?? 0;
    case 'mission_doc': return (ref.body ?? ref.excerpt)?.length ?? 0;
  }
}

// hydrated full content 크기로 budget 사용량 항목을 만든다(manifest excerpt보다 정확).
function budgetItemsFromContext(
  contextRefs: readonly ChatContextRefDto[] | undefined,
  agentInstructions: string | undefined,
): BudgetUsageItem[] {
  const items: BudgetUsageItem[] = [];
  if (agentInstructions) {
    items.push({ kind: 'agentInstructions', chars: agentInstructions.length });
  }
  for (const ref of contextRefs ?? []) {
    const kind = budgetKindForContextKind(ref.kind);
    if (!kind) continue;
    items.push({ kind, chars: refPrimaryContentLength(ref) });
  }
  return items;
}

const COMPACTION_MARKER = '\n…(컨텍스트 예산 초과로 일부만 포함됨)';

function truncateWithMarker(text: string, keep: number): string {
  return text.length > keep ? `${text.slice(0, Math.max(0, keep))}${COMPACTION_MARKER}` : text;
}

// keep char 한도에 맞춰 ref의 1차 content 필드를 축약한다(필드별로 동일 1차 필드만 자른다).
function applyCompaction(ref: ChatContextRefDto, keep: number): ChatContextRefDto {
  switch (ref.kind) {
    case 'workspace_file':
      return ref.content && ref.content.length > keep
        ? { ...ref, content: truncateWithMarker(ref.content, keep), truncated: true } : ref;
    case 'workspace_directory':
      return ref.tree && ref.tree.length > keep ? { ...ref, tree: truncateWithMarker(ref.tree, keep) } : ref;
    case 'chat_message':
      return ref.content.length > keep ? { ...ref, content: truncateWithMarker(ref.content, keep) } : ref;
    case 'orchestrator_run':
      if (ref.finalAnswer && ref.finalAnswer.length > keep) return { ...ref, finalAnswer: truncateWithMarker(ref.finalAnswer, keep) };
      if (!ref.finalAnswer && ref.userInstruction && ref.userInstruction.length > keep) return { ...ref, userInstruction: truncateWithMarker(ref.userInstruction, keep) };
      return ref;
    case 'sub_agent_run':
      if (ref.outputContent && ref.outputContent.length > keep) return { ...ref, outputContent: truncateWithMarker(ref.outputContent, keep) };
      if (!ref.outputContent && ref.instruction && ref.instruction.length > keep) return { ...ref, instruction: truncateWithMarker(ref.instruction, keep) };
      return ref;
    case 'mission_doc':
      if (ref.body && ref.body.length > keep) return { ...ref, body: truncateWithMarker(ref.body, keep) };
      if (!ref.body && ref.excerpt && ref.excerpt.length > keep) return { ...ref, excerpt: truncateWithMarker(ref.excerpt, keep) };
      return ref;
    case 'git_diff': {
      const files = ref.files ?? [];
      let remaining = keep - (ref.summary?.length ?? 0);
      if (remaining <= 0) return { ...ref, summary: truncateWithMarker(ref.summary ?? '', keep), files: [] };
      return {
        ...ref,
        files: files.map(file => {
          if (!file.patch || remaining <= 0) return { ...file, patch: undefined };
          const nextPatch = file.patch.length > remaining
            ? truncateWithMarker(file.patch, remaining)
            : file.patch;
          remaining -= nextPatch.length;
          return { ...file, patch: nextPatch };
        }),
      };
    }
  }
}

// 종류별 예산을 초과하는 컨텍스트를 비례 축약한다(결정론적). features/agent가 예산 수학을 담당.
function compactContextRefs(
  contextRefs: readonly ChatContextRefDto[],
): { refs: ChatContextRefDto[]; compactedKinds: string[] } {
  const items: CompactionItem[] = [];
  contextRefs.forEach((ref, index) => {
    const kind = budgetKindForContextKind(ref.kind);
    if (kind) items.push({ id: String(index), kind, chars: refPrimaryContentLength(ref) });
  });
  const plan = planBudgetCompaction(items);
  if (plan.compactedKinds.length === 0) return { refs: [...contextRefs], compactedKinds: [] };
  const refs = contextRefs.map((ref, index) => {
    const keep = plan.keepCharsById[String(index)];
    return keep === undefined ? ref : applyCompaction(ref, keep);
  });
  return { refs, compactedKinds: [...plan.compactedKinds] };
}

function createManifestSnapshot(
  client: Socket,
  subAgentRun: SubAgentRunDto,
  input: {
    providerId?: string;
    model?: string;
    workspacePath?: string;
    toolPolicy: WorkflowAIToolPolicy;
    agentRuntimeProfile?: AgentRuntimeUserProfile;
    claimedAgent?: CollabAgentEntryDto;
    agentCandidates?: readonly CollabAgentEntryDto[];
    contextRefs?: readonly ChatContextRefDto[];
    handoffFlow?: LocalWorkflowDeclarationDto;
    intent?: ContextRequestIntent;
    evaluateSufficiency?: EvaluateContextSufficiency;
    userRequest?: string;
  },
): RuntimeManifestSnapshotDto {
  const profile = input.agentRuntimeProfile;
  const agent = input.claimedAgent?.agent;
  const loadedContext = [
    ...(input.workspacePath ? [{
      kind: 'workspace_root' as const,
      label: '연결된 워크스페이스 루트',
      path: input.workspacePath,
    }] : []),
    ...(agent?.instructions ? [{
      kind: 'agent_instruction' as const,
      label: `${agent.name ?? agent.id} 지침`,
      excerpt: agent.instructions.replace(/\s+/g, ' ').trim().slice(0, 160),
    }] : []),
    ...((input.contextRefs ?? []).map(ref => {
      if (ref.kind === 'workspace_file') {
        return { kind: ref.kind, label: ref.name, path: ref.path, excerpt: ref.content?.slice(0, 160) };
      }
      if (ref.kind === 'workspace_directory') {
        return { kind: ref.kind, label: ref.name, path: ref.path, excerpt: ref.tree?.slice(0, 160) };
      }
      if (ref.kind === 'chat_message') {
        return { kind: ref.kind, label: ref.label, excerpt: ref.excerpt };
      }
      if (ref.kind === 'mission_doc') {
        return { kind: ref.kind, label: ref.label, excerpt: ref.excerpt };
      }
      if (ref.kind === 'git_diff') {
        return { kind: ref.kind, label: ref.label, excerpt: (ref.summary ?? ref.excerpt)?.slice(0, 160) };
      }
      // orchestrator_run / sub_agent_run: durable storage에서 recall된 경우 출처를 session_recall로 표기.
      if (ref.recalled) {
        const recalledExcerpt = ref.kind === 'orchestrator_run'
          ? (ref.finalAnswer ?? ref.userInstruction)
          : (ref.outputContent ?? ref.instruction);
        return {
          kind: 'session_recall' as const,
          label: ref.label,
          excerpt: (recalledExcerpt ?? ref.excerpt)?.slice(0, 160),
        };
      }
      return { kind: ref.kind, label: ref.label, excerpt: ref.excerpt };
    })),
  ];
  const manifest: RuntimeManifestSnapshotDto = {
    id: runId('manifest'),
    runId: subAgentRun.id,
    providerId: input.providerId,
    model: input.model,
    workspacePath: input.workspacePath,
    instructions: chatSystemPrompt(input.workspacePath),
    toolPolicy: JSON.stringify(input.toolPolicy),
    skills: (agent?.skills ?? []).map(name => ({ name, source: 'team-settings' })),
    mcps: (agent?.mcps ?? []).map(name => ({ name, transport: 'stdio' })),
    initScripts: agent?.initScript ? ['team-settings:initScript'] : [],
    loadedContext,
    handoff: input.handoffFlow ? {
      flowId: input.handoffFlow.id,
      fromAgentId: input.handoffFlow.fromAgentId,
      toAgentId: input.handoffFlow.toAgentId,
      trigger: input.handoffFlow.spec?.trigger,
      context: input.handoffFlow.spec?.context,
      policy: {
        maxSessionWait: input.handoffFlow.policy?.maxSessionWait,
        maxCoordination: input.handoffFlow.policy?.maxCoordination,
      },
      confidencePolicy: input.handoffFlow.confidencePolicy,
    } : undefined,
    agentProfile: profile ? {
      activeTeamId: profile.activeTeamId,
      activeProjectId: profile.activeProjectId,
      assignedWorkAreaIds: profile.assignedWorkAreaIds,
      overrideCount: profile.overrides.length,
      authenticatedModelCount: profile.modelConnections.filter(entry => entry.authenticated).length,
    } : undefined,
  };
  manifestSnapshots.set(manifest.id, manifest);
  client.emit('runtime_manifest_snapshot', { manifest });
  const persist = runPersistence.get(subAgentRun.id);
  if (persist) {
    void persist.store.appendManifest({
      sessionId: persist.sessionId,
      manifestSnapshotId: manifest.id,
      runId: subAgentRun.id,
      provider: manifest.providerId,
      model: manifest.model,
      loadedContext: manifest.loadedContext,
      handoff: manifest.handoff,
      createdAt: Date.now(),
    }).catch(() => {});
  }
  // Context Inspection — manifest를 features/agent use-case로 검사하고 trace로 남긴다.
  const budgetReport = computeBudgetReport(
    budgetItemsFromContext(input.contextRefs, agent?.instructions),
  );
  const inspection = inspectContextUseCase.conduct({
    requestRefId: subAgentRun.orchestratorRunId,
    runId: subAgentRun.id,
    agentRole: 'sub_agent',
    model: input.model,
    toolPolicy: input.toolPolicy,
    loadedContext: manifest.loadedContext ?? [],
    handoff: manifest.handoff,
    budgetReport,
    intent: input.intent,
  });
  emitRunTrace(client, {
    runId: subAgentRun.id,
    runKind: 'sub_agent',
    type: 'context_inspection',
    status: inspection.status === 'insufficient'
      ? 'failed'
      : inspection.status === 'warning' ? 'running' : 'success',
    summary: inspection.traceSummary,
    detail: inspection,
  });

  const lowConfidenceAction = input.handoffFlow?.confidencePolicy?.lowConfidenceAction;
  const confidence = evaluateExecutionConfidenceUseCase.conduct({
    requestRef: subAgentRun.orchestratorRunId,
    userInstruction: input.userRequest ?? subAgentRun.instruction,
    task: {
      taskClass: confidenceTaskClass({
        intent: input.intent,
        agent,
        contextRefs: input.contextRefs,
      }),
      threshold: input.handoffFlow?.confidencePolicy?.threshold,
      spawnBudgetHint: input.handoffFlow?.confidencePolicy?.spawnBudgetHint,
    },
    workAreaIds: agent?.scope,
    agentCandidates: input.agentCandidates?.length
      ? confidenceAgentCandidates(input.agentCandidates)
      : agent ? [{
        id: agent.id,
        role: agent.scope?.[0],
        scope: agent.scope,
      }] : undefined,
    runtimeManifest: {
      provider: input.providerId,
      model: input.model,
      workspacePath: input.workspacePath,
      loadedContextCount: manifest.loadedContext?.length ?? 0,
    },
    contextInspectionReport: inspection,
    toolPolicy: input.toolPolicy,
    verificationSignals: input.intent === 'workspace_edit'
      ? { hasDiff: true, hasReviewCriteria: true }
      : undefined,
  });
  emitRunTrace(client, {
    runId: subAgentRun.id,
    runKind: 'sub_agent',
    type: 'confidence',
    status: traceStatusForConfidenceDecision(confidence.decision),
    summary: confidence.traceSummary,
    detail: {
      ...confidence,
      lowConfidenceAction,
    },
  });

  if (confidence.score < confidence.threshold) {
    emitRunTrace(client, {
      runId: subAgentRun.id,
      runKind: 'sub_agent',
      type: 'handoff',
      status: lowConfidenceAction === 'stop' ? 'failed' : 'running',
      summary: confidenceTransitionSummary({
        score: confidence.score,
        threshold: confidence.threshold,
        decision: confidence.decision,
        action: lowConfidenceAction,
        recommendedAgents: confidence.recommendedAgents,
      }),
      detail: {
        confidenceDecision: confidence.decision,
        lowConfidenceAction,
        recommendedAgents: confidence.recommendedAgents,
        missingContext: confidence.missingContext,
        risks: confidence.risks,
        spawnBudget: confidence.spawnBudget,
      },
    });
  }

  // Context Sufficiency (LLM reviewer) — 결정론적 점검이 sufficient가 아닐 때만,
  // 메인 응답을 막지 않도록 백그라운드로 평가하고 완료 시 trace를 남긴다.
  if (input.evaluateSufficiency && inspection.status !== 'sufficient') {
    void input.evaluateSufficiency
      .conduct({
        userRequest: input.userRequest ?? subAgentRun.instruction,
        agentRole: 'sub_agent',
        intent: input.intent,
        loadedContext: manifest.loadedContext ?? [],
        inspection,
      })
      .then(verdict => {
        if (!verdict.reviewed) return;
        emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'context_sufficiency',
          status: verdict.status === 'insufficient' ? 'failed' : 'success',
          summary: verdict.status === 'insufficient'
            ? `컨텍스트 부족 후보 ${verdict.missingContextCandidates.length}개: ${verdict.rationale}`.slice(0, 200)
            : `컨텍스트 충분(LLM 확인): ${verdict.rationale}`.slice(0, 200),
          detail: verdict,
        });
      })
      .catch(() => {});
  }

  updateSubAgentRun(client, subAgentRun, { manifestSnapshotId: manifest.id });
  return manifest;
}

function isCancelled(...runs: Array<OrchestratorRunDto | SubAgentRunDto | undefined>): boolean {
  return runs.some(run => run && (run.status === 'cancelled' || cancelledRunIds.has(run.id)));
}

function isActiveRunStatus(status: RunStatus): boolean {
  return status === 'queued' || status === 'running' || status === 'waiting_approval';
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
  const activeOrchestratorRuns = orchestrators.filter(run => isActiveRunStatus(run.status));
  const activeSubAgentRuns = subs.filter(run => isActiveRunStatus(run.status));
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

function dryRunRouteFor(dto: Pick<ChatPromptDryRunDto, 'content' | 'workspacePath'>): DryRunRoute {
  if (isStatusQuery(dto.content)) return 'status_query';
  if (dto.workspacePath?.trim() && isWorkspaceEditRequest(dto.content)) return 'workspace_edit_plan';
  return 'model_response';
}

function expectedDryRunEvents(route: DryRunRoute, toolPolicy?: WorkflowAIToolPolicy): string[] {
  const common = [
    'chat_reply_started',
    'orchestrator_run_started',
    'sub_agent_run_started',
    'runtime_manifest_snapshot',
    'run_trace_event:context_inspection',
    'run_trace_event:confidence',
  ];

  if (route === 'status_query') {
    return [
      ...common,
      'run_trace_event:model_started',
      'chat_reply_delta',
      'chat_reply',
    ];
  }

  if (route === 'workspace_edit_plan') {
    if (toolPolicy?.workspaceEdit === 'disabled') {
      return [
        'chat_reply_started',
        'orchestrator_run_started',
        'sub_agent_run_started',
        'chat_reply_delta',
        'chat_reply',
      ];
    }
    return [
      ...common,
      'chat_trace_event:workspace_edit_plan',
      'approval_requested',
      'sub_agent_run_updated:waiting_approval',
    ];
  }

  return [
    ...common,
    'chat_trace_event',
    'chat_reasoning_delta',
    'chat_reply_delta',
    'chat_reply',
  ];
}

async function createChatPromptDryRun(dto: ChatPromptDryRunDto): Promise<ChatPromptDryRunResult> {
  const requestRef = requestRefFor(dto);
  const route = dryRunRouteFor(dto);
  const contextRefCount = dto.contextRefs?.length ?? 0;
  const attachmentCount = dto.attachments?.length ?? 0;

  try {
    const { modelProviders, modelAuth } = await fetchTeamModelSettings(dto.teamId, dto.userId);
    const { client: aiClient, error } = createServerAIClient({
      providers: modelProviders,
      auth: modelAuth,
      preferredProviderId: dto.providerId,
      preferredModel: dto.model,
      preferredReasoningEffort: dto.reasoningEffort,
    });
    const aliases = authAliases(dto.providerId);
    const selectedAuth = modelAuth.find(entry => aliases.includes(entry.providerId))
      ?? modelAuth.find(entry => entry.authenticated);
    const toolPolicy = chatToolPolicy(selectedAuth?.toolPolicy, dto.workspacePath);
    const expectedEvents = expectedDryRunEvents(route, toolPolicy);
    const notes = [
      'dry-run은 실제 AI 모델을 호출하지 않습니다.',
      route === 'workspace_edit_plan'
        ? '워크스페이스 작성 요청으로 분류되었습니다. 실제 실행에서는 파일 계획 생성 후 승인 대기로 전환됩니다.'
        : route === 'status_query'
        ? '상태 조회 요청으로 분류되었습니다. 실제 실행에서는 RunStatusSnapshot 기반 응답을 생성합니다.'
        : '일반 모델 응답 경로로 분류되었습니다.',
      contextRefCount > 0 ? `@ 컨텍스트 ${contextRefCount}개가 포함됩니다.` : '',
      attachmentCount > 0 ? `첨부 ${attachmentCount}개가 포함됩니다.` : '',
      toolPolicy.workspaceEdit === 'disabled'
        ? '현재 권한 정책상 워크스페이스 수정은 비활성화되어 있습니다.'
        : '',
    ].filter(Boolean);

    if (!aiClient) {
      return {
        ok: false,
        mode: 'dry-run',
        route,
        requestRef,
        error: error ?? 'Preset 설정에서 AI 모델을 구성해 주세요.',
        expectedEvents,
        notes,
      };
    }

    return {
      ok: true,
      mode: 'dry-run',
      route,
      requestRef,
      requiresApproval: route === 'workspace_edit_plan' && toolPolicy.workspaceEdit !== 'disabled',
      toolPolicy,
      contextRefCount,
      attachmentCount,
      expectedEvents,
      notes,
    };
  } catch (err) {
    return {
      ok: false,
      mode: 'dry-run',
      route,
      requestRef,
      error: friendlyAIErrorMessage(err),
      expectedEvents: expectedDryRunEvents(route),
      notes: ['dry-run 준비 중 설정 조회에 실패했습니다. 실제 모델 호출은 수행하지 않았습니다.'],
    };
  }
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

  // 재연결/새로고침 시 클라이언트가 현재 run registry를 복원할 수 있도록 스냅샷 제공.
  @SubscribeMessage('request_run_status')
  handleRequestRunStatus(@ConnectedSocket() client: Socket): void {
    client.emit('run_status_snapshot', { snapshot: statusSnapshot() });
  }

  // @session 멘션 검색 — 로컬 세션 저장소(FTS)를 query로 검색해 hit를 돌려준다.
  // FTS는 서버 측 per-workspace SQLite에 있으므로 클라이언트 멘션은 이 라운드트립으로 채운다.
  @SubscribeMessage('search_session')
  async handleSearchSession(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: { queryId: string; query: string; workspacePath?: string },
  ): Promise<void> {
    const query = dto.query?.trim();
    const persist = sessionPersistenceFor({ workspacePath: dto.workspacePath });
    if (!query || !persist) {
      client.emit('session_search_results', { queryId: dto.queryId, hits: [] });
      return;
    }
    const hits = await persist.store
      .search({ sessionId: persist.sessionId, query, kinds: ['message', 'run_output'], limit: 8 })
      .catch(() => []);
    client.emit('session_search_results', { queryId: dto.queryId, hits });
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
    updateSubAgentRun(client, subAgentRun, {
      status: 'running',
      output: {
        kind: 'structured',
        summary: '사용자 승인을 받아 보존된 작업 컨텍스트로 재개합니다.',
        data: pending.plan,
      },
    });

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
      maybeEmitConsensusTrace(client, orchestratorRun);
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

  @SubscribeMessage('dry_run_chat_prompt')
  async handleDryRunChatPrompt(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: ChatPromptDryRunDto,
  ): Promise<ChatPromptDryRunResult> {
    const result = await createChatPromptDryRun(dto);
    client.emit('chat_prompt_dry_run', result);
    return result;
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
    // workspacePath는 반드시 OS 절대 경로여야 한다. 상대 경로면 채팅 서비스
    // 프로세스 cwd 기준으로 resolve돼 엉뚱한 위치에 파일을 쓰므로 무시한다.
    const explicitWorkspacePath = dto.workspacePath?.trim();
    const workspacePath = explicitWorkspacePath && isAbsolute(explicitWorkspacePath)
      ? explicitWorkspacePath
      : inferWorkspacePathFromContextRefs(dto.contextRefs);
    let orchestratorRun: OrchestratorRunDto | undefined;
    let subAgentRun: SubAgentRunDto | undefined;
    try {
      const agentRuntimeProfile = await readAgentRuntimeProfile(dto.userId);
      const teamSettings = await fetchTeamModelSettings(dto.teamId, dto.userId);
      const { modelProviders, modelAuth } = teamSettings;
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
      const persist = sessionPersistenceFor({
        workspacePath,
        teamId: dto.teamId,
      });
      // Context Sufficiency reviewer(LLM) — inspection이 충분치 않을 때만 백그라운드로 평가.
      const evaluateSufficiency = createEvaluateContextSufficiencyUseCase(
        createChatContextReviewer(aiClient, dto.model, dto.providerId),
      );
      const hydratedRefs = await hydrateContextRefs(dto.contextRefs, workspacePath, persist?.store, dto.teamId);
      // 종류별 예산 초과 시 비례 축약(Phase 7). manifest/inspection/prompt가 모두 축약본을 쓴다.
      const { refs: contextRefs, compactedKinds } = compactContextRefs(hydratedRefs);
      orchestratorRun = createOrchestratorRun(client, {
        requestRef,
        content: dto.content,
        contextRefs,
      }, persist);
      if (compactedKinds.length > 0) {
        emitRunTrace(client, {
          runId: orchestratorRun.id,
          runKind: 'orchestrator',
          type: 'context_compaction',
          status: 'success',
          summary: `컨텍스트 예산 초과로 일부만 포함됨: ${compactedKinds.join(', ')}`,
          detail: { compactedKinds },
        });
      }

      // Orchestrator가 요청을 읽고 경로를 분류한 뒤, 어떤 협업 흐름을 묶을지 판단한다.
      const route: DryRunRoute = isStatusQuery(dto.content)
        ? 'status_query'
        : (workspacePath && isWorkspaceEditRequest(dto.content))
        ? 'workspace_edit_plan'
        : 'model_response';
      const runtimeClaim = selectRuntimeAgentClaim(route, dto.content, teamSettings, agentRuntimeProfile);
      const { flowIds: boundFlowIds, primaryFlowId } = runtimeClaim;
      const handoffFlow = teamSettings.declarations.find(declaration => declaration.id === primaryFlowId);
      orchestratorRun = updateOrchestratorRun(client, orchestratorRun, { boundFlowIds });
      const routeLabel = route === 'workspace_edit_plan'
        ? '워크스페이스 파일 작성'
        : route === 'status_query' ? '작업 상태 보고' : '모델 응답 생성';
      appendOrchestratorReasoning(
        client,
        orchestratorRun,
        [
          `요청을 분석했습니다. 처리 경로: ${routeLabel}.`,
          `묶을 협업 흐름: ${boundFlowIds.join(', ')}.`,
          `담당 agent claim: ${runtimeClaim.reason}`,
          agentRuntimeProfileSummary(agentRuntimeProfile),
          '동적 sub-agent에게 작업을 위임합니다.',
        ].join('\n'),
      );
      emitRunTrace(client, {
        runId: orchestratorRun.id,
        runKind: 'orchestrator',
        type: 'reasoning_delta',
        status: 'running',
        summary: `처리 경로 판단: ${routeLabel} · 협업 흐름 ${boundFlowIds.length}개 적용`,
        detail: {
          route,
          boundFlowIds,
          claimedAgentId: runtimeClaim.agent?.agent.id,
          claimedWorkAreaIds: runtimeClaim.workAreaIds,
        },
      });

      const aliases = authAliases(dto.providerId);
      const selectedAuth = modelAuth.find(entry => aliases.includes(entry.providerId))
        ?? modelAuth.find(entry => entry.authenticated);
      const toolPolicy = chatToolPolicy(selectedAuth?.toolPolicy, workspacePath);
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
          contextRefs,
          providerId: dto.providerId,
          model: dto.model,
          flowId: primaryFlowId,
        });
        createManifestSnapshot(client, subAgentRun, {
          providerId: dto.providerId,
          model: dto.model,
          workspacePath,
          toolPolicy,
          agentRuntimeProfile,
          claimedAgent: runtimeClaim.agent,
          agentCandidates: teamSettings.entries,
          contextRefs,
          handoffFlow,
          intent: intentForRoute(route),
          evaluateSufficiency,
          userRequest: dto.content,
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
            chatSystemPrompt(workspacePath),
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
              subAgentRun = appendSubAgentReasoning(client, subAgentRun, event.text);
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
        maybeEmitConsensusTrace(client, orchestratorRun);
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

      if (workspacePath && isWorkspaceEditRequest(dto.content)) {
        if (toolPolicy.workspaceEdit === 'disabled') {
          const reply = [
            '현재 선택한 AI 모델 권한에서 워크스페이스 수정이 비활성화되어 있어 파일을 작성하지 않았습니다.',
            'Preset의 개인 환경 설정에서 워크스페이스 수정을 `제안만` 또는 `허용`으로 바꾸면, 다음 요청부터 파일 작성 계획과 승인 절차를 진행할 수 있습니다.',
          ].join('\n');
          subAgentRun = createSubAgentRun(client, orchestratorRun, {
            label: '워크스페이스 파일 작성 권한 확인',
            purpose: '선택한 모델 권한에 따라 파일 수정 요청을 처리할 수 있는지 확인합니다.',
            instruction: dto.content,
            contextRefs,
            providerId: dto.providerId,
            model: dto.model,
            flowId: primaryFlowId,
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
        subAgentRun = createSubAgentRun(client, orchestratorRun, {
          label: runtimeClaim.agent?.agent.name ?? '워크스페이스 파일 작성',
          purpose: runtimeClaim.agent
            ? `${runtimeClaim.agent.agent.name ?? runtimeClaim.agent.agent.id}가 요청을 파일 생성/수정 계획으로 변환합니다.`
            : '사용자 요청을 파일 생성/수정 계획으로 변환하고 런타임이 적용할 산출물을 준비합니다.',
          instruction: workspaceEditPrompt({
            content: dto.content,
            workspacePath,
            history: dto.history,
            contextRefs,
            attachments: effectiveAttachments,
          }),
          contextRefs,
          providerId: dto.providerId,
          model: dto.model,
          flowId: primaryFlowId,
        });
        createManifestSnapshot(client, subAgentRun, {
          providerId: dto.providerId,
          model: dto.model,
          workspacePath,
          toolPolicy,
          agentRuntimeProfile,
          claimedAgent: runtimeClaim.agent,
          agentCandidates: teamSettings.entries,
          contextRefs,
          handoffFlow,
          intent: intentForRoute(route),
          evaluateSufficiency,
          userRequest: dto.content,
        });
        client.emit('chat_trace_event', {
          event: {
            type: 'step',
            label: '워크스페이스 파일 작성 계획을 생성하는 중',
            content: workspacePath,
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
        client.emit('chat_reasoning_delta', {
          delta: `요청을 분석해 워크스페이스(${workspacePath}) 안에 작성할 파일과 내용을 계획합니다.`,
          requestRef,
          taskRef: dto.taskRef ? { ...dto.taskRef, status: 'running' } : undefined,
        });
        subAgentRun = appendSubAgentReasoning(client, subAgentRun, `요청을 분석해 워크스페이스(${workspacePath}) 안에 작성할 파일과 내용을 계획합니다.`);

        const plan = await aiClient.generateStructured<WorkspaceEditPlan>({
          system: [
            chatSystemPrompt(workspacePath),
            runtimeClaim.agent?.agent.instructions
              ? `[Claimed Agent Instructions]\n${runtimeClaim.agent.agent.instructions}`
              : '',
            'You are a workspace edit planner. Return only JSON matching the schema.',
          ].filter(Boolean).join('\n\n'),
          user: workspaceEditPrompt({
            content: dto.content,
            workspacePath,
            history: dto.history,
            contextRefs,
            attachments: effectiveAttachments,
          }),
          schema: WORKSPACE_EDIT_PLAN_SCHEMA,
          model: dto.model,
          provider: dto.providerId,
        });
        {
          const planReasoning = `\n계획: ${plan.summary}\n대상 파일: ${plan.files.map(f => `${f.action === 'create' ? '신규' : '수정'} ${f.path}`).join(', ')}`;
          client.emit('chat_reasoning_delta', {
            delta: planReasoning,
            requestRef,
            taskRef: dto.taskRef ? { ...dto.taskRef, status: 'running' } : undefined,
          });
          subAgentRun = appendSubAgentReasoning(client, subAgentRun, planReasoning);
        }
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
          files: plan.files.map(file => ({
            path: file.path,
            action: file.action,
            patch: synthesizeApprovalPatch(file.path, file.action, file.content ?? ''),
          })),
        };
        subAgentRun = updateSubAgentRun(client, subAgentRun, {
          status: 'waiting_approval',
          output: {
            kind: 'structured',
            summary: '워크스페이스 파일 작성 계획을 보존하고 사용자 승인/조정을 기다립니다.',
            data: {
              policyMode: toolPolicy.workspaceEdit,
              plan,
              approvalId: approval.id,
            },
          },
        });
        approvalRequests.set(approval.id, approval);
        pendingWorkspaceApprovals.set(approval.id, {
          approval,
          socketId: client.id,
          workspacePath,
          plan,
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
        label: runtimeClaim.agent?.agent.name ?? '모델 응답 생성',
        purpose: runtimeClaim.agent
          ? `${runtimeClaim.agent.agent.name ?? runtimeClaim.agent.agent.id}가 ${runtimeClaim.workAreaIds.join(', ') || '일반'} 범주의 요청을 처리합니다.`
          : '사용자 요청과 명시 컨텍스트를 바탕으로 답변을 생성합니다.',
        instruction: [
          runtimeClaim.agent?.agent.instructions
            ? `[Agent Instructions]\n${runtimeClaim.agent.agent.instructions}`
            : '',
          withContextRefs(dto.content, contextRefs),
        ].filter(Boolean).join('\n\n'),
        contextRefs,
        providerId: dto.providerId,
        model: dto.model,
        flowId: primaryFlowId,
      });
      createManifestSnapshot(client, subAgentRun, {
        providerId: dto.providerId,
        model: dto.model,
        workspacePath,
        toolPolicy,
        agentRuntimeProfile,
        claimedAgent: runtimeClaim.agent,
        agentCandidates: teamSettings.entries,
        contextRefs,
        handoffFlow,
        intent: intentForRoute(route),
        evaluateSufficiency,
        userRequest: dto.content,
      });
      emitRunTrace(client, {
        runId: subAgentRun.id,
        runKind: 'sub_agent',
        type: 'model_started',
        status: 'running',
        summary: `${dto.providerId ?? 'selected provider'} 모델 응답 생성을 시작했습니다.`,
      });
      const chatInput = {
        system: [
          chatSystemPrompt(workspacePath),
          runtimeClaim.agent?.agent.instructions
            ? `[Claimed Agent Instructions]\n${runtimeClaim.agent.agent.instructions}`
            : '',
        ].filter(Boolean).join('\n\n'),
        messages: [...dto.history, { role: 'user' as const, content: withContextRefs(dto.content, contextRefs) }],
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
            subAgentRun = appendSubAgentReasoning(client, subAgentRun, event.text);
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
        maybeEmitConsensusTrace(client, orchestratorRun);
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
        if (orchestratorRun) maybeEmitConsensusTrace(client, orchestratorRun);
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
