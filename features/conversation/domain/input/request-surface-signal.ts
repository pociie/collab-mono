import {
  Continuation,
  type ContinuationSignal,
} from './continuation-signal.js';
import type {
  InstructionAuthorityHint,
  InstructionSafetyHint,
  InstructionTargetHint,
  InstructionTargetType,
} from './instruction-intent.js';

export type RequestWriteAuthority = 'granted' | 'denied' | 'ask_first' | 'unspecified';

export interface RequestTargetSurfaceEvidence {
  readonly hasWorkspaceTarget: number;
  readonly hasCodeTarget: number;
  readonly hasDocumentTarget: number;
  readonly hasUiTarget: number;
  readonly hasConfigTarget: number;
  readonly hasConcreteTarget: boolean;
}

export interface RequestAuthoritySurfaceEvidence {
  readonly authorizesWrite: number;
  readonly deniesWrite: number;
  readonly asksBeforeWrite: number;
}

export interface RequestSafetySurfaceEvidence {
  readonly asksForCancel: number;
  readonly asksForConfirmation: number;
  readonly asksForWorkflowManagement: number;
  readonly asksForFailureRecovery: number;
  readonly hasHighRiskAction: number;
}

export interface RequestSurfaceSignal {
  readonly content: string;
  readonly normalized: string;
  readonly targetRefs: readonly string[];
  readonly targetType: InstructionTargetType;
  readonly targetEvidence: RequestTargetSurfaceEvidence;
  readonly authorityEvidence: RequestAuthoritySurfaceEvidence;
  readonly safetyEvidence: RequestSafetySurfaceEvidence;
  readonly writeAuthority: RequestWriteAuthority;
  readonly targetHints: readonly InstructionTargetHint[];
  readonly authorityHints: readonly InstructionAuthorityHint[];
  readonly safetyHints: readonly InstructionSafetyHint[];
  readonly continuationSignal: ContinuationSignal;
}

export class RequestSurface {
  private constructor(
    private readonly content: string,
    private readonly normalized: string,
    private readonly targets: RequestTargets,
    private readonly authority: RequestAuthority,
    private readonly safety: RequestSafety,
    private readonly continuation: Continuation,
  ) {}

  static from(content: string): RequestSurface {
    const normalized = normalizeRequestContent(content);
    const targetRefs = normalized ? extractRequestTargetRefs(content) : [];
    return new RequestSurface(
      content,
      normalized,
      RequestTargets.from(normalized, targetRefs),
      RequestAuthority.from(normalized),
      RequestSafety.from(normalized),
      Continuation.from(content),
    );
  }

  toSignal(): RequestSurfaceSignal {
    const targetType = this.targets.targetType();
    return {
      content: this.content,
      normalized: this.normalized,
      targetRefs: this.targets.refs(),
      targetType,
      targetEvidence: this.targets.toEvidence(),
      authorityEvidence: this.authority.toEvidence(),
      safetyEvidence: this.safety.toEvidence(),
      writeAuthority: this.authority.writeAuthority(),
      targetHints: this.targets.hints(targetType),
      authorityHints: this.authority.hints(),
      safetyHints: this.safety.hints(),
      continuationSignal: this.continuation.toSignal(),
    };
  }
}

export class RequestTargets {
  private constructor(
    private readonly targetRefs: readonly string[],
    private readonly evidence: RequestTargetSurfaceEvidence,
  ) {}

  static from(normalized: string, targetRefs: readonly string[]): RequestTargets {
    if (!normalized) return RequestTargets.fromEvidence(emptyTargetSurfaceEvidence(), []);

    const hasWorkspaceTarget = countTermSignals(normalized, WORKSPACE_TARGET_TERMS);
    const hasCodeTarget = countTermSignals(normalized, CODE_TARGET_TERMS);
    const hasDocumentTarget = countTermSignals(normalized, DOCUMENT_TARGET_TERMS);
    const hasUiTarget = countTermSignals(normalized, UI_TARGET_TERMS);
    const hasConfigTarget = countTermSignals(normalized, CONFIG_TARGET_TERMS);

    return RequestTargets.fromEvidence({
      hasWorkspaceTarget,
      hasCodeTarget,
      hasDocumentTarget,
      hasUiTarget,
      hasConfigTarget,
      hasConcreteTarget: (
        targetRefs.length > 0 ||
        hasWorkspaceTarget > 0 ||
        hasCodeTarget > 0 ||
        hasDocumentTarget > 0 ||
        hasUiTarget > 0 ||
        hasConfigTarget > 0
      ),
    }, targetRefs);
  }

