import { Fragment } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type {
  BlockRenderer,
  DashboardDocumentBlockView,
  WorkspaceDashboardOverviewView,
} from '../../../../read-model.js';

const INLINE_MARKDOWN_PATTERN =
  /(`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|\[[^\]\n]+\]\([^\n)]+\)|\n)/g;

function safeExternalHref(value: string): string | undefined {
  return /^(https?:|mailto:|#)/i.test(value) ? value : undefined;
}

function InlineMarkdown({ source }: { source: string }) {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let key = 0;
  for (const match of source.matchAll(INLINE_MARKDOWN_PATTERN)) {
    const index = match.index ?? cursor;
    if (index > cursor) nodes.push(source.slice(cursor, index));
    const token = match[0];
    if (token === '\n') {
      nodes.push(<br key={`br-${key++}`} />);
    } else if (token.startsWith('`')) {
      nodes.push(<code key={`code-${key++}`}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('**') || token.startsWith('__')) {
      nodes.push(<strong key={`strong-${key++}`}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') || token.startsWith('_')) {
      nodes.push(<em key={`em-${key++}`}>{token.slice(1, -1)}</em>);
    } else {
      const link = /^\[([^\]]+)]\(([^)]+)\)$/.exec(token);
      const label = link?.[1] ?? token;
      const target = link?.[2] ?? '';
      const href = safeExternalHref(target);
      nodes.push(
        href ? (
          <a key={`link-${key++}`} href={href} rel="noreferrer">
            {label}
          </a>
        ) : (
          <span key={`link-${key++}`} className="rsc-document-viewer__relative-link" title={target}>
            {label}
          </span>
        ),
      );
    }
    cursor = index + token.length;
  }
  if (cursor < source.length) nodes.push(source.slice(cursor));
  return <>{nodes}</>;
}

interface PlanListRow {
  depth: number;
  marker: string;
  markdown: string;
  checked?: boolean;
}

function parsePlanList(markdown: string, orderedFallback: boolean): PlanListRow[] {
  const rows: PlanListRow[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    const item = /^(\s*)([-+*]|\d+[.)])\s+(.*)$/.exec(line);
    if (!item) {
      const continuation = line.trim();
      const previous = rows.at(-1);
      if (continuation && previous) previous.markdown += `\n${continuation}`;
      continue;
    }
    const indentation = item[1].replace(/\t/g, '  ').length;
    const task = /^\[([ xX])]\s+(.*)$/.exec(item[3]);
    rows.push({
      depth: Math.min(8, Math.floor(indentation / 2)),
      marker: /^\d/.test(item[2]) ? item[2].replace(/[.)]$/, '.') : orderedFallback ? '1.' : '•',
      markdown: task?.[2] ?? item[3],
      checked: task ? task[1].toLowerCase() === 'x' : undefined,
    });
  }
  return rows;
}

function PlanList({ block }: { block: DashboardDocumentBlockView }) {
  const source = block.markdown ?? block.items?.map(item => `- ${item}`).join('\n') ?? block.text;
  const rows = parsePlanList(source, block.ordered ?? false);
  return (
    <div className="rsc-document-viewer__list" data-ordered={block.ordered ? 'true' : 'false'}>
      {rows.map((row, index) => (
        <div
          className="rsc-document-viewer__list-item"
          data-checked={row.checked === undefined ? undefined : row.checked ? 'true' : 'false'}
          key={`${block.id}-${index}`}
          style={{ '--list-depth': row.depth } as CSSProperties}
        >
          <span>{row.checked === undefined ? row.marker : row.checked ? 'x' : ''}</span>
          <p>
            <InlineMarkdown source={row.markdown} />
          </p>
        </div>
      ))}
    </div>
  );
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let current = '';
  let escaped = false;
  for (const character of trimmed) {
    if (escaped) {
      current += character;
      escaped = false;
    } else if (character === '\\') {
      escaped = true;
    } else if (character === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += character;
    }
  }
  cells.push(current.trim());
  return cells;
}

