import { useState } from 'react';
import type { ChatTraceEventDto } from '@/lib/chat-client/chat-session-contract';
import styles from '@/pages/workspace/workspace.module.css';

type BadgeTone = 'success' | 'warn' | 'danger' | 'muted' | 'info';

interface BadgeMeta {
  label: string;
  tone: BadgeTone;
}

const TONE_VAR: Record<BadgeTone, string> = {
  success: 'var(--success)',
  warn: 'var(--warn)',
  danger: 'var(--danger)',
  info: 'var(--primary)',
  muted: 'var(--fg-subtle)',
};

function terminalBadge(event: Extract<ChatTraceEventDto, { type: 'terminal' }>): BadgeMeta {
  if (event.status === 'blocked') return { label: '차단됨', tone: 'danger' };
  if (event.status === 'failed') return { label: '실패', tone: 'danger' };
  if (event.status === 'running') return { label: '실행 중', tone: 'info' };
  if (event.policy === 'disabled') return { label: '사용 안함', tone: 'muted' };
  if (event.policy === 'readOnly') return { label: '읽기 전용', tone: 'warn' };
  if (event.policy === 'allowed') return { label: '허용', tone: 'success' };
  return { label: '완료', tone: 'success' };
}

function statusBadge(event: ChatTraceEventDto): BadgeMeta | null {
  if (event.type === 'terminal') return terminalBadge(event);
  if (event.type === 'workspace_file_edit') {
    if (event.status === 'running') return { label: '작성 중', tone: 'info' };
    if (event.status === 'failed') return { label: '실패', tone: 'danger' };
    if (event.action === 'create') return { label: '추가됨', tone: 'success' };
    if (event.action === 'update') return { label: '수정됨', tone: 'info' };
    return { label: '건너뜀', tone: 'muted' };
  }
  if (event.type === 'verification') {
    if (event.status === 'running') return { label: '실행 중', tone: 'info' };
    if (event.status === 'failed') return { label: '실패', tone: 'danger' };
    return { label: '통과', tone: 'success' };
  }
  if (event.type === 'tool') {
    if (event.status === 'running') return { label: '실행 중', tone: 'info' };
    if (event.status === 'failed') return { label: '실패', tone: 'danger' };
    return { label: '완료', tone: 'success' };
  }
  if (event.type === 'git_diff') return { label: 'diff', tone: 'muted' };
  if (event.type === 'workspace_edit_plan') return { label: `${event.fileCount}개`, tone: 'info' };
  if (event.type === 'web')
    return { label: event.status, tone: event.status === 'success' ? 'success' : 'muted' };
  if (event.type === 'file') return { label: `${event.count}`, tone: 'muted' };
  return null;
}

function eventTypeTag(event: ChatTraceEventDto): string {
  switch (event.type) {
    case 'terminal':
      return 'Shell';
    case 'git_diff':
      return 'Diff';
    case 'workspace_edit_plan':
      return 'Plan';
    case 'workspace_file_edit':
      return event.action === 'create' ? 'Create' : event.action === 'update' ? 'Edit' : 'Skip';
    case 'verification':
      return 'Verify';
    case 'tool':
      return 'Tool';
    case 'file':
      return event.action === 'explored' ? 'Read' : 'Write';
    case 'web':
      return event.action === 'fetched' ? 'Fetch' : 'Browser';
    case 'step':
      return 'Step';
  }
}

function eventLabel(event: ChatTraceEventDto): string {
  switch (event.type) {
    case 'terminal':
      return `$ ${event.command}`;
    case 'git_diff':
      return event.summary;
    case 'workspace_edit_plan':
      return `편집 계획 · ${event.fileCount}개 파일`;
    case 'workspace_file_edit':
      return event.path;
    case 'verification':
      return `$ ${event.command}`;
    case 'tool':
      return event.summary ? `${event.toolName} · ${event.summary}` : event.toolName;
    case 'file':
      return event.paths?.length ? event.paths.join(', ') : `${event.action} ${event.count}`;
    case 'web':
      return event.url;
    case 'step':
      return event.content ? `${event.label} · ${event.content}` : event.label;
  }
}

