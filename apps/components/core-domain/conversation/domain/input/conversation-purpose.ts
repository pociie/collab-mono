import type { ContinuationSignal } from './continuation-signal.js';
import type { InstructionIntent, InstructionSignalProfile } from './instruction-intent.js';

export type ConversationPurpose = 'communication' | 'task' | 'loop' | 'workflow_control';

export type ConversationControlKind =
  | 'approve'
  | 'reject'
  | 'cancel'
  | 'resume'
  | 'recover'
  | 'inspect_status';

export interface ConversationPurposeDecision {
  readonly purpose: ConversationPurpose;
  readonly confidence: number;
  readonly evidence: readonly string[];
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly control?: ConversationControlKind;
}

export interface ConversationPurposeDecisionInput {
  readonly intent: InstructionIntent;
  readonly signalProfile: InstructionSignalProfile;
  readonly continuationSignal: ContinuationSignal;
  readonly requestRefId: string;
  readonly taskRefId?: string;
}

type PurposeRule = {
  readonly id: string;
  readonly patterns: readonly RegExp[];
};

type MetaRequestKind = 'explanation' | 'artifact_task';

const LOOP_RULES: readonly PurposeRule[] = [
  {
    id: 'explicit_loop',
    patterns: [
      /^(?:please\s+)?(?:run|execute)\s+(?:the\s+)?loop[.!]?$/i,
      /루프(?:를|로)?\s*(?:실행|진행|구성)(?:해|해줘|해주세요|하자|합니다)[.!]?$/u,
    ],
  },
  {
    id: 'planned_execution',
    patterns: [
      /계획(?:에 따라|대로).*(?:진행|실행|작업)(?:해|해줘|해주세요|하자|할게|합니다)[.!]?$/u,
      /^(?:please\s+)?(?:follow|execute)\s+(?:the\s+)?plan[.!]?$/i,
    ],
  },
  {
    id: 'bounded_iteration',
    patterns: [
      /(?:완료|통과|해결)될 때까지.*(?:반복|진행|실행|작업).*(?:해|해줘|해주세요|하자|합니다)[.!]?$/u,
      /반복(?:해서|적으로)?.*(?:진행|실행|작업)(?:해|해줘|해주세요|하자|합니다)[.!]?$/u,
      /^(?:please\s+)?(?:repeat|iterate).+until\s+(?:complete|done|pass)[.!]?$/i,
    ],
  },
  {
    id: 'sequenced_work',
    patterns: [
      /단계별로.*(?:진행|실행|작업)(?:해|해줘|해주세요|하자|합니다)[.!]?$/u,
      /각 (?:단계|작업).*(?:완료|이후|다음).*(?:진행|실행)(?:해|해줘|해주세요|하자|합니다)[.!]?$/u,
      /후속 루프.*(?:진행|실행|연결)(?:해|해줘|해주세요|하자|합니다)[.!]?$/u,
    ],
  },
];

const TASK_RULE: PurposeRule = {
  id: 'bounded_task_language',
  patterns: [
    /(?:작성|수정|변경|구현|추가|제거|실행|전환|검증|리뷰|검토|분석|계획|문서화|적용|만들)(?:해|하|해줘|해주세요|해 줘)/u,
    /\b(?:create|write|update|modify|implement|fix|remove|run|test|review|analyze|plan)\b/i,
  ],
};

const EXPLICIT_DECISION_ENVELOPES: readonly {
  readonly control: Extract<ConversationControlKind, 'approve' | 'reject'>;
  readonly patterns: readonly RegExp[];
}[] = [
  {
    control: 'reject',
    patterns: [
      /^no\s*:\s*\S.*$/i,
      /^(?:거부|거절|반대)(?:합니다|할게|할게요|해|해요)[.!]\s*\S.*$/u,
    ],
  },
  {
    control: 'approve',
    patterns: [
      /^yes\s*:\s*\S.*$/i,
      /^(?:승인|동의|수락)(?:합니다|할게|할게요|해|해요)[.!]\s*\S.*$/u,
    ],
  },
];

