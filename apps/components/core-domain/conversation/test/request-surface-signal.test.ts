import { describe, expect, it } from 'vitest';
import {
  analyzeRequestSurfaceSignal,
  RequestAuthority,
  RequestSafety,
  RequestSurface,
  RequestTargets,
} from '../domain/input/request-surface-signal.js';
import { Continuation } from '../domain/input/continuation-signal.js';

describe('RequestSurfaceSignal', () => {
  it('exposes request surface as an object while preserving the signal snapshot', () => {
    const content = 'apps/web/react/src/pages/workspace 화면을 수정해줘';

    expect(RequestSurface.from(content).toSignal()).toEqual(analyzeRequestSurfaceSignal(content));
  });

  it('keeps target, authority, and safety reasoning inside request surface objects', () => {
    const normalized = '인증 토큰 설정 문서는 수정하지 말고 승인 후 개선 계획만 제안해줘';
    const targetRefs = ['docs/auth-token.md'];

    expect(RequestTargets.from(normalized, targetRefs).targetType()).toBe('document');
    expect(RequestAuthority.from(normalized).writeAuthority()).toBe('denied');
    expect(RequestSafety.from(normalized).hints()).toContainEqual(expect.objectContaining({
      kind: 'high_risk_action',
    }));
  });

  it('models continuation as an object with workflow scope awareness', () => {
    expect(Continuation.from('승인 대기 중인 run을 재개해줘').toSignal()).toEqual(expect.objectContaining({
      present: true,
      scopeHint: 'active_run',
      shouldRequireStateMatch: true,
    }));
    expect(Continuation.from('승인 대기 중인 run을 재개해줘').isExplicitWorkflow()).toBe(true);
  });

  it('separates write authority, target refs, and safety markers from semantic routing', () => {
    const signal = analyzeRequestSurfaceSignal(
      '코드는 수정하지 말고 README.md 개선 계획만 설명해줘. 인증 토큰 변경은 승인 후 진행해줘.',
    );

    expect(signal.writeAuthority).toBe('denied');
    expect(signal.authorityEvidence.deniesWrite).toBeGreaterThan(0);
    expect(signal.authorityEvidence.authorizesWrite).toBeGreaterThan(0);
    expect(signal.targetRefs).toContain('README.md');
    expect(signal.targetEvidence.hasConcreteTarget).toBe(true);
    expect(signal.targetHints).toContainEqual(expect.objectContaining({
      kind: 'document',
    }));
    expect(signal.safetyEvidence.hasHighRiskAction).toBeGreaterThan(0);
    expect(signal.authorityHints).toContainEqual(expect.objectContaining({
      kind: 'write_denied',
    }));
    expect(signal.safetyHints).toContainEqual(expect.objectContaining({
      kind: 'high_risk_action',
    }));
  });

  it('captures workflow control and continuation as surface-level signals', () => {
    const signal = analyzeRequestSurfaceSignal('승인 대기 중인 run을 재개해줘');

    expect(signal.writeAuthority).toBe('unspecified');
    expect(signal.safetyEvidence.asksForWorkflowManagement).toBeGreaterThan(0);
    expect(signal.continuationSignal).toEqual(expect.objectContaining({
      present: true,
      scopeHint: 'active_run',
    }));
    expect(signal.safetyHints).toContainEqual(expect.objectContaining({
      kind: 'workflow_control',
    }));
  });
});
