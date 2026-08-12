import { WorkHistoryInvariantError, type WorkHistoryClassification } from './work-history-event.js';

export const EXTERNAL_CHANGE_RECOVERY_GRAPH_SCHEMA_VERSION =
  'collab-external-change-recovery-graph/v1' as const;

export type ExternalChangeRecoveryCheckpointRole =
  | 'pre_change'
  | 'pre_recovery'
  | 'accepted_target';

export type ExternalChangeRecoveryReceiptRole =
  | 'operation'
  | 'final_validation'
  | 'settlement'
  | 'generation_gc'
  | 'rollback_selection';

export interface ExternalChangeRevisionRef {
  readonly objectiveRef: string;
  readonly objectiveRevision: number;
  readonly planRef: string;
  readonly planRevision: number;
  readonly revisionDigest: string;
}

export interface AcceptedMaterialChangeDecisionRef {
  readonly impactReviewRef: string;
  readonly impactPacketDigest: string;
  readonly decisionRef: string;
  readonly decisionDigest: string;
  readonly decision: 'approve_pause_and_replan' | 'approve_owner_transfer';
  readonly authorityRef: string;
}

export interface ExternalChangeCheckpointRef {
  readonly role: ExternalChangeRecoveryCheckpointRole;
  readonly checkpointRef: string;
  readonly stateDigest: string;
}

export interface ExternalChangeRepositoryIdentity {
  readonly repositoryRef: string;
  readonly commitRef: string;
  readonly treeRef: string;
  readonly worktreeRef: string;
  readonly selectedBaseRef: string;
  readonly integrationTargetRef: string;
}

export interface ExternalChangeAssignmentDisposition {
  readonly disposition: 'affected' | 'preserved';
  readonly priorAssignmentRef: string;
  readonly nextAssignmentRef?: string;
  readonly contributionRefs: readonly string[];
}

export interface ExternalChangeRecoveryLineage {
  readonly oldRecoveryEpoch: number;
  readonly newRecoveryEpoch: number;
  readonly priorRunRef: string;
  readonly newRunRef: string;
  readonly priorTaskRef: string;
  readonly newTaskRef: string;
  readonly priorDispatchRef: string;
  readonly newDispatchRef: string;
  readonly priorAssignmentRef: string;
  readonly newAssignmentRef: string;
  readonly priorAttemptRef: string;
  readonly newAttemptRef: string;
}

export interface ExternalChangeRecoveryReceiptRef {
  readonly role: ExternalChangeRecoveryReceiptRole;
  readonly receiptRef: string;
  readonly receiptDigest: string;
  readonly outcome: 'committed' | 'passed' | 'settled' | 'eligible' | 'activation_off_selected';
  readonly occurredAt: string;
}

export interface ExternalChangeRecoveryArtifactRef {
  readonly artifactRef: string;
  readonly contentDigest: string;
  readonly classification: WorkHistoryClassification;
  readonly contentMode: 'source_ref' | 'metadata_only';
  readonly sourceRef?: string;
  readonly retentionPolicyRef: string;
  readonly lifecycleState: 'active' | 'expired' | 'legal_hold' | 'superseded';
  readonly expiresAt?: string;
  readonly expiryReceiptRef?: string;
  readonly legalHoldRef?: string;
  readonly supersededByRef?: string;
}

export interface ExternalChangeEvidenceTransition {
  readonly evidenceRef: string;
  readonly transition: 'invalidated' | 'superseded';
  readonly decisionRef: string;
  readonly replacementRef?: string;
}

export interface ExternalChangeRecoveryGraphSnapshot {
  readonly schemaVersion: typeof EXTERNAL_CHANGE_RECOVERY_GRAPH_SCHEMA_VERSION;
  readonly graphId: string;
  readonly sessionRef: string;
  readonly sliceRef: string;
  readonly priorRevision: ExternalChangeRevisionRef;
  readonly nextRevision: ExternalChangeRevisionRef;
  readonly acceptedDecision: AcceptedMaterialChangeDecisionRef;
  readonly checkpoints: readonly ExternalChangeCheckpointRef[];
  readonly repository: ExternalChangeRepositoryIdentity;
  readonly assignments: readonly ExternalChangeAssignmentDisposition[];
  readonly refreshedContextDigest: string;
  readonly recoveryPlanRef: string;
  readonly recoveryPlanDigest: string;
  readonly lineage: ExternalChangeRecoveryLineage;
  readonly receipts: readonly ExternalChangeRecoveryReceiptRef[];
  readonly artifacts: readonly ExternalChangeRecoveryArtifactRef[];
  readonly evidenceTransitions: readonly ExternalChangeEvidenceTransition[];
  readonly createdAt: string;
}

