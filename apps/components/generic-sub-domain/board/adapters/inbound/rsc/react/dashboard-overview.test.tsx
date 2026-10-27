import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { WorkspaceDashboardOverviewView } from '../../../../read-model.js';
import { DashboardDocumentViewer } from './dashboard-overview.js';

describe('DashboardDocumentViewer plan markdown compatibility', () => {
  it('renders the markdown structures used by docs/plan without executing raw HTML', () => {
    const overview: WorkspaceDashboardOverviewView = {
      teamId: 'product',
      activeMissionId: 'mission-plan',
      source: 'obsidian',
      revision: 'revision-1',
      syncedAt: '2026-10-19T00:00:00.000Z',
      categories: [{ id: 'plan', label: 'Plan', color: '#6671c7', documents: [] }],
      documents: [
        {
          id: 'plan-document',
          title: 'Plan document',
          active: true,
          workAreaId: 'plan',
          workAreaLabel: 'Plan',
          dueDate: '2026-10-19',
          source: 'docs/plan/example.md',
          candidateCount: 0,
        },
      ],
      activeDocument: {
        id: 'plan-document',
        title: 'Plan document',
        workAreaId: 'plan',
        workAreaLabel: 'Plan',
        dueDate: '2026-10-19',
        source: 'docs/plan/example.md',
        meta: 'product · obsidian sync',
        candidateCount: 0,
        lines: [],
        blocks: [
          { id: 'heading', type: 'h3', text: 'Intent' },
          {
            id: 'paragraph',
            type: 'paragraph',
            text: 'Strong text and inline code',
            markdown: '**Strong text** and `inline code` with [source](./source.md).',
          },
          {
            id: 'list',
            type: 'list',
            text: 'ParentNestedChecked',
            markdown: '- Parent\n  - Nested\n- [x] Checked',
            ordered: false,
          },
          {
            id: 'table',
            type: 'table',
            text: 'EvidenceResultTypecheckPass',
            markdown: '| Evidence | Result |\n| --- | --- |\n| Typecheck | Pass |',
          },
          { id: 'divider', type: 'divider', text: '', markdown: '---' },
          {
            id: 'raw',
            type: 'raw',
            text: '<details>Unsafe HTML</details>',
            markdown: '<details>Unsafe HTML</details>',
            language: 'html',
          },
        ],
      },
    };

    const html = renderToStaticMarkup(<DashboardDocumentViewer overview={overview} />);

    expect(html).toContain('<h3 class="rsc-document-viewer__h3">Intent</h3>');
    expect(html).toContain('<strong>Strong text</strong>');
    expect(html).toContain('<code>inline code</code>');
    expect(html).toContain('class="rsc-document-viewer__relative-link"');
    expect(html).toContain('Nested');
    expect(html).toContain('data-checked="true"');
    expect(html).toContain('<table class="rsc-document-viewer__table">');
    expect(html).toContain('<th>Evidence</th>');
    expect(html).toContain('<td>Pass</td>');
    expect(html).toContain('<hr class="rsc-document-viewer__divider"/>');
    expect(html).toContain('&lt;details&gt;Unsafe HTML&lt;/details&gt;');
    expect(html).not.toContain('<details>Unsafe HTML</details>');
  });

  it('shows the all-mission extraction action only when Document Viewer is active', () => {
    const overview: WorkspaceDashboardOverviewView = {
      teamId: 'product',
      activeMissionId: 'mission-plan',
      categories: [{ id: 'plan', label: 'Plan', color: '#6671c7', documents: [] }],
      documents: [],
      activeDocument: {
        id: 'plan-document',
        title: 'Plan document',
        workAreaId: 'plan',
        workAreaLabel: 'Plan',
        dueDate: '2026-10-19',
        source: 'docs/plan/example.md',
        meta: 'product · obsidian sync',
        candidateCount: 1,
        lines: [],
        blocks: [
          {
            id: 'mission-confirm-scope',
            type: 'mission',
            text: '조사 범위 확정',
            candidate: true,
          },
        ],
      },
    };

    const enabled = renderToStaticMarkup(
      <DashboardDocumentViewer overview={overview} pluginActive />,
    );
    const disabled = renderToStaticMarkup(<DashboardDocumentViewer overview={overview} />);

    expect(enabled).toContain('모든 미션 추출하기');
    expect(enabled).toContain('data-extract-all-anchor-ids');
    expect(enabled).toContain('data-inline-extract-anchor-id="mission-confirm-scope"');
    expect(enabled).toContain('mission-confirm-scope');
    expect(disabled).not.toContain('모든 미션 추출하기');
    expect(disabled).not.toContain('data-inline-extract-anchor-id');
  });

  it('keeps zero candidates as neutral metadata without an empty extraction prompt', () => {
    const overview: WorkspaceDashboardOverviewView = {
      teamId: 'product',
      activeMissionId: '',
      categories: [],
      documents: [],
      activeDocument: {
        id: 'plain-document',
        title: 'Plain document',
        workAreaId: 'backend',
        workAreaLabel: '백엔드',
        dueDate: '2026-10-27',
        source: 'obsidian',
        meta: 'product · obsidian sync',
        candidateCount: 0,
        lines: [],
        blocks: [],
      },
    };

    const html = renderToStaticMarkup(<DashboardDocumentViewer overview={overview} pluginActive />);

    expect(html).toContain('Mission 후보');
    expect(html).toContain('0개');
    expect(html).not.toContain('Mission Pool에 추가합니다');
    expect(html).not.toContain('data-extract-all-anchor-ids');
  });
});