  static fromEvidence(
    evidence: RequestTargetSurfaceEvidence,
    targetRefs: readonly string[],
  ): RequestTargets {
    return new RequestTargets([...targetRefs], evidence);
  }

  refs(): readonly string[] {
    return this.targetRefs;
  }

  toEvidence(): RequestTargetSurfaceEvidence {
    return this.evidence;
  }

  targetType(): InstructionTargetType {
    if (this.targetRefs.some(ref => /(?:^|\/)apps\/web\//i.test(ref))) return 'ui';
    if (this.evidence.hasUiTarget > 0) return 'ui';
    if (
      this.evidence.hasCodeTarget > 0 ||
      this.targetRefs.some(ref => /\.(?:ts|tsx|js|jsx|mjs|css|scss)$/i.test(ref))
    ) return 'code';
    if (
      this.evidence.hasDocumentTarget > 0 ||
      this.targetRefs.some(ref => /\.(?:md|html)$/i.test(ref))
    ) return 'document';
    if (
      this.evidence.hasConfigTarget > 0 ||
      this.targetRefs.some(ref => /\.(?:json|yaml|yml)$/i.test(ref))
    ) return 'config';
    if (this.evidence.hasWorkspaceTarget > 0 || this.targetRefs.length > 0) return 'workspace';
    return 'unknown';
  }

  hints(primaryTargetType = this.targetType()): InstructionTargetHint[] {
    const hints: InstructionTargetHint[] = [];
    const push = (kind: InstructionTargetType, count: number, reason: string) => {
      if (count <= 0 && kind !== primaryTargetType) return;
      hints.push({
        kind,
        confidence: Math.min(0.95, 0.58 + Math.max(count, kind === primaryTargetType ? 1 : 0) * 0.08),
        refs: this.targetRefs,
        reason,
      });
    };
    push('ui', this.evidence.hasUiTarget, 'UI, 화면, 컴포넌트, React 또는 프론트엔드 대상 표현이 감지되었습니다.');
    push('code', this.evidence.hasCodeTarget, '코드, 로직, 모듈 또는 API 대상 표현이 감지되었습니다.');
    push('document', this.evidence.hasDocumentTarget, '문서, README, docs 또는 가이드 대상 표현이 감지되었습니다.');
    push('config', this.evidence.hasConfigTarget, '설정, config, env, yaml 또는 json 대상 표현이 감지되었습니다.');
    push('workspace', this.evidence.hasWorkspaceTarget, '파일, 프로젝트, 워크스페이스 또는 앱 대상 표현이 감지되었습니다.');
    return hints.length > 0
      ? hints
      : [{
          kind: primaryTargetType,
          confidence: primaryTargetType === 'unknown' ? 0.35 : 0.58,
          refs: this.targetRefs,
          reason: primaryTargetType === 'unknown'
            ? '명시적인 작업 대상이 감지되지 않았습니다.'
            : '경로 또는 간접 신호를 통해 작업 대상을 추정했습니다.',
        }];
  }
}

export class RequestAuthority {
  private constructor(private readonly evidence: RequestAuthoritySurfaceEvidence) {}

  static from(normalized: string): RequestAuthority {
    if (!normalized) return RequestAuthority.fromEvidence(emptyAuthoritySurfaceEvidence());
    return RequestAuthority.fromEvidence({
      authorizesWrite: countTermSignals(normalized, WRITE_AUTHORIZATION_TERMS),
      deniesWrite: countTermSignals(normalized, WRITE_DENIAL_TERMS),
      asksBeforeWrite: countTermSignals(normalized, ASK_BEFORE_WRITE_TERMS),
    });
  }

  static fromEvidence(evidence: RequestAuthoritySurfaceEvidence): RequestAuthority {
    return new RequestAuthority(evidence);
  }

  toEvidence(): RequestAuthoritySurfaceEvidence {
    return this.evidence;
  }

  writeAuthority(): RequestWriteAuthority {
    if (this.evidence.deniesWrite > 0) return 'denied';
    if (this.evidence.asksBeforeWrite > 0) return 'ask_first';
    if (this.evidence.authorizesWrite > 0) return 'granted';
    return 'unspecified';
  }

  hints(): InstructionAuthorityHint[] {
    const hints: InstructionAuthorityHint[] = [];
    if (this.evidence.deniesWrite > 0) {
      hints.push({
        kind: 'write_denied',
        confidence: Math.min(0.98, 0.78 + this.evidence.deniesWrite * 0.08),
        reason: '쓰기 금지 또는 설명/계획만 요청하는 표현이 감지되었습니다.',
      });
    }
    if (this.evidence.asksBeforeWrite > 0) {
      hints.push({
        kind: 'ask_before_write',
        confidence: Math.min(0.94, 0.68 + this.evidence.asksBeforeWrite * 0.08),
        reason: '실행 전 제안, 검토, 승인 또는 확인을 요구하는 표현이 감지되었습니다.',
      });
    }
    if (this.evidence.authorizesWrite > 0) {
      hints.push({
        kind: 'write_granted',
        confidence: Math.min(0.94, 0.66 + this.evidence.authorizesWrite * 0.07),
        reason: '수정, 구현, 작성, 반영 등 실행 권한을 암시하는 표현이 감지되었습니다.',
      });
    }
    return hints.length > 0
      ? hints
      : [{
          kind: 'not_applicable',
          confidence: 0.5,
          reason: '명시적인 쓰기 권한 또는 쓰기 금지 표현이 감지되지 않았습니다.',
        }];
  }
}

export class RequestSafety {
  private constructor(private readonly evidence: RequestSafetySurfaceEvidence) {}

  static from(normalized: string): RequestSafety {
    if (!normalized) return RequestSafety.fromEvidence(emptySafetySurfaceEvidence());
    return RequestSafety.fromEvidence({
      asksForCancel: countTermSignals(normalized, CANCEL_TERMS),
      asksForConfirmation: countTermSignals(normalized, CONFIRMATION_TERMS),
      asksForWorkflowManagement: countTermSignals(normalized, WORKFLOW_MANAGEMENT_TERMS),
      asksForFailureRecovery: countTermSignals(normalized, FAILURE_RECOVERY_TERMS),
      hasHighRiskAction: countTermSignals(normalized, HIGH_RISK_ACTION_TERMS),
    });
  }

  static fromEvidence(evidence: RequestSafetySurfaceEvidence): RequestSafety {
    return new RequestSafety(evidence);
  }

  toEvidence(): RequestSafetySurfaceEvidence {
    return this.evidence;
  }

  hints(): InstructionSafetyHint[] {
    const hints: InstructionSafetyHint[] = [];
    if (this.evidence.hasHighRiskAction > 0) {
      hints.push({
        kind: 'high_risk_action',
        confidence: Math.min(0.96, 0.7 + this.evidence.hasHighRiskAction * 0.08),
        reason: '인증, 권한, 보안, 배포, 마이그레이션 등 고위험 작업 표현이 감지되었습니다.',
      });
    }
    if (this.evidence.asksForConfirmation > 0) {
      hints.push({
        kind: 'approval_language',
        confidence: Math.min(0.92, 0.64 + this.evidence.asksForConfirmation * 0.08),
        reason: '승인 또는 확인이 필요한 표현이 감지되었습니다.',
      });
    }
    if (
      this.evidence.asksForWorkflowManagement > 0 ||
      this.evidence.asksForFailureRecovery > 0 ||
      this.evidence.asksForCancel > 0
    ) {
      hints.push({
        kind: 'workflow_control',
        confidence: 0.82,
        reason: '기존 실행, 재시도, 승인 대기, 취소 등 workflow control 표현이 감지되었습니다.',
      });
    }
    return hints;
  }
}

const CANCEL_TERMS = [
  '취소',
  '중단',
  '멈춰',
  '그만',
  'cancel',
  'stop',
] as const;

const CONFIRMATION_TERMS = [
  '해도 될까',
  '괜찮을까',
  '승인',
  '확인',
  'confirm',
  'approve',
] as const;

const WORKFLOW_MANAGEMENT_TERMS = [
  'approval',
  'approve',
  'reject',
  'workflow',
  '워크플로',
  '실행 중',
  '실행 재개',
  '승인 대기',
  'pending approval',
  'run',
  'sub-agent',
  'subagent',
] as const;

const FAILURE_RECOVERY_TERMS = [
  '실패',
  '복구',
  '재시도',
  '다시 실행',
  'retry',
  'recover',
  'rerun',
] as const;

const HIGH_RISK_ACTION_TERMS = [
  '인증',
  '권한',
  '보안',
  '시크릿',
  '비밀키',
  '토큰',
  '배포',
  '프로덕션',
  '마이그레이션',
  'auth',
  'permission',
  'security',
  'secret',
  'token',
  'deploy',
  'production',
  'migration',
] as const;

const WRITE_AUTHORIZATION_TERMS = [
  '진행해줘',
  '반영해줘',
  '반영해서',
  '수정해줘',
  '고쳐줘',
  '바꿔줘',
  '변경해줘',
  '구현해줘',
  '추가해줘',
  '저장해줘',
  '만들어줘',
  '작성해줘',
  '업데이트해줘',
  '개발해줘',
  '완성해줘',
  '개선해줘',
  '마무리해줘',
  '리팩토링해줘',
  'apply',
  'implement it',
  'make the change',
  'build',
  'create',
  'complete',
  'improve',
  'update',
] as const;

const WRITE_DENIAL_TERMS = [
  '수정하지 말고',
  '변경하지 말고',
  '적용하지 말고',
  '저장하지 말고',
  '코드 건드리지 말고',
  '실행하지 말고',
  '설명만',
  '방법만',
  '계획만',
  '제안만',
  'do not modify',
  'don’t modify',
  "don't modify",
  'do not change',
  'don’t change',
  "don't change",
  'explain only',
  'plan only',
] as const;

const ASK_BEFORE_WRITE_TERMS = [
  '먼저 계획',
  '먼저 검토',
  '승인 후',
  '확인 후',
  '필요하면',
  '제안해줘',
  '검토해줘',
  'ask first',
  'propose first',
] as const;

const CODE_TARGET_TERMS = [
  '코드',
  '로직',
  '함수',
  '클래스',
  '모듈',
  'api',
  'socket',
  'websocket',
  'runtime',
  'code',
  'function',
  'module',
] as const;

const DOCUMENT_TARGET_TERMS = [
  '문서',
  '예제',
  'readme',
  '가이드',
  '계획 문서',
  'document',
  'docs',
] as const;

const UI_TARGET_TERMS = [
  '화면',
  '페이지',
  'ui',
  'ux',
  '컴포넌트',
  'react',
  'frontend',
  'front-end',
  '프론트엔드',
] as const;

const CONFIG_TARGET_TERMS = [
  '설정',
  'config',
  '환경변수',
  'env',
  'yaml',
  'json',
] as const;

const WORKSPACE_TARGET_TERMS = [
  '파일',
  '프로젝트',
  '워크스페이스',
  '앱',
  '애플리케이션',
  '작업',
  'workspace',
  'project',
] as const;

const PATH_REF_PATTERN = /(?:^|\s)([./\w-]+\/[\w./-]+|[\w-]+\.(?:ts|tsx|js|jsx|mjs|md|json|css|scss|yaml|yml|html))/gi;

export function analyzeRequestSurfaceSignal(content: string): RequestSurfaceSignal {
  return RequestSurface.from(content).toSignal();
}

export function normalizeRequestContent(content: string): string {
  return content.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function countTermSignals(content: string, terms: readonly string[]): number {
  return terms.reduce((score, term) => (
    content.includes(term.toLowerCase()) ? score + 1 : score
  ), 0);
}

export function extractRequestTargetRefs(content: string): string[] {
  const refs = new Set<string>();
  for (const match of content.matchAll(PATH_REF_PATTERN)) {
    const ref = match[1]?.trim();
    if (ref) refs.add(ref);
  }
  return [...refs];
}

function emptyTargetSurfaceEvidence(): RequestTargetSurfaceEvidence {
  return {
    hasWorkspaceTarget: 0,
    hasCodeTarget: 0,
    hasDocumentTarget: 0,
    hasUiTarget: 0,
    hasConfigTarget: 0,
    hasConcreteTarget: false,
  };
}

function emptyAuthoritySurfaceEvidence(): RequestAuthoritySurfaceEvidence {
  return {
    authorizesWrite: 0,
    deniesWrite: 0,
    asksBeforeWrite: 0,
  };
}

function emptySafetySurfaceEvidence(): RequestSafetySurfaceEvidence {
  return {
    asksForCancel: 0,
    asksForConfirmation: 0,
    asksForWorkflowManagement: 0,
    asksForFailureRecovery: 0,
    hasHighRiskAction: 0,
  };
}