const CONTROL_RULES: readonly {
  readonly control: ConversationControlKind;
  readonly patterns: readonly RegExp[];
}[] = [
  {
    control: 'cancel',
    patterns: [
      /^(?:현재|지금|이|해당|진행 중인|방금)?\s*(?:작업|실행|런|워크플로(?:우)?)?(?:을|를)?\s*(?:취소|중단|멈춰)(?:해|해줘|해주세요|할게|합니다|줘)?[.!]?$/u,
      /^(?:please\s+)?(?:cancel|stop|abort)(?:\s+the)?(?:\s+current)?(?:\s+(?:task|run|workflow|execution))?[.!]?$/i,
    ],
  },
  {
    control: 'reject',
    patterns: [
      /^no\s*:\s*\S.+$/i,
      /^(?:응[,.]?\s*)?(?:거부|거절|반대)(?:해|할게|할게요|합니다|줘|해줘|해주세요)?[.!]?$/u,
      /(?:거부|거절|반대)(?:해|할게|할게요|합니다|해줘|해주세요)[.!]?$/u,
      /^(?:거부|거절|반대)(?:합니다|할게|할게요|해|해줘|해주세요)[.!]\s*.+$/u,
      /^(?:no|reject|decline)[.!]?$/i,
    ],
  },
  {
    control: 'approve',
    patterns: [
      /^yes\s*:\s*\S.+$/i,
      /^(?:응[,.]?\s*)?(?:승인|동의|수락)(?:해|할게|할게요|합니다|줘|해줘|해주세요|하고.*)?[.!]?$/u,
      /(?:승인|동의|수락)(?:해|할게|할게요|합니다|해줘|해주세요)[.!]?$/u,
      /^(?:승인|동의|수락)(?:합니다|할게|할게요|해|해줘|해주세요)[.!]\s*.+$/u,
      /^(?:yes|approve|accept)[.!]?$/i,
    ],
  },
  {
    control: 'recover',
    patterns: [
      /^(?=.*(?:실패|오류|에러))(?=.*(?:복구|재시도)).*(?:해|해줘|해주세요|할게|합니다)[.!]?$/u,
      /^(?:please\s+)?(?:recover|retry)(?:\s+the)?(?:\s+(?:failed|errored))?(?:\s+(?:task|run|workflow|execution))?[.!]?$/i,
    ],
  },
  {
    control: 'inspect_status',
    patterns: [
      /^(?:현재|지금)\s*(?:작업|실행|런|워크플로(?:우)?)?(?:의|이|가|은|는|을|를)?\s*(?:상태|진행 상황)(?:을|를)?\s*(?:알려|확인|보여)(?:줘|주세요)?[.!]?$/u,
      /^(?:show|check|tell\s+me)(?:\s+the)?(?:\s+current)?(?:\s+(?:task|run|workflow))?\s+status[.!]?$/i,
      /^status[.!]?$/i,
    ],
  },
];

const META_OR_ARTIFACT_SUBJECT =
  /(?:에이전트 설정|버튼|화면|정책|문서|코드|문법|의미|여부|구조|방법|동작|로직|개념|(?:approve|reject|retry|status|continue)\s*문|agent configuration|button|screen|policy|document(?:ation)?|code|statement|syntax|meaning|concept|structure|behavior)/iu;

const META_EXPLANATION_PREDICATE =
  /(?:무엇인지|어떤 (?:의미|작업)인지|설명|분석|알려|정의가 무엇|explain|analyze|what (?:is|does)|describe)/iu;

const META_ARTIFACT_TASK_PREDICATE =
  /(?:구현|작성|문서화|디자인|만들|추가|수정|변경|적용|implement|document|write|design|create|add|update|modify)/iu;

const DIRECT_RESUME_PATTERNS: readonly RegExp[] = [
  /^(?:이전|아까|진행 중인|승인 대기 중인|멈춘)\s*(?:작업|실행|run|workflow)?(?:을|를)?\s*(?:이어서|계속|재개)(?:해서|하고)?\s*(?:진행)?(?:해|해줘|해주세요|하자)?[.!]?$/iu,
  /^(?:계속|재개)(?:해|해줘|해주세요)[.!]?$/u,
  /^(?:이어서|계속|재개)(?:\s+(?:작업|실행|run|workflow)(?:을|를)?)?(?:\s+진행)?(?:해|해줘|해주세요|하자)?[.!]?$/iu,
  /^(?:continue|resume)(?:\s+the)?(?:\s+(?:previous|current|pending))?(?:\s+(?:task|run|workflow|work))?[.!]?$/i,
];

export function decideConversationPurpose(
  input: ConversationPurposeDecisionInput,
): ConversationPurposeDecision {
  return ConversationPurposeAssessment.from(input).toDecision();
}

export class ConversationPurposeAssessment {
  private constructor(private readonly input: ConversationPurposeDecisionInput) {}

  static from(input: ConversationPurposeDecisionInput): ConversationPurposeAssessment {
    return new ConversationPurposeAssessment(input);
  }

