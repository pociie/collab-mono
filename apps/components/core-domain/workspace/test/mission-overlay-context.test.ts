import { describe, expect, it } from 'vitest';
import { MissionOverlayContext } from '../domain/mission/mission-overlay-context.js';

describe('MissionOverlayContext extraction', () => {
  it('materializes each extracted document anchor as a pending Mission Pool projection', () => {
    const overlay = new MissionOverlayContext();

    const extracted = overlay.extractMissions([
      {
        documentId: 'weather-plan',
        anchorId: 'mission-confirm-scope',
        title: '조사 범위 확정',
        teamId: 'product',
        projectId: 'weather',
        workAreaId: 'plan',
        detail: {
          purpose: '지역·기간·용도를 확정한다.',
          deliverable: '조사 범위표.',
        },
        goals: [
          {
            title: '분석 범위 확정',
            detail: { purpose: '기간과 지점을 확정한다.' },
          },
          {
            title: '통계 산출',
            detail: { purpose: '확정된 데이터로 통계를 계산한다.' },
          },
        ],
      },
      {
        documentId: 'weather-plan',
        anchorId: 'mission-collect-weather-evidence',
        title: '공식 기상 자료 수집',
        teamId: 'product',
        projectId: 'weather',
        workAreaId: 'plan',
      },
    ]);

    expect(extracted).toEqual(['mission-confirm-scope', 'mission-collect-weather-evidence']);
    expect(overlay.getExtractionVersion()).toBe(1);
    expect(overlay.getExtractedMissions()).toEqual([
      expect.objectContaining({
        title: '조사 범위 확정',
        status: 'pending',
        source: 'doc',
        fromDocId: 'weather-plan',
        detail: {
          purpose: '지역·기간·용도를 확정한다.',
          deliverable: '조사 범위표.',
        },
        goals: [
          expect.objectContaining({
            title: '분석 범위 확정',
            status: 'planned',
            progress: 0,
            detail: { purpose: '기간과 지점을 확정한다.' },
          }),
          expect.objectContaining({
            title: '통계 산출',
            order: 1,
            detail: { purpose: '확정된 데이터로 통계를 계산한다.' },
          }),
        ],
      }),
      expect.objectContaining({ title: '공식 기상 자료 수집' }),
    ]);
    expect(overlay.isExtracted('weather-plan', 'mission-confirm-scope')).toBe(true);

    expect(
      overlay.extractMissions([
        {
          documentId: 'weather-plan',
          anchorId: 'mission-confirm-scope',
          title: '조사 범위 확정',
          teamId: 'product',
          projectId: 'weather',
        },
      ]),
    ).toEqual([]);
    expect(overlay.getExtractionVersion()).toBe(1);
  });
});
