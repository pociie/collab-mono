import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ReasoningTimelineItem } from './ReasoningTimelineItem';

describe('ReasoningTimelineItem', () => {
  it('presents model reasoning as completed chat-aligned steps', () => {
    const html = renderToStaticMarkup(
      <ReasoningTimelineItem
        text={'누락된 범위와 확인 항목을 정리합니다.\n\n분석 범위 초안을 정리합니다.'}
        active={false}
        label="모델 추론"
        executionSteps={[
          {
            id: 'trace-route',
            label: '라우팅 결정',
            detail: '라우팅 모드: communication · 모델 응답',
            status: 'success',
            timestamp: 1,
          },
          {
            id: 'trace-model',
            label: '모델 실행',
            detail: '선택한 모델이 응답 생성을 시작했습니다.',
            status: 'running',
            timestamp: 2,
          },
        ]}
      />,
    );

    expect(html).toContain('data-kind="reasoning"');
    expect(html).toContain('data-state="completed"');
    expect(html).toContain('모델 추론');
    expect(html).toContain('완료');
    expect(html).toContain('누락된 범위와 확인 항목을 정리합니다.');
    expect(html).toContain('분석 범위 초안을 정리합니다.');
    expect(html).toContain('실제 실행 경로');
    expect(html).toContain('/chat runtime stream');
    expect(html).toContain('라우팅 모드: communication · 모델 응답');
  });

  it('distinguishes an active ordered execution route', () => {
    const html = renderToStaticMarkup(
      <ReasoningTimelineItem
        text={'컨텍스트를 확인합니다.\n실행 경계를 검증합니다.'}
        active
        label="실행 경로"
        ordered
      />,
    );

    expect(html).toContain('data-kind="route"');
    expect(html).toContain('data-state="active"');
    expect(html).toContain('진행 중');
    expect(html).toContain('<ol');
    expect(html).toContain('<li>컨텍스트를 확인합니다.');
  });
});
