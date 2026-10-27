import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MissionReportGoalDetails } from './mission-report-goal-details.js';

describe('MissionReportGoalDetails', () => {
  it('renders all extracted Goal fields as distinct report rows', () => {
    const html = renderToStaticMarkup(
      <MissionReportGoalDetails
        title="공식 기상 자료 수집"
        description={[
          '목적: 확정된 범위의 근거를 수집한다.',
          '산출물: 출처와 시각을 포함한 근거표.',
          '의존성: 조사 범위 확정.',
          '완료 기준: 각 항목에 근거가 연결되어 있다.',
          '검증: 단위와 최신성을 확인한다.',
          '중단 조건: 공식 출처에 접근할 수 없으면 보류한다.',
        ].join('\n\n')}
      />,
    );

    expect(html).toContain('aria-label="공식 기상 자료 수집 상세"');
    for (const text of [
      '목적',
      '확정된 범위의 근거를 수집한다.',
      '산출물',
      '출처와 시각을 포함한 근거표.',
      '의존성',
      '조사 범위 확정.',
      '완료 기준',
      '각 항목에 근거가 연결되어 있다.',
      '검증',
      '단위와 최신성을 확인한다.',
      '중단 조건',
      '공식 출처에 접근할 수 없으면 보류한다.',
    ]) {
      expect(html).toContain(text);
    }
  });
});
