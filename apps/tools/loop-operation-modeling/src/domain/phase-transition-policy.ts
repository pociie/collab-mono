import type { PhaseTransitionCandidate, PhaseTransitionSnapshot } from './phase-topology.js';

export type PhaseGateKind = 'authority' | 'approval' | 'settlement' | 'evidence_freshness';

export type PhaseAdmissionFailure =
  | 'illegal_topology'
  | 'authority_denied'
  | 'approval_missing'
  | 'settlement_incomplete'
  | 'evidence_stale';

const digestPattern = /^sha256:[0-9a-f]{64}$/u;

export class EvidenceRevision {
  readonly value: string;

  constructor(value: string) {
    if (!digestPattern.test(value)) throw new Error(`invalid evidence revision: ${value}`);
    this.value = value;
    Object.freeze(this);
  }
}

export class PhaseGateEvidence {
  readonly kind: PhaseGateKind;
  readonly satisfied: boolean;
  readonly evidenceRevision: EvidenceRevision;
  readonly reason: string;

  constructor(
    kind: PhaseGateKind,
    satisfied: boolean,
    evidenceRevision: EvidenceRevision,
    reason: string,
  ) {
    if (!reason.trim()) throw new Error(`${kind} evidence reason must be non-empty`);
    this.kind = kind;
    this.satisfied = satisfied;
    this.evidenceRevision = evidenceRevision;
    this.reason = reason;
    Object.freeze(this);
  }
}

export interface PhaseGateDecisionSnapshot {
  readonly kind: PhaseGateKind;
  readonly allowed: boolean;
  readonly evidenceRevision: string;
  readonly reason: string;
}

export interface AuthorityPolicy {
  evaluate(evidence: PhaseGateEvidence): PhaseGateDecisionSnapshot;
}

export interface ApprovalPolicy {
  evaluate(evidence: PhaseGateEvidence): PhaseGateDecisionSnapshot;
}

export interface SettlementPolicy {
  evaluate(evidence: PhaseGateEvidence): PhaseGateDecisionSnapshot;
}

export interface EvidenceFreshnessPolicy {
  evaluate(evidence: PhaseGateEvidence): PhaseGateDecisionSnapshot;
}

const explicitDecision = (
  expectedKind: PhaseGateKind,
  evidence: PhaseGateEvidence,
): PhaseGateDecisionSnapshot => {
  if (evidence.kind !== expectedKind) {
    throw new Error(`expected ${expectedKind} evidence, received ${evidence.kind}`);
  }
  return Object.freeze({
    kind: evidence.kind,
    allowed: evidence.satisfied,
    evidenceRevision: evidence.evidenceRevision.value,
    reason: evidence.reason,
  });
};

export class ExplicitAuthorityPolicy implements AuthorityPolicy {
  evaluate(evidence: PhaseGateEvidence): PhaseGateDecisionSnapshot {
    return explicitDecision('authority', evidence);
  }
}

export class ExplicitApprovalPolicy implements ApprovalPolicy {
  evaluate(evidence: PhaseGateEvidence): PhaseGateDecisionSnapshot {
    return explicitDecision('approval', evidence);
  }
}

export class ExplicitSettlementPolicy implements SettlementPolicy {
  evaluate(evidence: PhaseGateEvidence): PhaseGateDecisionSnapshot {
    return explicitDecision('settlement', evidence);
  }
}

export class ExplicitEvidenceFreshnessPolicy implements EvidenceFreshnessPolicy {
  evaluate(evidence: PhaseGateEvidence): PhaseGateDecisionSnapshot {
    return explicitDecision('evidence_freshness', evidence);
  }
}

export interface PhaseTransitionAdmissionSnapshot {
  readonly candidate: PhaseTransitionSnapshot;
  readonly allowed: boolean;
  readonly failures: readonly PhaseAdmissionFailure[];
  readonly gateDecisions: readonly PhaseGateDecisionSnapshot[];
}

export class PhaseTransitionAdmission {
  readonly #snapshot: PhaseTransitionAdmissionSnapshot;

  constructor(snapshot: PhaseTransitionAdmissionSnapshot) {
    if (snapshot.allowed !== (snapshot.failures.length === 0)) {
      throw new Error('phase admission allowed flag must agree with failures');
    }
    this.#snapshot = Object.freeze({
      candidate: Object.freeze({ ...snapshot.candidate }),
      allowed: snapshot.allowed,
      failures: Object.freeze([...snapshot.failures]),
      gateDecisions: Object.freeze(
        snapshot.gateDecisions.map(decision => Object.freeze({ ...decision })),
      ),
    });
    Object.freeze(this);
  }

  get allowed(): boolean {
    return this.#snapshot.allowed;
  }

  snapshot(): PhaseTransitionAdmissionSnapshot {
    return structuredClone(this.#snapshot);
  }
}

export interface PhaseTransitionEvidenceSet {
  readonly authority: PhaseGateEvidence;
  readonly approval: PhaseGateEvidence;
  readonly settlement: PhaseGateEvidence;
  readonly evidenceFreshness: PhaseGateEvidence;
}

export class PhaseTransitionAdmissionPolicy {
  constructor(
    private readonly authorityPolicy: AuthorityPolicy,
    private readonly approvalPolicy: ApprovalPolicy,
    private readonly settlementPolicy: SettlementPolicy,
    private readonly evidenceFreshnessPolicy: EvidenceFreshnessPolicy,
  ) {}

  evaluate(
    candidate: PhaseTransitionCandidate,
    topologicallyAllowed: boolean,
    evidence: PhaseTransitionEvidenceSet,
  ): PhaseTransitionAdmission {
    const decisions = [
      this.authorityPolicy.evaluate(evidence.authority),
      this.approvalPolicy.evaluate(evidence.approval),
      this.settlementPolicy.evaluate(evidence.settlement),
      this.evidenceFreshnessPolicy.evaluate(evidence.evidenceFreshness),
    ];
    const failures: PhaseAdmissionFailure[] = [];
    if (!topologicallyAllowed) failures.push('illegal_topology');
    if (!decisions[0].allowed) failures.push('authority_denied');
    if (!decisions[1].allowed) failures.push('approval_missing');
    if (!decisions[2].allowed) failures.push('settlement_incomplete');
    if (!decisions[3].allowed) failures.push('evidence_stale');
    return new PhaseTransitionAdmission({
      candidate: candidate.snapshot(),
      allowed: failures.length === 0,
      failures,
      gateDecisions: decisions,
    });
  }
}

export const createExplicitPhaseTransitionAdmissionPolicy = (): PhaseTransitionAdmissionPolicy =>
  new PhaseTransitionAdmissionPolicy(
    new ExplicitAuthorityPolicy(),
    new ExplicitApprovalPolicy(),
    new ExplicitSettlementPolicy(),
    new ExplicitEvidenceFreshnessPolicy(),
  );