const SHA256 = /^[a-f0-9]{64}$/;
const GIT_OBJECT = /^[a-f0-9]{40,64}$/;
const CHECKPOINT_ROLES = new Set<ExternalChangeRecoveryCheckpointRole>([
  'pre_change',
  'pre_recovery',
  'accepted_target',
]);
const ACCEPTED_DECISIONS = new Set<AcceptedMaterialChangeDecisionRef['decision']>([
  'approve_pause_and_replan',
  'approve_owner_transfer',
]);
const ASSIGNMENT_DISPOSITIONS = new Set<ExternalChangeAssignmentDisposition['disposition']>([
  'affected',
  'preserved',
]);
const ARTIFACT_CLASSIFICATIONS = new Set<WorkHistoryClassification>([
  'internal',
  'restricted',
  'public',
]);
const ARTIFACT_CONTENT_MODES = new Set<ExternalChangeRecoveryArtifactRef['contentMode']>([
  'source_ref',
  'metadata_only',
]);
const ARTIFACT_LIFECYCLE_STATES = new Set<ExternalChangeRecoveryArtifactRef['lifecycleState']>([
  'active',
  'expired',
  'legal_hold',
  'superseded',
]);
const EVIDENCE_TRANSITIONS = new Set<ExternalChangeEvidenceTransition['transition']>([
  'invalidated',
  'superseded',
]);
const RECEIPT_OUTCOME_BY_ROLE: Readonly<
  Record<ExternalChangeRecoveryReceiptRole, ExternalChangeRecoveryReceiptRef['outcome']>
> = {
  operation: 'committed',
  final_validation: 'passed',
  settlement: 'settled',
  generation_gc: 'eligible',
  rollback_selection: 'activation_off_selected',
};

function text(value: string, field: string): void {
  if (!value.trim()) throw new WorkHistoryInvariantError(`${field} must not be empty`);
}

function digest(value: string, field: string): void {
  if (!SHA256.test(value)) {
    throw new WorkHistoryInvariantError(`${field} must be a lowercase SHA-256 digest`);
  }
}

function timestamp(value: string, field: string): void {
  if (!Number.isFinite(Date.parse(value))) {
    throw new WorkHistoryInvariantError(`${field} must be an ISO-compatible timestamp`);
  }
}

function positiveRevision(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new WorkHistoryInvariantError(`${field} must be a positive integer`);
  }
}

function unique(values: readonly string[], field: string): void {
  values.forEach(value => text(value, field));
  if (new Set(values).size !== values.length) {
    throw new WorkHistoryInvariantError(`${field} must not contain duplicates`);
  }
}

function validateRevisionPair(graph: ExternalChangeRecoveryGraphSnapshot): void {
  const { priorRevision, nextRevision } = graph;
  [priorRevision, nextRevision].forEach((revision, index) => {
    const prefix = index === 0 ? 'priorRevision' : 'nextRevision';
    text(revision.objectiveRef, `${prefix}.objectiveRef`);
    text(revision.planRef, `${prefix}.planRef`);
    positiveRevision(revision.objectiveRevision, `${prefix}.objectiveRevision`);
    positiveRevision(revision.planRevision, `${prefix}.planRevision`);
    digest(revision.revisionDigest, `${prefix}.revisionDigest`);
  });
  if (
    priorRevision.objectiveRef !== nextRevision.objectiveRef ||
    nextRevision.objectiveRevision !== priorRevision.objectiveRevision + 1 ||
    nextRevision.planRevision !== priorRevision.planRevision + 1 ||
    priorRevision.planRef === nextRevision.planRef
  ) {
    throw new WorkHistoryInvariantError(
      'objective and plan revisions must form one successor edge',
    );
  }
}

function validateCheckpoints(checkpoints: readonly ExternalChangeCheckpointRef[]): void {
  if (checkpoints.length !== CHECKPOINT_ROLES.size) {
    throw new WorkHistoryInvariantError('checkpoints must contain exactly three role bindings');
  }
  const roles = new Set(checkpoints.map(checkpoint => checkpoint.role));
  if ([...CHECKPOINT_ROLES].some(role => !roles.has(role))) {
    throw new WorkHistoryInvariantError('checkpoints must bind every recovery role exactly once');
  }
  for (const checkpoint of checkpoints) {
    text(checkpoint.checkpointRef, 'checkpoints.checkpointRef');
    digest(checkpoint.stateDigest, 'checkpoints.stateDigest');
  }
  unique(
    checkpoints.map(checkpoint => checkpoint.checkpointRef),
    'checkpoints.checkpointRef',
  );
}

