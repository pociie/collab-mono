import type { ExecutionPolicy, SessionWait } from '../../../../domain/workflow-declaration/execution-policy.js';
import type { AgentRuntimeContext } from './types.js';

const SESSION_WAIT_MS: Record<SessionWait, number | null> = {
  '30m':      30 * 60 * 1000,
  '1h':       60 * 60 * 1000,
  '4h':   4 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  'unlimited': null,
};

export type PolicyViolation =
  | { kind: 'max_coordination' }
  | { kind: 'max_session_wait' };

// 현재 런타임 컨텍스트가 ExecutionPolicy를 위반하는지 검사한다
export const checkPolicy = (
  ctx: AgentRuntimeContext,
  policy: ExecutionPolicy,
): PolicyViolation | null => {
  const maxCoord = policy.maxCoordination === 'unlimited' ? Infinity : policy.maxCoordination;
  if (ctx.coordinationCount >= maxCoord) {
    return { kind: 'max_coordination' };
  }

  const maxWaitMs = SESSION_WAIT_MS[policy.maxSessionWait];
  if (maxWaitMs !== null) {
    const elapsed = Date.now() - ctx.sessionStartedAt.getTime();
    if (elapsed >= maxWaitMs) {
      return { kind: 'max_session_wait' };
    }
  }

  return null;
};

export const incrementCoordination = (ctx: AgentRuntimeContext): AgentRuntimeContext =>
  ({ ...ctx, coordinationCount: ctx.coordinationCount + 1 });
