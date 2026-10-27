import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MissionContextLoadingPanel } from './MissionContextPanel';

describe('MissionContextLoadingPanel', () => {
  it('shows the submitted mission and goals before the AI workflow response arrives', () => {
    const html = renderToStaticMarkup(
      <MissionContextLoadingPanel
        mission={{
          id: 'mission-1',
          title: '결제 경험 개선',
          teamId: 'team-1',
          projectId: 'project-1',
          status: 'active',
          source: 'manual',
          detail: {
            purpose: '실패 없는 결제 경험을 만든다.',
            deliverable: '검증된 결제 흐름',
          },
          goals: [
            {
              id: 'goal-1',
              missionId: 'mission-1',
              title: '결제 규칙 정의',
              order: 1,
              status: 'planned',
              progress: 0,
              suggestedAgentKinds: ['back'],
              detail: { purpose: '실패와 재시도 규칙을 고정한다.' },
            },
          ],
        }}
      />,
    );

    expect(html).toContain('MISSION CONTEXT');
    expect(html).toContain('결제 경험 개선');
    expect(html).toContain('검증된 결제 흐름');
    expect(html).toContain('결제 규칙 정의');
    expect(html).toContain('Agent·Architecture·Swarm 분석 대기');
    expect(html).toContain('AI 워크플로 분석 중');
    expect(html).not.toContain('mission-orchestrator');
  });
});