function validateAssignments(assignments: readonly ExternalChangeAssignmentDisposition[]): void {
  if (!assignments.some(item => item.disposition === 'affected')) {
    throw new WorkHistoryInvariantError('assignments must include an affected assignment');
  }
  if (!assignments.some(item => item.disposition === 'preserved')) {
    throw new WorkHistoryInvariantError('assignments must include a preserved assignment');
  }
  for (const assignment of assignments) {
    if (!ASSIGNMENT_DISPOSITIONS.has(assignment.disposition)) {
      throw new WorkHistoryInvariantError('assignment disposition is not supported');
    }
    text(assignment.priorAssignmentRef, 'assignments.priorAssignmentRef');
    if (assignment.nextAssignmentRef) {
      text(assignment.nextAssignmentRef, 'assignments.nextAssignmentRef');
    }
    unique(assignment.contributionRefs, 'assignments.contributionRefs');
  }
  unique(
    assignments.map(assignment => assignment.priorAssignmentRef),
    'assignments.priorAssignmentRef',
  );
}

function validateLineage(lineage: ExternalChangeRecoveryLineage): void {
  if (
    !Number.isSafeInteger(lineage.oldRecoveryEpoch) ||
    lineage.oldRecoveryEpoch < 0 ||
    lineage.newRecoveryEpoch !== lineage.oldRecoveryEpoch + 1
  ) {
    throw new WorkHistoryInvariantError('recovery lineage must advance exactly one epoch');
  }
  const pairs = [
    [lineage.priorRunRef, lineage.newRunRef],
    [lineage.priorTaskRef, lineage.newTaskRef],
    [lineage.priorDispatchRef, lineage.newDispatchRef],
    [lineage.priorAssignmentRef, lineage.newAssignmentRef],
    [lineage.priorAttemptRef, lineage.newAttemptRef],
  ] as const;
  for (const [prior, next] of pairs) {
    text(prior, 'lineage.priorRef');
    text(next, 'lineage.nextRef');
    if (prior === next) throw new WorkHistoryInvariantError('lineage successor refs must be fresh');
  }
}

function validateReceipts(receipts: readonly ExternalChangeRecoveryReceiptRef[]): void {
  const roles = new Set(receipts.map(receipt => receipt.role));
  if (roles.size !== Object.keys(RECEIPT_OUTCOME_BY_ROLE).length) {
    throw new WorkHistoryInvariantError('receipts must contain each required role exactly once');
  }
  for (const [role, outcome] of Object.entries(RECEIPT_OUTCOME_BY_ROLE)) {
    const receipt = receipts.find(item => item.role === role);
    if (!receipt || receipt.outcome !== outcome) {
      throw new WorkHistoryInvariantError(`receipt ${role} must record ${outcome}`);
    }
    text(receipt.receiptRef, 'receipts.receiptRef');
    digest(receipt.receiptDigest, 'receipts.receiptDigest');
    timestamp(receipt.occurredAt, 'receipts.occurredAt');
  }
  unique(
    receipts.map(receipt => receipt.receiptRef),
    'receipts.receiptRef',
  );
}

