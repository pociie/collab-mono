import type {
  DynamicWorkflowMaterializationExpectedOutput,
} from './dynamic-workflow-materialization.js';

export abstract class DynamicWorkflowExpectedOutputModel {
  protected constructor(readonly kind: DynamicWorkflowMaterializationExpectedOutput) {}

  abstract companionInstruction(): string;
}

export class RiskReviewExpectedOutput extends DynamicWorkflowExpectedOutputModel {
  constructor() {
    super('risk_review');
  }

  companionInstruction(): string {
    return '산출물은 리스크 리뷰입니다. 위험, 되돌리기 가능성, 승인 필요 여부, 남은 불확실성을 분명히 나누어 작성하세요.';
  }
}

export class TestPlanExpectedOutput extends DynamicWorkflowExpectedOutputModel {
  constructor() {
    super('test_plan');
  }

  companionInstruction(): string {
    return '산출물은 테스트 계획입니다. 검증 명령, 수동 확인, 회귀 위험, 우선순위를 포함하세요.';
  }
}

export class DesignFeedbackExpectedOutput extends DynamicWorkflowExpectedOutputModel {
  constructor() {
    super('design_feedback');
  }

  companionInstruction(): string {
    return '산출물은 디자인 피드백입니다. UI 일관성, 접근성, 정보 구조, 사용자 흐름 관점으로 작성하세요.';
  }
}

export class ContextRequestExpectedOutput extends DynamicWorkflowExpectedOutputModel {
  constructor() {
    super('context_request');
  }

  companionInstruction(): string {
    return '산출물은 추가 컨텍스트 요청입니다. 필요한 파일, 문서, 이전 실행 결과, 이유를 구체적으로 제안하세요.';
  }
}

export class WorkspaceEditPlanExpectedOutput extends DynamicWorkflowExpectedOutputModel {
  constructor() {
    super('workspace_edit_plan');
  }

  companionInstruction(): string {
    return '산출물은 워크스페이스 수정 계획입니다. 직접 파일을 쓰지 말고 변경 의도, 대상 파일, 검증 기준을 제안하세요.';
  }
}

export class ImplementationPlanExpectedOutput extends DynamicWorkflowExpectedOutputModel {
  constructor() {
    super('implementation_plan');
  }

  companionInstruction(): string {
    return '산출물은 구현 계획입니다. 작업 순서, 변경 범위, 검증 기준, 리스크를 포함하세요.';
  }
}

export class FinalAnswerExpectedOutput extends DynamicWorkflowExpectedOutputModel {
  constructor() {
    super('final_answer');
  }

  companionInstruction(): string {
    return '산출물은 최종 답변입니다. 전달받은 컨텍스트에 근거해 간결하고 검증 가능하게 작성하세요.';
  }
}

export function dynamicWorkflowExpectedOutputOf(
  expectedOutput: DynamicWorkflowMaterializationExpectedOutput | undefined,
): DynamicWorkflowExpectedOutputModel {
  switch (expectedOutput) {
    case 'risk_review':
      return new RiskReviewExpectedOutput();
    case 'test_plan':
      return new TestPlanExpectedOutput();
    case 'design_feedback':
      return new DesignFeedbackExpectedOutput();
    case 'context_request':
      return new ContextRequestExpectedOutput();
    case 'workspace_edit_plan':
      return new WorkspaceEditPlanExpectedOutput();
    case 'implementation_plan':
      return new ImplementationPlanExpectedOutput();
    case 'final_answer':
    case undefined:
      return new FinalAnswerExpectedOutput();
  }
}
