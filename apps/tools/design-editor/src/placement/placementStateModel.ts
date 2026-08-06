import type {
  NormalizedPoint,
  PlacementCandidate,
  PlacementDecision,
  PlacementDropTarget,
  PlacementIncompatibilityReason,
  PlacementMode,
} from './variantPlacementModel';
import { createPlacementDecision } from './variantPlacementModel';

export type PlacementSession = {
  id: string;
  candidateId: string;
  phase: 'dragging' | 'targeted' | 'dropped' | 'cancelled';
  frozenLayoutContextRevision: number;
  activeTargetId?: string;
  lastDecision?: PlacementDecision;
  cancellationReason?: 'pointer-cancel' | 'escape' | 'reset';
};

export type PlacementSessionUpdate =
  | {
      ok: true;
      session: PlacementSession;
      decision: Extract<PlacementDecision, { accepted: true }>;
    }
  | {
      ok: false;
      session: PlacementSession;
      reason:
        | PlacementIncompatibilityReason
        | 'session-not-dragging'
        | 'candidate-session-mismatch';
    };

export function beginPlacementSession(input: {
  id: string;
  candidateId: string;
  layoutContextRevision: number;
}): PlacementSession {
  if (!input.id.trim()) {
    throw new Error('Placement session id is required.');
  }
  if (!input.candidateId.trim()) {
    throw new Error('Placement candidate id is required.');
  }
  if (!Number.isSafeInteger(input.layoutContextRevision) || input.layoutContextRevision < 0) {
    throw new Error('Placement layout revision must be a non-negative safe integer.');
  }
  return {
    id: input.id,
    candidateId: input.candidateId,
    phase: 'dragging',
    frozenLayoutContextRevision: input.layoutContextRevision,
  };
}

export function targetPlacementSession(input: {
  session: PlacementSession;
  candidate: PlacementCandidate;
  target: PlacementDropTarget;
  currentLayoutContextRevision: number;
  normalizedPoint: NormalizedPoint;
  requestedMode?: PlacementMode;
  anchorTargetId?: string;
  siblingHint?: string;
}): PlacementSessionUpdate {
  if (input.session.phase !== 'dragging' && input.session.phase !== 'targeted') {
    return {
      ok: false,
      session: input.session,
      reason: 'session-not-dragging',
    };
  }
  if (input.session.candidateId !== input.candidate.id) {
    return {
      ok: false,
      session: input.session,
      reason: 'candidate-session-mismatch',
    };
  }

  const decision = createPlacementDecision({
    candidate: input.candidate,
    target: input.target,
    frozenLayoutContextRevision: input.session.frozenLayoutContextRevision,
    currentLayoutContextRevision: input.currentLayoutContextRevision,
    normalizedPoint: input.normalizedPoint,
    requestedMode: input.requestedMode,
    anchorTargetId: input.anchorTargetId,
    siblingHint: input.siblingHint,
  });

  const session: PlacementSession = {
    ...input.session,
    phase: decision.accepted ? 'targeted' : 'dragging',
    activeTargetId: decision.accepted ? input.target.targetId : undefined,
    lastDecision: decision,
  };

  return decision.accepted
    ? { ok: true, session, decision }
    : { ok: false, session, reason: decision.reason };
}

export function commitPlacementSession(session: PlacementSession):
  | {
      ok: true;
      session: PlacementSession;
      decision: Extract<PlacementDecision, { accepted: true }>;
    }
  | { ok: false; session: PlacementSession; reason: 'session-has-no-compatible-target' } {
  if (session.phase !== 'targeted' || !session.lastDecision?.accepted) {
    return { ok: false, session, reason: 'session-has-no-compatible-target' };
  }
  return {
    ok: true,
    session: { ...session, phase: 'dropped' },
    decision: session.lastDecision,
  };
}

export function cancelPlacementSession(
  session: PlacementSession,
  reason: 'pointer-cancel' | 'escape' | 'reset',
): PlacementSession {
  if (session.phase === 'dropped' || session.phase === 'cancelled') return session;
  return {
    ...session,
    phase: 'cancelled',
    activeTargetId: undefined,
    cancellationReason: reason,
  };
}