function PlanTable({ block }: { block: DashboardDocumentBlockView }) {
  const lines = (block.markdown ?? block.text)
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
  const header = splitTableRow(lines[0] ?? '');
  const rows = lines.slice(2).map(splitTableRow);
  return (
    <div className="rsc-document-viewer__table-wrap">
      <table className="rsc-document-viewer__table">
        <thead>
          <tr>
            {header.map((cell, index) => (
              <th key={`${block.id}-heading-${index}`}>
                <InlineMarkdown source={cell} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={`${block.id}-row-${rowIndex}`}>
              {header.map((_, cellIndex) => (
                <td key={`${block.id}-cell-${rowIndex}-${cellIndex}`}>
                  <InlineMarkdown source={row[cellIndex] ?? ''} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatDueDate(date: string): string {
  if (!date) return '미정';
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat('ko-KR', {
    month: 'short',
    day: 'numeric',
  }).format(parsed);
}

function dueDateDistance(date: string): string {
  if (!date) return '마감 미정';
  const due = new Date(`${date}T00:00:00`);
  if (Number.isNaN(due.getTime())) return '마감일';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((due.getTime() - today.getTime()) / 86_400_000);
  if (diff === 0) return '오늘 마감';
  if (diff === 1) return '내일 마감';
  if (diff > 1) return `D-${diff}`;
  return `${Math.abs(diff)}일 지남`;
}

function InlineExtractAction({
  block,
  enabled,
}: {
  block: DashboardDocumentBlockView;
  enabled: boolean;
}) {
  if (!enabled) return null;
  if (block.extracted) {
    return <span className="rsc-document-viewer__extracted">추출 완료</span>;
  }
  if (!block.candidate) return null;
  return (
    <button
      type="button"
      className="rsc-document-viewer__extract-btn"
      data-inline-extract-anchor-id={block.id}
      data-default-label="미션 추출하기"
      aria-label="이 문단에서 미션 추출"
    >
      미션 추출하기
    </button>
  );
}

function DocumentBlock({
  block,
  extractionEnabled,
}: {
  block: DashboardDocumentBlockView;
  extractionEnabled: boolean;
}) {
  switch (block.type) {
    case 'h1':
      return <h1 className="rsc-document-viewer__h1">{block.text}</h1>;
    case 'h2':
      return <h2 className="rsc-document-viewer__h2">{block.text}</h2>;
    case 'h3':
      return <h3 className="rsc-document-viewer__h3">{block.text}</h3>;
    case 'h4':
      return <h4 className="rsc-document-viewer__h4">{block.text}</h4>;
    case 'h5':
      return <h5 className="rsc-document-viewer__h5">{block.text}</h5>;
    case 'h6':
      return <h6 className="rsc-document-viewer__h6">{block.text}</h6>;
    case 'list':
      return <PlanList block={block} />;
    case 'table':
      return <PlanTable block={block} />;
    case 'divider':
      return <hr className="rsc-document-viewer__divider" />;
    case 'raw':
      return (
        <pre className="rsc-document-viewer__raw" data-language={block.language}>
          {block.markdown ?? block.text}
        </pre>
      );
    case 'bullet':
      return (
        <div
          className="rsc-document-viewer__line"
          data-candidate={block.candidate ? 'true' : 'false'}
        >
          <div className="rsc-document-viewer__bullet">
            <span>•</span>
            <p>
              <InlineMarkdown source={block.markdown ?? block.text} />
            </p>
          </div>
          <InlineExtractAction block={block} enabled={extractionEnabled} />
        </div>
      );
    case 'callout':
      return (
        <div className="rsc-document-viewer__callout" data-tone={block.tone}>
          <span>{block.icon ?? '*'}</span>
          <p>
            <InlineMarkdown source={(block.markdown ?? block.text).replace(/^\s*>\s?/gm, '')} />
          </p>
        </div>
      );
    case 'todo':
      return (
        <div
          className="rsc-document-viewer__todo"
          data-candidate={block.candidate ? 'true' : 'false'}
          data-extracted={block.extracted ? 'true' : 'false'}
        >
          <span data-checked={block.checked ? 'true' : 'false'}>{block.checked ? 'x' : ''}</span>
          <p>
            <InlineMarkdown source={block.markdown ?? block.text} />
          </p>
          <InlineExtractAction block={block} enabled={extractionEnabled} />
        </div>
      );
    case 'code':
      return (
        <figure className="rsc-document-viewer__code-block">
          {block.language && <figcaption>{block.language}</figcaption>}
          <pre className="rsc-document-viewer__code">{block.text}</pre>
        </figure>
      );
    default:
      return (
        <div
          className="rsc-document-viewer__line"
          data-candidate={block.candidate ? 'true' : 'false'}
        >
          <p className="rsc-document-viewer__paragraph">
            <InlineMarkdown source={block.markdown ?? block.text} />
          </p>
          <InlineExtractAction block={block} enabled={extractionEnabled} />
        </div>
      );
  }
}

const asReactNode = (node: unknown): ReactNode => node as ReactNode;

export function DashboardDocumentBoard({ overview }: { overview: WorkspaceDashboardOverviewView }) {
  return (
    <div className="rsc-document-board">
      <header className="rsc-document-board__intro">
        <div>
          <strong>문서 대시보드</strong>
          <p>A/B/C 보기에서 흐름을 확인하고 문서 근거에서 Mission을 추출합니다.</p>
        </div>
        <div className="rsc-document-board__filters">
          <button type="button" data-active="true">
            카테고리
          </button>
          <button type="button">출처별</button>
          <button type="button">마감별</button>
        </div>
      </header>
      <div className="rsc-document-board__toolbar">
        <span>카테고리 · 미션 카드</span>
        <small>
          {overview.source ?? 'workspace'} · {overview.revision ?? 'live'}
        </small>
      </div>
      <div className="rsc-document-board__categories">
        {overview.categories.map(category => (
          <section key={category.id} className="rsc-document-board__category">
            <header style={{ '--category-color': category.color } as CSSProperties}>
              {category.label}{' '}
              <small>{category.missions?.length ?? category.documents.length}</small>
            </header>
            <div>
              {category.documents.map(document => (
                <article key={document.id} className="rsc-document-board__fallback-card">
                  <strong>{document.title}</strong>
                  <span>
                    {category.label} · 마감 {document.dueDate}
                  </span>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export function DashboardDocumentViewer({
  overview,
  renderers = {},
  pluginActive = false,
}: {
  overview: WorkspaceDashboardOverviewView;
  renderers?: Partial<Record<string, BlockRenderer>>;
  pluginActive?: boolean;
}) {
  const blocks =
    overview.activeDocument.blocks ??
    overview.activeDocument.lines.map(
      (line, index): DashboardDocumentBlockView => ({
        id: `${overview.activeDocument.id}-${index}`,
        type: 'paragraph',
        text: line,
      }),
    );
  const dueDistance = dueDateDistance(overview.activeDocument.dueDate);
  const extractableMissionAnchorIds = blocks
    .filter(block => block.candidate && !block.extracted)
    .map(block => block.id);

  return (
    <div className="rsc-document-viewer">
      <div className="rsc-document-viewer__eyebrow">Active Docs</div>
      <div className="rsc-document-viewer__tabs">
        {overview.documents.map(document => (
          <span
            key={document.id}
            data-doc-id={document.id}
            data-active={document.active ? 'true' : 'false'}
          >
            <i>{document.icon ?? 'DOC'}</i>
            {document.title}
          </span>
        ))}
      </div>
      <header>
        <strong>
          <span>{overview.activeDocument.icon ?? 'DOC'}</span>
          {overview.activeDocument.title}
        </strong>
        <small>
          마지막 동기화 {overview.activeDocument.updatedLabel ?? overview.activeDocument.meta}
        </small>
      </header>
      <div className="rsc-document-viewer__document-facts">
        <div className="rsc-document-viewer__fact">
          <span>작업 영역</span>
          <strong>{overview.activeDocument.workAreaLabel}</strong>
        </div>
        <time className="rsc-document-viewer__fact" dateTime={overview.activeDocument.dueDate}>
          <span>마감</span>
          <strong>{formatDueDate(overview.activeDocument.dueDate)}</strong>
          <small>{dueDistance}</small>
        </time>
        {pluginActive && (
          <div className="rsc-document-viewer__fact">
            <span>Mission 후보</span>
            <strong>{extractableMissionAnchorIds.length}개</strong>
          </div>
        )}
      </div>
      {pluginActive && extractableMissionAnchorIds.length > 0 && (
        <div className="plugin-doc-viewer__extraction-bar">
          <div className="plugin-doc-viewer__extraction-info">
            <small className="plugin-doc-viewer__extraction-hint">
              이 문서의 후보 {extractableMissionAnchorIds.length}개를 Mission Pool에 추가합니다.
            </small>
          </div>
          {extractableMissionAnchorIds.length > 0 && (
            <button
              type="button"
              className="plugin-doc-viewer__extraction-btn"
              data-extract-all-anchor-ids={JSON.stringify(extractableMissionAnchorIds)}
              data-default-label="모든 미션 추출하기"
              aria-label={`${extractableMissionAnchorIds.length}개 미션 모두 추출`}
            >
              모든 미션 추출하기
            </button>
          )}
        </div>
      )}
      <div className="rsc-document-viewer__content">
        {blocks.map(block => {
          const customRender = renderers[block.type];
          return customRender ? (
            <Fragment key={block.id}>{asReactNode(customRender(block))}</Fragment>
          ) : (
            <DocumentBlock key={block.id} block={block} extractionEnabled={pluginActive} />
          );
        })}
      </div>
    </div>
  );
}
