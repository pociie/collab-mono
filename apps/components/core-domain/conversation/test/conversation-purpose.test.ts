import { describe, expect, it } from 'vitest';
import {
  ConversationPurposeAssessment,
  decideConversationPurpose,
} from '../domain/input/conversation-purpose.js';
import { analyzeInstructionSignals, classifyInstructionIntent } from '../domain/input/index.js';
import type { InstructionIntent } from '../domain/input/instruction-intent.js';

function decision(content: string, taskRefId?: string) {
  const signalProfile = analyzeInstructionSignals(content);
  return decideConversationPurpose({
    intent: classifyInstructionIntent(content),
    signalProfile,
    continuationSignal: signalProfile.continuationSignal,
    requestRefId: 'request-1',
    taskRefId,
  });
}

function decisionWithIntentKind(content: string, kind: InstructionIntent['kind']) {
  const signalProfile = analyzeInstructionSignals(content);
  const intent = {
    ...classifyInstructionIntent(content),
    kind,
  } as InstructionIntent;
  return decideConversationPurpose({
    intent,
    signalProfile,
    continuationSignal: signalProfile.continuationSignal,
    requestRefId: 'request-intent-boundary',
  });
}

describe('ConversationPurposeAssessment', () => {
  it.each([
    ['이 구조가 어떤 의미인지 설명해줘', 'communication', undefined],
    ['README 문서를 수정해줘', 'task', undefined],
    ['계획에 따라 각 작업을 완료한 뒤 다음 작업을 진행해줘', 'loop', undefined],
    ['현재 작업 상태를 알려줘', 'workflow_control', 'inspect_status'],
    ['승인할게', 'workflow_control', 'approve'],
    ['거부해줘', 'workflow_control', 'reject'],
    ['현재 실행을 중단해줘', 'workflow_control', 'cancel'],
    ['실패한 작업을 복구하고 재시도해줘', 'workflow_control', 'recover'],
    ['이전 작업을 이어서 진행해줘', 'workflow_control', 'resume'],
  ] as const)('classifies %s without runtime decisions', (content, purpose, control) => {
    expect(decision(content)).toMatchObject({ purpose, control });
  });

  it.each([
    ['동의 여부를 확인하는 작업이 무엇인지 설명해줘', 'communication'],
    ['approve 버튼을 구현해줘', 'task'],
    ['승인 문구를 화면에 구현해줘', 'task'],
    ['yes 라벨을 화면에 추가해줘', 'task'],
    ['거절 정책을 설명해줘', 'communication'],
    ['취소 버튼을 구현해줘', 'task'],
    ['status 화면을 구현해줘', 'task'],
    ['retry 동작을 문서화해줘', 'task'],
    ['continue 문을 구현해줘', 'task'],
    ['계획대로 작업이 진행되는 구조를 설명해줘', 'communication'],
  ] as const)('keeps mentioned control or loop language conservative: %s', (content, purpose) => {
    expect(decision(content)).toMatchObject({
      purpose,
      control: undefined,
      evidence: expect.arrayContaining(['purpose_guard:meta_or_artifact']),
    });
  });

  it.each([
    ['승인할게', 'approve'],
    ['거절합니다', 'reject'],
    ['현재 작업을 취소해줘', 'cancel'],
    ['현재 작업 상태를 알려줘', 'inspect_status'],
    ['실패한 작업을 재시도해줘', 'recover'],
    ['이전 작업을 이어서 진행해줘', 'resume'],
  ] as const)('retains direct workflow control acts: %s', (content, control) => {
    expect(decision(content)).toMatchObject({ purpose: 'workflow_control', control });
  });

  it.each([
    ['yes: strict unavailable 권한 계약과 carrier 구현 시작', 'approve'],
    ['no: 현재 PASS-STOP 유지', 'reject'],
    ['yes: 명시된 Track A 공개 계약·A4 구현 진행', 'approve'],
    ['승인합니다. 다음 작업을 진행해주세요', 'approve'],
    ['거절합니다. PASS-STOP을 유지해줘', 'reject'],
    ['승인할게. 이후 작업을 이어서 진행해줘', 'approve'],
    ['이어서 작업을 진행해줘', 'resume'],
    ['이어서 진행해줘', 'resume'],
  ] as const)('preserves harness decision and continuation forms: %s', (content, control) => {
    expect(decision(content)).toMatchObject({ purpose: 'workflow_control', control });
  });

  it.each([
    ['yes: UI 화면 구현 진행', 'approve'],
    ['승인합니다. approve 버튼을 구현해주세요', 'approve'],
    ['no: reject 정책 문서화 중단', 'reject'],
    ['거절합니다. reject 화면을 수정하지 마세요', 'reject'],
  ] as const)('preserves an explicit decision over its artifact scope: %s', (content, control) => {
    expect(decision(content)).toMatchObject({
      purpose: 'workflow_control',
      control,
      evidence: expect.not.arrayContaining(['purpose_guard:meta_or_artifact']),
    });
  });

  it('retains an imperative planned-loop request', () => {
    expect(decision('계획대로 작업을 진행해줘')).toMatchObject({
      purpose: 'loop',
      control: undefined,
      evidence: expect.arrayContaining(['purpose_rule:planned_execution']),
    });
  });

  it('keeps agent configuration as a bounded task rather than workflow control', () => {
    expect(
      decisionWithIntentKind('에이전트 설정을 변경해줘', 'agent_configuration_requested'),
    ).toMatchObject({
      purpose: 'task',
      control: undefined,
    });
  });

  it('does not elevate confirmation intent without an actual approve or reject act', () => {
    expect(
      decisionWithIntentKind('승인 여부가 필요한지 설명해줘', 'confirmation_requested'),
    ).toMatchObject({
      purpose: 'communication',
      control: undefined,
    });
  });

  it('keeps agent-configuration explanation as communication despite the intent label', () => {
    expect(
      decisionWithIntentKind('에이전트 설정이 무엇인지 설명해줘', 'agent_configuration_requested'),
    ).toMatchObject({
      purpose: 'communication',
      control: undefined,
    });
  });

  it('records value-free evidence and optional task correlation', () => {
    expect(decision('계획대로 작업을 진행해줘', 'task-1')).toEqual({
      purpose: 'loop',
      confidence: expect.any(Number),
      evidence: expect.arrayContaining(['purpose:loop', 'purpose_rule:planned_execution']),
      requestRefId: 'request-1',
      taskRefId: 'task-1',
      control: undefined,
    });
  });

  it('returns a frozen decision and evidence collection', () => {
    const purposeDecision = decision('README 문서를 수정해줘');

    expect(Object.isFrozen(purposeDecision)).toBe(true);
    expect(Object.isFrozen(purposeDecision.evidence)).toBe(true);
    expect(() => (purposeDecision.evidence as string[]).push('model:strong')).toThrow();
  });

  it('does not expose runtime selection or authority fields', () => {
    const purposeDecision = ConversationPurposeAssessment.from({
      intent: classifyInstructionIntent('React 화면을 구현해줘'),
      signalProfile: analyzeInstructionSignals('React 화면을 구현해줘'),
      continuationSignal: analyzeInstructionSignals('React 화면을 구현해줘').continuationSignal,
      requestRefId: 'request-runtime-boundary',
    }).toDecision();

    expect(Object.keys(purposeDecision)).toEqual([
      'purpose',
      'confidence',
      'evidence',
      'requestRefId',
      'taskRefId',
      'control',
    ]);
    expect(purposeDecision).not.toHaveProperty('model');
    expect(purposeDecision).not.toHaveProperty('topology');
    expect(purposeDecision).not.toHaveProperty('agent');
    expect(purposeDecision).not.toHaveProperty('toolPolicy');
    expect(purposeDecision).not.toHaveProperty('workspacePath');
    expect(purposeDecision).not.toHaveProperty('authority');
  });
});