function validateArtifacts(artifacts: readonly ExternalChangeRecoveryArtifactRef[]): void {
  unique(
    artifacts.map(artifact => artifact.artifactRef),
    'artifacts.artifactRef',
  );
  for (const artifact of artifacts) {
    text(artifact.artifactRef, 'artifacts.artifactRef');
    text(artifact.retentionPolicyRef, 'artifacts.retentionPolicyRef');
    digest(artifact.contentDigest, 'artifacts.contentDigest');
    if (!ARTIFACT_CLASSIFICATIONS.has(artifact.classification)) {
      throw new WorkHistoryInvariantError('artifact classification is not supported');
    }
    if (!ARTIFACT_CONTENT_MODES.has(artifact.contentMode)) {
      throw new WorkHistoryInvariantError('artifact content mode is not supported');
    }
    if (!ARTIFACT_LIFECYCLE_STATES.has(artifact.lifecycleState)) {
      throw new WorkHistoryInvariantError('artifact lifecycle state is not supported');
    }
    if (artifact.classification === 'restricted' && artifact.contentMode !== 'metadata_only') {
      throw new WorkHistoryInvariantError('restricted artifacts must remain metadata-only');
    }
    if (artifact.contentMode === 'source_ref') {
      if (!artifact.sourceRef) {
        throw new WorkHistoryInvariantError('source-ref artifacts require sourceRef');
      }
      text(artifact.sourceRef, 'artifacts.sourceRef');
    }
    if (artifact.lifecycleState === 'expired') {
      if (!artifact.expiresAt || !artifact.expiryReceiptRef) {
        throw new WorkHistoryInvariantError('expired artifacts require expiry metadata');
      }
      timestamp(artifact.expiresAt, 'artifacts.expiresAt');
      text(artifact.expiryReceiptRef, 'artifacts.expiryReceiptRef');
    }
    if (artifact.lifecycleState === 'legal_hold' && !artifact.legalHoldRef) {
      throw new WorkHistoryInvariantError('legal-hold artifacts require legalHoldRef');
    }
    if (artifact.lifecycleState === 'superseded' && !artifact.supersededByRef) {
      throw new WorkHistoryInvariantError('superseded artifacts require supersededByRef');
    }
  }
}

function validateEvidenceTransitions(
  transitions: readonly ExternalChangeEvidenceTransition[],
): void {
  if (!transitions.some(item => item.transition === 'invalidated')) {
    throw new WorkHistoryInvariantError('evidence transitions must include invalidation');
  }
  if (!transitions.some(item => item.transition === 'superseded')) {
    throw new WorkHistoryInvariantError('evidence transitions must include supersession');
  }
  unique(
    transitions.map(item => item.evidenceRef),
    'evidenceTransitions.evidenceRef',
  );
  for (const transition of transitions) {
    if (!EVIDENCE_TRANSITIONS.has(transition.transition)) {
      throw new WorkHistoryInvariantError('evidence transition is not supported');
    }
    text(transition.evidenceRef, 'evidenceTransitions.evidenceRef');
    text(transition.decisionRef, 'evidenceTransitions.decisionRef');
    if (transition.transition === 'superseded' && !transition.replacementRef) {
      throw new WorkHistoryInvariantError('superseded evidence requires replacementRef');
    }
  }
}

export function validateExternalChangeRecoveryGraph(
  graph: ExternalChangeRecoveryGraphSnapshot,
): ExternalChangeRecoveryGraphSnapshot {
  if (graph.schemaVersion !== EXTERNAL_CHANGE_RECOVERY_GRAPH_SCHEMA_VERSION) {
    throw new WorkHistoryInvariantError('external change recovery graph schema is not supported');
  }
  text(graph.graphId, 'graphId');
  text(graph.sessionRef, 'sessionRef');
  text(graph.sliceRef, 'sliceRef');
  text(graph.recoveryPlanRef, 'recoveryPlanRef');
  digest(graph.refreshedContextDigest, 'refreshedContextDigest');
  digest(graph.recoveryPlanDigest, 'recoveryPlanDigest');
  timestamp(graph.createdAt, 'createdAt');
  validateRevisionPair(graph);

  const decision = graph.acceptedDecision;
  text(decision.impactReviewRef, 'acceptedDecision.impactReviewRef');
  text(decision.decisionRef, 'acceptedDecision.decisionRef');
  text(decision.authorityRef, 'acceptedDecision.authorityRef');
  digest(decision.impactPacketDigest, 'acceptedDecision.impactPacketDigest');
  digest(decision.decisionDigest, 'acceptedDecision.decisionDigest');
  if (!ACCEPTED_DECISIONS.has(decision.decision)) {
    throw new WorkHistoryInvariantError('accepted material-change decision is not supported');
  }

  const repository = graph.repository;
  text(repository.repositoryRef, 'repository.repositoryRef');
  text(repository.worktreeRef, 'repository.worktreeRef');
  text(repository.selectedBaseRef, 'repository.selectedBaseRef');
  text(repository.integrationTargetRef, 'repository.integrationTargetRef');
  if (!GIT_OBJECT.test(repository.commitRef) || !GIT_OBJECT.test(repository.treeRef)) {
    throw new WorkHistoryInvariantError('repository commit and tree refs must be full Git ids');
  }

  validateCheckpoints(graph.checkpoints);
  validateAssignments(graph.assignments);
  validateLineage(graph.lineage);
  validateReceipts(graph.receipts);
  validateArtifacts(graph.artifacts);
  validateEvidenceTransitions(graph.evidenceTransitions);
  return graph;
}
