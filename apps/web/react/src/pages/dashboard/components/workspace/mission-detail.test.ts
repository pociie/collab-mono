import { describe, expect, it } from 'vitest';
import {
  missionDescriptionToDetailSections,
  missionDetailToDescription,
} from './mission-detail.js';

describe('missionDetailToDescription', () => {
  it('projects extracted Mission fields into the editable step description', () => {
    expect(
      missionDetailToDescription({
        purpose: '사용자 의도를 조사 가능한 범위로 구체화한다.',
        deliverable: '조사 범위표.',
        dependencies: '사용자 답변.',
        completionCriteria: '기간과 지역이 확정되어 있다.',
        validation: '사용자 답변과 대조한다.',
        stopConditions: '필수 답변이 없으면 보류한다.',
      }),
    ).toBe(
      [
        '목적: 사용자 의도를 조사 가능한 범위로 구체화한다.',
        '산출물: 조사 범위표.',
        '의존성: 사용자 답변.',
        '완료 기준: 기간과 지역이 확정되어 있다.',
        '검증: 사용자 답변과 대조한다.',
        '중단 조건: 필수 답변이 없으면 보류한다.',
      ].join('\n\n'),
    );
  });

  it('restores every Goal detail field for the mission report UI', () => {
    const description = missionDetailToDescription({
      purpose: '조사 범위를 확정한다.',
      deliverable: '조사 범위표.',
      dependencies: '사용자 답변.',
      completionCriteria: '기간과 지역이 명시되어 있다.',
      validation: '원 요청과 답변을 대조한다.',
      stopConditions: '필수 답변이 없으면 후속 수집을 보류한다.',
    });

    expect(missionDescriptionToDetailSections(description)).toEqual([
      { key: 'purpose', label: '목적', value: '조사 범위를 확정한다.' },
      { key: 'deliverable', label: '산출물', value: '조사 범위표.' },
      { key: 'dependencies', label: '의존성', value: '사용자 답변.' },
      {
        key: 'completionCriteria',
        label: '완료 기준',
        value: '기간과 지역이 명시되어 있다.',
      },
      { key: 'validation', label: '검증', value: '원 요청과 답변을 대조한다.' },
      {
        key: 'stopConditions',
        label: '중단 조건',
        value: '필수 답변이 없으면 후속 수집을 보류한다.',
      },
    ]);
  });

  it('preserves a manually authored Goal description without standard labels', () => {
    expect(missionDescriptionToDetailSections('첫 줄\n둘째 줄')).toEqual([
      { key: 'description', label: '상세 설명', value: '첫 줄\n둘째 줄' },
    ]);
  });
});
