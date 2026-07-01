export type ContinuationScopeHint =
  | 'previous_session'
  | 'active_run'
  | 'previous_handoff'
  | 'previous_context'
  | 'unknown';

export interface ContinuationSignal {
  readonly present: boolean;
  readonly phrases: readonly string[];
  readonly scopeHint: ContinuationScopeHint;
  readonly confidence: number;
  readonly shouldRequireStateMatch: boolean;
}

export class Continuation {
  private constructor(
    private readonly content: string,
    private readonly phrases: readonly string[],
  ) {}

  static from(content: string): Continuation {
    const normalized = normalize(content);
    const phrases = CONTINUATION_PHRASES.filter(phrase => normalized.includes(phrase.toLowerCase()));
    return new Continuation(normalized, phrases);
  }

  toSignal(): ContinuationSignal {
    if (this.phrases.length === 0) {
      return {
        present: false,
        phrases: [],
        scopeHint: 'unknown',
        confidence: 0,
        shouldRequireStateMatch: false,
      };
    }

    const scopeHint = this.scopeHint();
    return {
      present: true,
      phrases: this.phrases,
      scopeHint,
      confidence: Math.min(0.92, 0.58 + this.phrases.length * 0.12 + (scopeHint === 'unknown' ? 0 : 0.12)),
      shouldRequireStateMatch: scopeHint !== 'unknown',
    };
  }

  isExplicitWorkflow(): boolean {
    return this.phrases.length > 0 && ACTIVE_RUN_TERMS.some(term => this.content.includes(term.toLowerCase()));
  }

  private scopeHint(): ContinuationScopeHint {
    if (ACTIVE_RUN_TERMS.some(term => this.content.includes(term.toLowerCase()))) return 'active_run';
    if (HANDOFF_TERMS.some(term => this.content.includes(term.toLowerCase()))) return 'previous_handoff';
    if (this.content.includes('이전 세션') || this.content.includes('previous session')) return 'previous_session';
    if (PREVIOUS_CONTEXT_TERMS.some(term => this.content.includes(term.toLowerCase()))) return 'previous_context';
    if (this.content.includes('아까') || this.content.includes('이전 작업')) return 'previous_session';
    return 'unknown';
  }
}

const CONTINUATION_PHRASES = [
  '이어서',
  '계속',
  '재개',
  '이어가기',
  '아까 작업',
  '아까 하던',
  '이전 작업',
  '이전 세션',
  '이전 컨텍스트',
  '이전 맥락',
  'previous session',
  'previous context',
  'continue',
  'resume',
] as const;

const ACTIVE_RUN_TERMS = [
  'run',
  '실행',
  '실행 중',
  '승인 대기',
  'approval',
  'pending approval',
  'workflow',
  '워크플로',
  'subagent',
  'sub-agent',
] as const;

const HANDOFF_TERMS = [
  'handoff',
  '핸드오프',
  '인계',
] as const;

const PREVIOUS_CONTEXT_TERMS = [
  '컨텍스트',
  '맥락',
  '자료',
  'context',
] as const;

export function extractContinuationSignal(content: string): ContinuationSignal {
  return Continuation.from(content).toSignal();
}

export function isExplicitWorkflowContinuation(content: string): boolean {
  return Continuation.from(content).isExplicitWorkflow();
}

function normalize(content: string): string {
  return content.toLowerCase().replace(/\s+/g, ' ').trim();
}