function hasStructuredDetail(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'object') return Object.keys(value).length > 0;
  return true;
}

function compactDetail(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function StatusBadge({ meta }: { meta: BadgeMeta }) {
  const color = TONE_VAR[meta.tone];
  return (
    <span
      className={styles.execStepStatus}
      style={{ color, background: `color-mix(in srgb, ${color} 14%, var(--bg-elev-1))` }}
    >
      {meta.label}
    </span>
  );
}

function TerminalBody({ event }: { event: Extract<ChatTraceEventDto, { type: 'terminal' }> }) {
  return (
    <>
      {(event.cwd || event.policy) && (
        <div className={styles.chatTerminalMeta}>
          {event.cwd && <span>{event.cwd}</span>}
          {event.policy && <span>policy: {event.policy}</span>}
        </div>
      )}
      {(event.stdout || event.stderr) && (
        <pre className={styles.chatTerminalOutput}>
          {event.stdout}
          {event.stderr ? `${event.stdout ? '\n' : ''}${event.stderr}` : ''}
        </pre>
      )}
    </>
  );
}

export function DiffPatchView({ patch }: { patch: string }) {
  const lines = patch.split('\n');
  return (
    <pre className={styles.diffPatch}>
      {lines.map((line, index) => {
        const cls =
          line.startsWith('+') && !line.startsWith('+++')
            ? styles.diffAdd
            : line.startsWith('-') && !line.startsWith('---')
              ? styles.diffDel
              : line.startsWith('@@')
                ? styles.diffHunk
                : line.startsWith('diff ') ||
                    line.startsWith('index ') ||
                    line.startsWith('+++') ||
                    line.startsWith('---')
                  ? styles.diffMeta
                  : undefined;
        return (
          <div key={index} className={cls}>
            {line || ' '}
          </div>
        );
      })}
    </pre>
  );
}

function GitDiffBody({ event }: { event: Extract<ChatTraceEventDto, { type: 'git_diff' }> }) {
  return (
    <div className={styles.chatDiffFileList} style={{ margin: '4px 10px 8px' }}>
      {event.files.slice(0, 10).map(file => (
        <div key={file.path} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <div className={styles.chatDiffFileRow}>
            <span className={styles.chatDiffFilePath}>{file.path}</span>
            {file.binary ? (
              <span className={styles.chatDiffBinary}>binary</span>
            ) : (
              <span className={styles.chatDiffStats}>
                +{file.additions ?? 0} -{file.deletions ?? 0}
              </span>
            )}
          </div>
          {file.patch && <DiffPatchView patch={file.patch} />}
        </div>
      ))}
      {event.files.length > 10 && (
        <span style={{ fontSize: 10, color: 'var(--fg-subtle)', paddingLeft: 2 }}>
          외 {event.files.length - 10}개...
        </span>
      )}
    </div>
  );
}

function VerificationBody({
  event,
}: {
  event: Extract<ChatTraceEventDto, { type: 'verification' }>;
}) {
  const content = [
    event.summary,
    hasStructuredDetail(event.detail) ? compactDetail(event.detail) : undefined,
  ]
    .filter(Boolean)
    .join('\n\n');
  if (!content) return null;
  return <pre className={styles.chatTerminalOutput}>{content}</pre>;
}

function DetailBody({ detail }: { detail: unknown }) {
  if (!hasStructuredDetail(detail)) return null;
  return <pre className={styles.chatTerminalOutput}>{compactDetail(detail)}</pre>;
}

function FileListBody({ paths }: { paths?: readonly string[] }) {
  if (!paths?.length) return null;
  return (
    <div className={styles.chatDiffFileList} style={{ margin: '4px 10px 8px' }}>
      {paths.slice(0, 12).map(path => (
        <div key={path} className={styles.chatDiffFileRow}>
          <span className={styles.chatDiffFilePath}>{path}</span>
        </div>
      ))}
      {paths.length > 12 && (
        <span style={{ fontSize: 10, color: 'var(--fg-subtle)', paddingLeft: 2 }}>
          외 {paths.length - 12}개...
        </span>
      )}
    </div>
  );
}

function ToolBody({ event }: { event: Extract<ChatTraceEventDto, { type: 'tool' }> }) {
  return <DetailBody detail={event.detail ?? event.summary} />;
}

function WebBody({ event }: { event: Extract<ChatTraceEventDto, { type: 'web' }> }) {
  return (
    <>
      {event.summary && <pre className={styles.chatTerminalOutput}>{event.summary}</pre>}
      <DetailBody detail={event.detail} />
    </>
  );
}

function WorkspaceEditPlanBody({
  event,
}: {
  event: Extract<ChatTraceEventDto, { type: 'workspace_edit_plan' }>;
}) {
  return (
    <>
      <FileListBody paths={event.paths} />
      <DetailBody detail={event.detail} />
    </>
  );
}

function WorkspaceFileEditBody({
  event,
}: {
  event: Extract<ChatTraceEventDto, { type: 'workspace_file_edit' }>;
}) {
  return (
    <>
      {event.patch && <DiffPatchView patch={event.patch} />}
      {!event.patch && event.summary && (
        <pre className={styles.chatTerminalOutput}>{event.summary}</pre>
      )}
      <DetailBody detail={event.detail} />
    </>
  );
}

function FileBody({ event }: { event: Extract<ChatTraceEventDto, { type: 'file' }> }) {
  return (
    <>
      <FileListBody paths={event.paths} />
      <DetailBody detail={event.detail ?? event.summary} />
    </>
  );
}

export function RuntimeTraceItem({
  event,
  defaultOpen = false,
}: {
  event: ChatTraceEventDto;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const badge = statusBadge(event);
  const hasBody =
    (event.type === 'terminal' && (event.stdout || event.stderr || event.cwd || event.policy)) ||
    (event.type === 'git_diff' && event.files.length > 0) ||
    (event.type === 'verification' &&
      (Boolean(event.summary) || hasStructuredDetail(event.detail))) ||
    (event.type === 'tool' && (Boolean(event.summary) || hasStructuredDetail(event.detail))) ||
    (event.type === 'web' && (Boolean(event.summary) || hasStructuredDetail(event.detail))) ||
    (event.type === 'workspace_edit_plan' &&
      (Boolean(event.paths?.length) || hasStructuredDetail(event.detail))) ||
    (event.type === 'workspace_file_edit' &&
      (Boolean(event.patch || event.summary) || hasStructuredDetail(event.detail))) ||
    (event.type === 'file' &&
      (Boolean(event.paths?.length || event.summary) || hasStructuredDetail(event.detail)));

  if (event.type === 'step') {
    return (
      <div className={styles.chatTraceItem}>
        <span className={styles.execStepTypeTag}>Step</span>
        <span>{eventLabel(event)}</span>
      </div>
    );
  }

  return (
    <div className={styles.execStepCard}>
      <button
        type="button"
        className={styles.execStepHeader}
        onClick={hasBody ? () => setOpen(value => !value) : undefined}
        style={{ cursor: hasBody ? 'pointer' : 'default' }}
      >
        <span className={styles.execStepTypeTag}>{eventTypeTag(event)}</span>
        <span className={styles.execStepLabel}>{eventLabel(event)}</span>
        {badge && <StatusBadge meta={badge} />}
        {hasBody && <span className={styles.execStepChevron}>{open ? 'Close' : 'Open'}</span>}
      </button>

      {open && hasBody && (
        <div className={styles.execStepBody}>
          {event.type === 'terminal' && <TerminalBody event={event} />}
          {event.type === 'git_diff' && <GitDiffBody event={event} />}
          {event.type === 'verification' && <VerificationBody event={event} />}
          {event.type === 'tool' && <ToolBody event={event} />}
          {event.type === 'web' && <WebBody event={event} />}
          {event.type === 'workspace_edit_plan' && <WorkspaceEditPlanBody event={event} />}
          {event.type === 'workspace_file_edit' && <WorkspaceFileEditBody event={event} />}
          {event.type === 'file' && <FileBody event={event} />}
        </div>
      )}
    </div>
  );
}
