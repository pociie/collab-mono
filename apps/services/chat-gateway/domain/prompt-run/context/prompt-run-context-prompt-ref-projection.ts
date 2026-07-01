import type {
  PromptRunContextPromptLookup,
  PromptRunContextPromptRef,
} from './prompt-run-context-prompt-types.js';

export class PromptRunContextPromptRefProjection {
  private constructor(
    private readonly ref: PromptRunContextPromptRef,
    private readonly index: number,
    private readonly lookup: PromptRunContextPromptLookup,
  ) {}

  static from(input: {
    readonly ref: PromptRunContextPromptRef;
    readonly index: number;
    readonly lookup?: PromptRunContextPromptLookup;
  }): PromptRunContextPromptRefProjection {
    return new PromptRunContextPromptRefProjection(input.ref, input.index, input.lookup ?? {});
  }

  block(): string {
    switch (this.ref.kind) {
      case 'chat_message':
        return this.chatMessageBlock(this.ref);
      case 'workspace_file':
        return this.workspaceFileBlock(this.ref);
      case 'workspace_directory':
        return this.workspaceDirectoryBlock(this.ref);
      case 'orchestrator_run':
        return this.orchestratorRunBlock(this.ref);
      case 'sub_agent_run':
        return this.subAgentRunBlock(this.ref);
      case 'git_diff':
        return this.gitDiffBlock(this.ref);
      case 'mission_doc':
        return this.missionDocBlock(this.ref);
    }
  }

  private header(label: string): string {
    return `[참조 컨텍스트 ${this.index + 1}: ${label}]`;
  }

  private chatMessageBlock(ref: Extract<PromptRunContextPromptRef, { readonly kind: 'chat_message' }>): string {
    return [
      this.header('이전 AI 답변'),
      `id: ${ref.id}`,
      `label: ${ref.label}`,
      `excerpt: ${ref.excerpt}`,
      ref.content,
    ].join('\n');
  }

  private workspaceFileBlock(ref: Extract<PromptRunContextPromptRef, { readonly kind: 'workspace_file' }>): string {
    return [
      this.header('워크스페이스 파일'),
      `path: ${ref.path}`,
      `name: ${ref.name}`,
      ref.content ? `content:\n${ref.content}` : '(파일 내용을 읽지 못했습니다)',
      ref.truncated ? '(파일이 길어 일부만 포함되었습니다)' : '',
    ].filter(Boolean).join('\n');
  }

  private workspaceDirectoryBlock(ref: Extract<PromptRunContextPromptRef, { readonly kind: 'workspace_directory' }>): string {
    const contextFilesBlock = (ref.contextFiles ?? []).length > 0
      ? [
          '주변 프로젝트 지침 파일:',
          ...(ref.contextFiles ?? []).map(file =>
            `--- ${file.name} (${file.path})${file.truncated ? ' · 일부만 포함' : ''} ---\n${file.content}`,
          ),
        ].join('\n')
      : '';
    return [
      this.header('워크스페이스 디렉터리'),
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

  private orchestratorRunBlock(ref: Extract<PromptRunContextPromptRef, { readonly kind: 'orchestrator_run' }>): string {
    const run = this.lookup.orchestratorRunById?.(ref.runId);
    const instruction = run?.userInstruction ?? ref.userInstruction;
    const finalAnswer = run?.finalAnswer ?? ref.finalAnswer;
    return [
      this.header(`Orchestrator Run${ref.recalled ? ' · 세션 recall' : ''}`),
      `runId: ${ref.runId}`,
      `label: ${ref.label}`,
      ref.excerpt ? `excerpt: ${ref.excerpt}` : '',
      instruction ? `instruction:\n${instruction}` : '',
      finalAnswer ? `finalAnswer:\n${finalAnswer}` : '',
    ].filter(Boolean).join('\n');
  }

  private subAgentRunBlock(ref: Extract<PromptRunContextPromptRef, { readonly kind: 'sub_agent_run' }>): string {
    const run = this.lookup.subAgentRunById?.(ref.runId);
    const instruction = run?.instruction ?? ref.instruction;
    const output = run?.output?.content ?? ref.outputContent;
    return [
      this.header(`Sub-agent Run${ref.recalled ? ' · 세션 recall' : ''}`),
      `runId: ${ref.runId}`,
      `label: ${ref.label}`,
      ref.excerpt ? `excerpt: ${ref.excerpt}` : '',
      instruction ? `instruction:\n${instruction}` : '',
      output ? `output:\n${output}` : '',
      run?.output?.data ? `data:\n${JSON.stringify(run.output.data, null, 2)}` : '',
    ].filter(Boolean).join('\n');
  }

  private gitDiffBlock(ref: Extract<PromptRunContextPromptRef, { readonly kind: 'git_diff' }>): string {
    const fileBlocks = (ref.files ?? []).map(file => [
      `--- ${file.path}${file.status ? ` (${file.status})` : ''} ---`,
      file.binary
        ? '(binary file)'
        : file.patch ?? `+${file.additions ?? 0} -${file.deletions ?? 0}`,
    ].join('\n'));
    return [
      this.header('Git Diff'),
      `id: ${ref.id}`,
      `label: ${ref.label}`,
      ref.summary ? `summary: ${ref.summary}` : ref.excerpt ? `summary: ${ref.excerpt}` : '',
      fileBlocks.length > 0 ? `files:\n${fileBlocks.join('\n\n')}` : '(변경된 파일이 없거나 diff를 읽지 못했습니다)',
    ].filter(Boolean).join('\n');
  }

  private missionDocBlock(ref: Extract<PromptRunContextPromptRef, { readonly kind: 'mission_doc' }>): string {
    return [
      this.header('미션 문서'),
      `id: ${ref.id}`,
      `label: ${ref.label}`,
      ref.excerpt ? `excerpt: ${ref.excerpt}` : '',
      ref.body ? `body 요약:\n${ref.body}` : '',
    ].filter(Boolean).join('\n');
  }
}
