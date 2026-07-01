import { lstat, readdir, readFile, stat } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import type {
  WorkflowAIChatInput,
  WorkflowAIChatMessage,
  WorkflowAIContextAttachment,
} from '../../../application/ports/outbound/workflow-ai-client.js';
import {
  decideSandboxRead,
  resolveRuntimeFilesystemSandboxPolicy,
  SandboxPathAccess,
  RuntimeFilesystemSandboxPolicyResolver,
} from '../../../application/runtime-filesystem-sandbox.js';

const MAX_BYTES = 200_000;
const MAX_DIRECTORY_ENTRIES = 160;

const TEXT_EXTENSIONS = new Set([
  '.txt', '.md', '.mdx', '.json', '.yml', '.yaml', '.csv', '.log',
  '.ts', '.tsx', '.js', '.jsx', '.css', '.html', '.xml', '.sql',
  '.py', '.java', '.go', '.rs', '.sh', '.env', '.toml', '.ini',
]);

function attachmentLabel(attachment: WorkflowAIContextAttachment): string {
  return attachment.name || basename(attachment.path);
}

async function attachmentBlock(
  attachment: WorkflowAIContextAttachment,
  input: WorkflowAIChatInput,
): Promise<string> {
  const label = attachmentLabel(attachment);
  const sandbox = input.runtimeSandbox ?? resolveRuntimeFilesystemSandboxPolicy({
    workspaceRoot: input.toolPolicy?.approvedRoots?.[0],
    toolPolicy: input.toolPolicy,
    surface: 'workflow_ai_client',
  }, new RuntimeFilesystemSandboxPolicyResolver());
  const readAccess = SandboxPathAccess.from(decideSandboxRead(sandbox, attachment.path));

  if (attachment.content != null) {
    const content = attachment.content.slice(0, MAX_BYTES);
    const truncated = attachment.content.length > MAX_BYTES;
    return [
      `[첨부 파일: ${label}]`,
      `경로: ${attachment.path}`,
      '내용:',
      content,
      truncated ? '\n…(내용이 길어 일부만 AI 컨텍스트에 포함됨)' : '',
    ].join('\n');
  }

  if (readAccess.blocked()) {
    return `[첨부 파일: ${label}]\n(런타임 파일시스템 샌드박스가 읽기를 차단했습니다: ${attachment.path} · ${readAccess.reason()})`;
  }

  const resolvedPath = readAccess.target();
  if (!TEXT_EXTENSIONS.has(extname(resolvedPath).toLowerCase())) {
    return `[첨부 파일: ${label}]\n(이 파일 형식은 내용을 직접 읽을 수 없어 경로만 참조합니다: ${attachment.path})`;
  }

  try {
    const linkMeta = await lstat(resolvedPath);
    if (linkMeta.isSymbolicLink() && !sandbox.allowSymlink) {
      return `[첨부 파일: ${label}]\n(심볼릭 링크는 현재 런타임 샌드박스 정책에서 읽지 않습니다: ${attachment.path})`;
    }
    const meta = await stat(resolvedPath);
    if (meta.isDirectory()) {
      const entries = await directoryListing(resolvedPath, input);
      return [
        `[첨부 디렉터리: ${label}]`,
        `경로: ${attachment.path}`,
        '하위 항목:',
        entries,
      ].join('\n');
    }

    if (!meta.isFile()) {
      return `[첨부 경로: ${label}]\n(일반 파일/디렉터리가 아니어서 읽지 않았습니다: ${attachment.path})`;
    }

    const maxBytes = Math.min(MAX_BYTES, sandbox.maxReadBytes);
    const buffer = await readFile(resolvedPath);
    const truncated = buffer.byteLength > maxBytes;
    const content = buffer.subarray(0, maxBytes).toString('utf-8');

    return [
      `[첨부 파일: ${label}]`,
      `경로: ${attachment.path}`,
      '내용:',
      content,
      truncated ? '\n…(내용이 길어 일부만 AI 컨텍스트에 포함됨)' : '',
    ].join('\n');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return `[첨부 파일: ${label}]\n(파일을 읽을 수 없습니다: ${message})`;
  }
}

async function directoryListing(path: string, input: WorkflowAIChatInput): Promise<string> {
  const result: string[] = [];
  const sandbox = input.runtimeSandbox ?? resolveRuntimeFilesystemSandboxPolicy({
    workspaceRoot: input.toolPolicy?.approvedRoots?.[0],
    toolPolicy: input.toolPolicy,
    surface: 'workflow_ai_client',
  }, new RuntimeFilesystemSandboxPolicyResolver());

  async function walk(current: string, prefix: string, depth: number) {
    if (depth > 2 || result.length >= MAX_DIRECTORY_ENTRIES) return;
    const entries = (await readdir(current, { withFileTypes: true }))
      .filter(entry => !entry.name.startsWith('.') && entry.name !== 'node_modules' && entry.name !== 'dist')
      .sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name));

    for (const entry of entries) {
      if (result.length >= MAX_DIRECTORY_ENTRIES) return;
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') continue;
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      const access = SandboxPathAccess.from(decideSandboxRead(sandbox, resolve(current, entry.name)));
      if (access.blocked()) continue;
      result.push(`${entry.isDirectory() ? '📁' : '📄'} ${rel}`);
      if (entry.isDirectory()) {
        await walk(join(current, entry.name), rel, depth + 1);
      }
    }
  }

  await walk(path, '', 0);
  const suffix = result.length >= MAX_DIRECTORY_ENTRIES
    ? '\n…(항목이 많아 일부만 포함됨)'
    : '';
  return `${result.join('\n')}${suffix}`;
}

async function localContextForAttachments(
  attachments: readonly WorkflowAIContextAttachment[],
  input: WorkflowAIChatInput,
): Promise<string> {
  if (attachments.length === 0) return '';
  const blocks = await Promise.all(attachments.map(attachment => attachmentBlock(attachment, input)));
  return `다음 로컬 파일 컨텍스트를 참고하세요.\n\n${blocks.join('\n\n')}`;
}

function appendContextToMessages(
  messages: readonly WorkflowAIChatMessage[],
  context: string,
): WorkflowAIChatMessage[] {
  const lastUserIndex = [...messages].reverse().findIndex(message => message.role === 'user');
  if (lastUserIndex < 0) {
    return [...messages, { role: 'user', content: context }];
  }

  const index = messages.length - 1 - lastUserIndex;
  return messages.map((message, i) => (
    i === index
      ? { ...message, content: `${message.content}\n\n${context}` }
      : message
  ));
}

export async function withLocalAIContext(input: WorkflowAIChatInput): Promise<WorkflowAIChatInput> {
  const context = await localContextForAttachments(input.attachments ?? [], input);
  if (!context) return input;

  return {
    ...input,
    attachments: undefined,
    messages: appendContextToMessages(input.messages, context),
  };
}