  toDecision(): ConversationPurposeDecision {
    const normalized = this.input.signalProfile.normalized;
    const decisionEnvelope = explicitDecisionEnvelope(normalized);
    const metaRequestKind =
      decisionEnvelope === undefined ? classifyMetaRequest(normalized) : undefined;
    const control = decisionEnvelope ?? this.control(normalized, metaRequestKind);
    const loopRule =
      control === undefined && metaRequestKind === undefined
        ? matchingRule(normalized, LOOP_RULES)
        : undefined;
    const purpose = this.purpose(control, loopRule, normalized, metaRequestKind);
    const evidence = Object.freeze(
      this.evidence(purpose, control, loopRule, metaRequestKind !== undefined),
    );
    return Object.freeze({
      purpose,
      confidence: purposeConfidence(purpose, control, loopRule, this.input.intent.confidence),
      evidence,
      requestRefId: this.input.requestRefId,
      taskRefId: this.input.taskRefId,
      control,
    });
  }

  private control(
    normalized: string,
    metaRequestKind: MetaRequestKind | undefined,
  ): ConversationControlKind | undefined {
    if (metaRequestKind !== undefined) return undefined;
    for (const rule of CONTROL_RULES) {
      if (rule.patterns.some(pattern => pattern.test(normalized))) {
        return rule.control;
      }
    }
    if (DIRECT_RESUME_PATTERNS.some(pattern => pattern.test(normalized))) {
      return 'resume';
    }
    return undefined;
  }

  private purpose(
    control: ConversationControlKind | undefined,
    loopRule: PurposeRule | undefined,
    normalized: string,
    metaRequestKind: MetaRequestKind | undefined,
  ): ConversationPurpose {
    if (control !== undefined) return 'workflow_control';
    if (loopRule !== undefined) return 'loop';
    if (metaRequestKind === 'explanation') return 'communication';
    if (metaRequestKind === 'artifact_task') return 'task';
    if (
      isTaskIntent(this.input.intent) ||
      this.input.signalProfile.evidence.hasConcreteTarget ||
      matchesRule(normalized, TASK_RULE)
    ) {
      return 'task';
    }
    return 'communication';
  }

  private evidence(
    purpose: ConversationPurpose,
    control: ConversationControlKind | undefined,
    loopRule: PurposeRule | undefined,
    metaOrArtifactRequest: boolean,
  ): string[] {
    return [
      `intent:${this.input.intent.kind}`,
      `purpose:${purpose}`,
      control === undefined ? undefined : `control:${control}`,
      loopRule === undefined ? undefined : `purpose_rule:${loopRule.id}`,
      metaOrArtifactRequest ? 'purpose_guard:meta_or_artifact' : undefined,
      this.input.continuationSignal.present
        ? `continuation:${this.input.continuationSignal.scopeHint}`
        : undefined,
      this.input.intent.writePermission === 'not_applicable'
        ? undefined
        : `user_write_constraint:${this.input.intent.writePermission}`,
      this.input.intent.targetType === 'unknown'
        ? undefined
        : `target:${this.input.intent.targetType}`,
    ].filter((item): item is string => item !== undefined);
  }
}

function classifyMetaRequest(normalized: string): MetaRequestKind | undefined {
  if (!META_OR_ARTIFACT_SUBJECT.test(normalized)) return undefined;
  if (META_EXPLANATION_PREDICATE.test(normalized)) return 'explanation';
  if (META_ARTIFACT_TASK_PREDICATE.test(normalized)) return 'artifact_task';
  return undefined;
}

function explicitDecisionEnvelope(normalized: string): ConversationControlKind | undefined {
  return EXPLICIT_DECISION_ENVELOPES.find(rule =>
    rule.patterns.some(pattern => pattern.test(normalized)),
  )?.control;
}

function matchingRule(normalized: string, rules: readonly PurposeRule[]): PurposeRule | undefined {
  return rules.find(rule => matchesRule(normalized, rule));
}

function matchesRule(normalized: string, rule: PurposeRule): boolean {
  return rule.patterns.some(pattern => pattern.test(normalized));
}

function isTaskIntent(intent: InstructionIntent): boolean {
  return [
    'workspace_change_requested',
    'context_requested',
    'plan_requested',
    'review_requested',
    'agent_configuration_requested',
    'workflow_management_requested',
  ].includes(intent.kind);
}

function purposeConfidence(
  purpose: ConversationPurpose,
  control: ConversationControlKind | undefined,
  loopRule: PurposeRule | undefined,
  intentConfidence: number,
): number {
  const ruleFloor =
    control !== undefined ? 0.9 : loopRule !== undefined ? 0.84 : purpose === 'task' ? 0.72 : 0.6;
  return Math.min(0.99, Math.max(ruleFloor, intentConfidence));
}
