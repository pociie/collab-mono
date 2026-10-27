import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { DashboardDocumentBlockView } from '@collab/app-board';
import { documentViewerPlugin } from '../plugin.js';
import { MissionBlock, parseMissionBlock } from './MissionBlock.js';

const block: DashboardDocumentBlockView = {
  id: 'mission-confirm-scope',
  type: 'mission',
  text: '조사 범위 확정',
  markdown: [
    'Mission: 조사 범위 확정',
    '목적: 지역·기간·용도를 확정한다.',
    '산출물: 조사 범위표.',
    '의존성: 사용자 답변.',
    '완료 기준: 지역과 기간이 명시되어 있다.',
    '검증: 원 요청과 대조한다.',
    '중단 조건: 답변이 충돌하면 보류한다.',
    '#### Goals',
    '##### Goal: 기간 확정',
    '목적: 분석 기간을 확정한다.',
    '산출물: 시작일과 종료일.',
    '의존성: 사용자 답변.',
    '완료 기준: 기간이 명시되어 있다.',
    '검증: 요청과 대조한다.',
    '중단 조건: 답변이 없으면 보류한다.',
  ].join('\n'),
  candidate: true,
};

describe('MissionBlock', () => {
  it('parses and renders an anchored mission as a dedicated extraction card', () => {
    expect(parseMissionBlock(block)).toMatchObject({
      title: '조사 범위 확정',
      fields: expect.arrayContaining([
        { label: '목적', value: '지역·기간·용도를 확정한다.' },
        { label: '중단 조건', value: '답변이 충돌하면 보류한다.' },
      ]),
      goals: [
        expect.objectContaining({
          title: '기간 확정',
          fields: expect.arrayContaining([
            { label: '목적', value: '분석 기간을 확정한다.' },
            { label: '중단 조건', value: '답변이 없으면 보류한다.' },
          ]),
        }),
      ],
    });

    const html = renderToStaticMarkup(<MissionBlock block={block} />);
    expect(html).toContain('class="plugin-doc-viewer__mission"');
    expect(html).toContain('data-mission-anchor-id="mission-confirm-scope"');
    expect(html).toContain('조사 범위 확정');
    expect(html).toContain('data-inline-extract-anchor-id="mission-confirm-scope"');
    expect(html).toContain('완료 기준');
    expect(html).toContain('plugin-doc-viewer__mission-goals');
    expect(html).toContain('기간 확정');
  });

  it('registers the renderer only through the Document Viewer plugin surface', () => {
    expect(documentViewerPlugin.blockRenderers?.mission).toBeTypeOf('function');
  });
});
