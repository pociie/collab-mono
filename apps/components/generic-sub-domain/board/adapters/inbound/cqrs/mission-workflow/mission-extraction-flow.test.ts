import { describe, expect, it, vi } from 'vitest';
import { ExtractMissionsCommand } from './commands.js';
import { ExtractMissionsHandler } from './command-handlers.js';
import { ReadWorkspaceDataHandler } from '../workspace-document/query-handlers.js';
import { ReadWorkspaceDataQuery } from '../workspace-document/queries.js';

describe('document mission extraction flow', () => {
  it('resolves requested candidate anchors from the active document before extraction', async () => {
    const extractMissions = vi.fn(() => ['mission-confirm-scope']);
    const writeRecord = vi.fn(async () => undefined);
    const handler = new ExtractMissionsHandler(
      { extractMissions } as never,
      { conduct: writeRecord } as never,
      {
        conduct: vi.fn(async () => ({
          activeDocument: {
            id: 'weather-plan',
            title: 'Weather plan',
            workAreaId: 'plan',
            blocks: [
              {
                id: 'mission-confirm-scope',
                type: 'mission',
                text: '조사 범위 확정',
                markdown: [
                  'Mission: 조사 범위 확정',
                  '- **목적:** 사용자 의도를 조사 가능한 범위로 구체화한다.',
                  '- **산출물:** 조사 범위표.',
                  '- **의존성:** 사용자 답변.',
                  '- **완료 기준:** 기간과 지역이 확정되어 있다.',
                  '- **검증:** 사용자 답변과 대조한다.',
                  '- **중단 조건:** 필수 답변이 없으면 보류한다.',
                  '#### Goals',
                  '##### Goal: 조사 기간 확정',
                  '- **목적:** 분석 기간을 확정한다.',
                  '- **산출물:** 시작일과 종료일.',
                  '- **의존성:** 사용자 답변.',
                  '- **완료 기준:** 기간이 명시되어 있다.',
                  '- **검증:** 요청과 대조한다.',
                  '- **중단 조건:** 기간 답변이 없으면 보류한다.',
                  '##### Goal: 관측 지점 확정',
                  '- **목적:** 비교할 관측 지점을 확정한다.',
                  '- **산출물:** 관측 지점 목록.',
                  '- **의존성:** 지역 범위.',
                  '- **완료 기준:** 지점이 명시되어 있다.',
                  '- **검증:** 지점 대표성을 검토한다.',
                  '- **중단 조건:** 지점 범위가 충돌하면 보류한다.',
                ].join('\n'),
                candidate: true,
              },
              { id: 'paragraph-1', type: 'paragraph', text: '설명' },
            ],
          },
        })),
      } as never,
    );

    const result = await handler.execute(
      new ExtractMissionsCommand({
        documentId: 'weather-plan',
        teamId: 'product',
        projectId: 'weather',
        sourceAnchorIds: ['mission-confirm-scope', 'paragraph-1'],
      }),
    );

    expect(extractMissions).toHaveBeenCalledWith([
      {
        documentId: 'weather-plan',
        anchorId: 'mission-confirm-scope',
        title: '조사 범위 확정',
        teamId: 'product',
        projectId: 'weather',
        workAreaId: 'plan',
        detail: {
          purpose: '사용자 의도를 조사 가능한 범위로 구체화한다.',
          deliverable: '조사 범위표.',
          dependencies: '사용자 답변.',
          completionCriteria: '기간과 지역이 확정되어 있다.',
          validation: '사용자 답변과 대조한다.',
          stopConditions: '필수 답변이 없으면 보류한다.',
        },
        goals: [
          {
            title: '조사 기간 확정',
            detail: {
              purpose: '분석 기간을 확정한다.',
              deliverable: '시작일과 종료일.',
              dependencies: '사용자 답변.',
              completionCriteria: '기간이 명시되어 있다.',
              validation: '요청과 대조한다.',
              stopConditions: '기간 답변이 없으면 보류한다.',
            },
          },
          {
            title: '관측 지점 확정',
            detail: {
              purpose: '비교할 관측 지점을 확정한다.',
              deliverable: '관측 지점 목록.',
              dependencies: '지역 범위.',
              completionCriteria: '지점이 명시되어 있다.',
              validation: '지점 대표성을 검토한다.',
              stopConditions: '지점 범위가 충돌하면 보류한다.',
            },
          },
        ],
      },
    ]);
    expect(result).toEqual({
      ok: true,
      extracted: ['mission-confirm-scope'],
      skipped: ['paragraph-1'],
    });
    await vi.waitFor(() => expect(writeRecord).toHaveBeenCalled());
  });

  it('adds extracted missions to workspace data and removes their anchors from candidates', async () => {
    const extractedMission = {
      id: 'mission-extracted-abc',
      title: '조사 범위 확정',
      teamId: 'product',
      projectId: 'weather',
      workAreaId: 'plan',
      status: 'pending' as const,
      source: 'doc' as const,
      fromDocId: 'weather-plan',
      goals: [
        {
          id: 'goal-extracted-abc',
          missionId: 'mission-extracted-abc',
          title: '조사 범위 확정',
          order: 0,
          status: 'planned' as const,
          progress: 0,
          suggestedAgentKinds: ['spec'],
          source: 'doc' as const,
          fromDocId: 'weather-plan',
        },
      ],
    };
    const handler = new ReadWorkspaceDataHandler(
      {
        conduct: vi.fn(async () => ({
          revision: 'source-revision',
          source: 'obsidian',
          syncedAt: '2026-10-27T00:00:00.000Z',
          documents: [
            {
              id: 'weather-plan',
              title: 'Weather plan',
              teamId: 'product',
              projectId: 'weather',
              workAreaId: 'plan',
              dueDate: '2026-10-28',
              source: 'obsidian',
              candidateCount: 2,
              candidateAnchorIds: ['mission-confirm-scope', 'mission-collect-weather-evidence'],
              active: false,
            },
          ],
          missions: [],
        })),
      } as never,
      {
        getExtractedMissions: () => [extractedMission],
        getExtractionVersion: () => 1,
        isExtracted: (documentId: string, anchorId: string) =>
          documentId === 'weather-plan' && anchorId === 'mission-confirm-scope',
        getReportId: () => undefined,
        applyToGoals: <T>(goals: T[]) => goals,
      } as never,
    );

    const data = await handler.execute(
      new ReadWorkspaceDataQuery('product', 'weather', ['weather']),
    );

    expect(data.revision).toBe('source-revision:extraction-1');
    expect(data.documents[0]).toMatchObject({
      candidateCount: 1,
      candidateAnchorIds: ['mission-collect-weather-evidence'],
    });
    expect(data.missions).toEqual([extractedMission]);
  });
});
