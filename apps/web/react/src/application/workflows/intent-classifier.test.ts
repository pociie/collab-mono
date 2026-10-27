import { describe, expect, it } from 'vitest';
import { classifyIntent } from './intent-classifier';

describe('classifyIntent', () => {
  it.each(['응. 작업을 진행해줘.', '이 미션을 실행해 주세요.', 'goal 작업을 재개해줘'])(
    'classifies an explicit mission execution instruction: %s',
    text => {
      expect(classifyIntent(text)).toEqual({ kind: 'mission_execute', confidence: 'high' });
    },
  );

  it('keeps a mission status question on the status route', () => {
    expect(classifyIntent('현재 미션 진행 상태를 알려줘')).toEqual({
      kind: 'status_query',
      confidence: 'high',
    });
  });
});
