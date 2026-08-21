export const lifecycleStages = [
  'process_started',
  'session_reported',
  'protocol_initialized',
  'capabilities_negotiated',
  'agent_ready',
  'input_accepted',
  'task_acknowledged',
  'executing',
  'output_verified',
  'completion_observed',
  'dispatch_closed',
  'evidence_archived',
  'resource_released',
] as const;

export type LifecycleStage = (typeof lifecycleStages)[number];
export type StageResult = 'verified' | 'failed' | 'unknown' | 'not_applicable';
export type QualificationStatus =
  | 'qualified'
  | 'qualified_with_limitations'
  | 'closed_unsuccessful'
  | 'incomplete';

export interface QualificationEvaluation {
  readonly ok: boolean;
  readonly status: QualificationStatus | 'invalid';
  readonly stageCounts: Readonly<Record<StageResult, number>>;
  readonly providerFailureConfirmed: boolean;
  readonly authorityEffect: 'none' | 'invalid';
  readonly issues: readonly string[];
}

const results = new Set<StageResult>(['verified', 'failed', 'unknown', 'not_applicable']);
const statuses = new Set<QualificationStatus>([
  'qualified',
  'qualified_with_limitations',
  'closed_unsuccessful',
  'incomplete',
]);
const failureCategories = new Set([
  'unsupported',
  'degraded',
  'authority_missing',
  'stale_revision',
  'timeout',
  'cancelled',
  'retry_exhausted',
  'invalid_input',
  'invalid_output',
  'external_outcome_unknown',
  'lifecycle_rejected',
  'release_rejected',
  'capability_unproven',
]);
const forbiddenKeys = new Set([
  'credential',
  'credentials',
  'secret',
  'token',
  'promptbody',
  'transcriptbody',
  'privatereasoning',
  'chainofthought',
  'rawoutput',
  'runtimehandle',
  'terminalhandle',
  'sessionid',
]);
const handlePattern = /\b(?:term|ctx|run|task|dispatch|session)_[0-9a-f-]{6,}\b/i;
const secretPattern = /\b(?:sk-[A-Za-z0-9_-]{12,}|gh[opusr]_[A-Za-z0-9]{12,})\b/;
const absolutePathPattern = /^(?:\/Users\/|\/home\/|[A-Za-z]:[\\/]|\\\\)/;
const detailPattern = /^[a-z][a-z0-9_]{2,95}$/;
const dateTimePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const closedObjectIssues = (
  value: unknown,
  pointer: string,
  allowed: readonly string[],
): string[] => {
  if (!isRecord(value)) return [`${pointer} must be an object`];
  const accepted = new Set(allowed);
  return Object.keys(value)
    .filter(key => !accepted.has(key))
    .map(key => `${pointer}.${key} is not allowed`);
};

const privacyIssues = (value: unknown, pointer = '$'): string[] => {
  const issues: string[] = [];
  if (Array.isArray(value)) {
    value.forEach((child, index) => issues.push(...privacyIssues(child, `${pointer}[${index}]`)));
  } else if (isRecord(value)) {
    for (const [key, child] of Object.entries(value)) {
      const normalized = key.toLowerCase().replace(/[^a-z]/g, '');
      if (forbiddenKeys.has(normalized)) issues.push(`forbidden private field: ${pointer}.${key}`);
      issues.push(...privacyIssues(child, `${pointer}.${key}`));
    }
  } else if (typeof value === 'string') {
    if (absolutePathPattern.test(value))
      issues.push(`absolute local path is forbidden: ${pointer}`);
    if (handlePattern.test(value)) issues.push(`runtime handle is forbidden: ${pointer}`);
    if (secretPattern.test(value)) issues.push(`secret-shaped value is forbidden: ${pointer}`);
  }
  return issues;
};

const refArrayIssues = (value: unknown, pointer: string, nonempty = false): string[] => {
  if (!Array.isArray(value) || (nonempty && value.length === 0)) {
    return [`${pointer} must be ${nonempty ? 'a non-empty' : 'an'} array`];
  }
  if (value.some(item => typeof item !== 'string' || item.length === 0 || item.length > 512)) {
    return [`${pointer} entries must be non-empty bounded refs`];
  }
  if (new Set(value).size !== value.length) return [`${pointer} entries must be unique`];
  return [];
};

export const evaluateQualification = (input: unknown): QualificationEvaluation => {
  const issues: string[] = [];
  const value = isRecord(input) ? input : {};
  issues.push(
    ...closedObjectIssues(value, '$', [
      'kind',
      'qualificationId',
      'adapterRef',
      'adapterRevision',
      'targetClass',
      'observedAt',
      'status',
      'requiredStages',
      'stages',
      'stop',
      'rootCause',
      'providerFailureConfirmed',
      'evidencePolicy',
      'fallback',
      'authorityEffect',
    ]),
  );
  if (value.kind !== 'tool-adapter-qualification/v1') {
    issues.push('kind must be tool-adapter-qualification/v1');
  }
  for (const field of ['qualificationId', 'adapterRef', 'targetClass'] as const) {
    if (typeof value[field] !== 'string' || value[field].length === 0) {
      issues.push(`${field} must be a non-empty ref`);
    }
  }
  if (!Number.isInteger(value.adapterRevision) || Number(value.adapterRevision) < 1) {
    issues.push('adapterRevision must be a positive integer');
  }
  if (typeof value.observedAt !== 'string' || !dateTimePattern.test(value.observedAt)) {
    issues.push('observedAt must be a UTC date-time');
  }
  const status = statuses.has(value.status as QualificationStatus)
    ? (value.status as QualificationStatus)
    : 'invalid';
  if (status === 'invalid') issues.push('status must use the closed qualification vocabulary');
  if (value.authorityEffect !== 'none') issues.push('qualification authorityEffect must be none');

  issues.push(...refArrayIssues(value.requiredStages, 'requiredStages', true));
  const required = Array.isArray(value.requiredStages)
    ? new Set(
        value.requiredStages.filter((stage): stage is LifecycleStage =>
          lifecycleStages.includes(stage as LifecycleStage),
        ),
      )
    : new Set<LifecycleStage>();
  if (Array.isArray(value.requiredStages) && required.size !== value.requiredStages.length) {
    issues.push('requiredStages must use unique canonical lifecycle stages');
  }

  const stageEntries = Array.isArray(value.stages) ? value.stages : [];
  if (!Array.isArray(value.stages)) issues.push('stages must be an array');
  const stageResults = new Map<LifecycleStage, StageResult>();
  stageEntries.forEach((entry, index) => {
    issues.push(
      ...closedObjectIssues(entry, `stages[${index}]`, [
        'stage',
        'result',
        'evidenceRefs',
        'failure',
      ]),
    );
    if (!isRecord(entry) || !lifecycleStages.includes(entry.stage as LifecycleStage)) {
      issues.push(`stages[${index}].stage is not canonical`);
      return;
    }
    const stage = entry.stage as LifecycleStage;
    if (stageResults.has(stage)) issues.push('stage entries must be unique');
    if (!results.has(entry.result as StageResult)) {
      issues.push(`stages[${index}].result is not canonical`);
      return;
    }
    const result = entry.result as StageResult;
    stageResults.set(stage, result);
    issues.push(...refArrayIssues(entry.evidenceRefs, `stages[${index}].evidenceRefs`, true));
    if (result === 'failed' || result === 'unknown') {
      if (!isRecord(entry.failure)) {
        issues.push(`${stage} ${result} requires a typed failure`);
      } else {
        issues.push(
          ...closedObjectIssues(entry.failure, `stages[${index}].failure`, [
            'category',
            'detailCode',
          ]),
        );
        if (!failureCategories.has(String(entry.failure.category))) {
          issues.push(`${stage} failure category is not canonical`);
        }
        if (
          typeof entry.failure.detailCode !== 'string' ||
          !detailPattern.test(entry.failure.detailCode)
        ) {
          issues.push(`${stage} failure detailCode is invalid`);
        }
      }
    } else if (entry.failure !== undefined) {
      issues.push(`${stage} ${result} must not contain a failure`);
    }
  });
  if (stageResults.size !== lifecycleStages.length) {
    issues.push('stages must contain every canonical lifecycle stage exactly once');
  }

  const requiredResults = [...required].map(stage => stageResults.get(stage));
  const allRequiredVerified =
    required.size > 0 && requiredResults.every(result => result === 'verified');
  const anyRequiredUnverified = requiredResults.some(result => result !== 'verified');
  const stop = isRecord(value.stop) ? value.stop : {};
  issues.push(...closedObjectIssues(value.stop, 'stop', ['initiatedBy', 'terminal', 'reasonCode']));
  const terminal = typeof stop.terminal === 'boolean' ? stop.terminal : undefined;
  if (
    !['none', 'provider', 'coordinator', 'worker', 'external'].includes(String(stop.initiatedBy))
  ) {
    issues.push('stop.initiatedBy is invalid');
  }
  if (terminal === undefined) issues.push('stop.terminal must be boolean');
  if (typeof stop.reasonCode !== 'string' || stop.reasonCode.length === 0) {
    issues.push('stop.reasonCode must be a non-empty ref');
  }
  if ((status === 'qualified' || status === 'qualified_with_limitations') && !allRequiredVerified) {
    issues.push(`${status} requires every required stage to be verified`);
  }
  if (status === 'closed_unsuccessful' && (terminal !== true || !anyRequiredUnverified)) {
    issues.push('closed_unsuccessful requires a terminal stop and an unverified required stage');
  }
  if (status === 'incomplete' && (allRequiredVerified || terminal === true)) {
    issues.push('incomplete requires unverified evidence and a non-terminal observation');
  }

  const root = isRecord(value.rootCause) ? value.rootCause : {};
  issues.push(...closedObjectIssues(value.rootCause, 'rootCause', ['status', 'owner', 'code']));
  if (!['confirmed', 'suspected', 'unproven'].includes(String(root.status))) {
    issues.push('rootCause.status is invalid');
  }
  if (!['provider', 'coordinator', 'worker', 'external', 'unknown'].includes(String(root.owner))) {
    issues.push('rootCause.owner is invalid');
  }
  if (typeof root.code !== 'string' || root.code.length === 0) {
    issues.push('rootCause.code must be a non-empty ref');
  }
  if (typeof value.providerFailureConfirmed !== 'boolean') {
    issues.push('providerFailureConfirmed must be boolean');
  }
  const providerFailureConfirmed = value.providerFailureConfirmed === true;
  const confirmedProvider = root.status === 'confirmed' && root.owner === 'provider';
  if (providerFailureConfirmed !== confirmedProvider) {
    issues.push('providerFailureConfirmed must exactly match a confirmed provider root cause');
  }
  const evidence = isRecord(value.evidencePolicy) ? value.evidencePolicy : {};
  issues.push(
    ...closedObjectIssues(value.evidencePolicy, 'evidencePolicy', [
      'rawEvidence',
      'portableProjection',
      'archiveResult',
    ]),
  );
  if (evidence.rawEvidence !== 'private_only') issues.push('raw evidence must remain private_only');
  if (evidence.portableProjection !== 'sanitized')
    issues.push('portable projection must be sanitized');
  if (!results.has(evidence.archiveResult as StageResult)) {
    issues.push('evidencePolicy.archiveResult is invalid');
  }
  if (evidence.archiveResult !== stageResults.get('evidence_archived')) {
    issues.push('archiveResult must match the evidence_archived stage');
  }
  const fallback = isRecord(value.fallback) ? value.fallback : {};
  issues.push(...closedObjectIssues(value.fallback, 'fallback', ['selected', 'reasonCodes']));
  issues.push(...refArrayIssues(fallback.reasonCodes, 'fallback.reasonCodes'));
  if (
    !['report_only', 'typed_noop', 'alternate_adapter', 'fail_closed', 'none'].includes(
      String(fallback.selected),
    )
  ) {
    issues.push('fallback.selected is invalid');
  }
  if (
    (status === 'qualified' || status === 'qualified_with_limitations') &&
    !['none', 'report_only'].includes(String(fallback.selected))
  ) {
    issues.push('qualified records cannot select a mutating failure fallback');
  }
  issues.push(...privacyIssues(value));

  const stageCounts: Record<StageResult, number> = {
    failed: 0,
    not_applicable: 0,
    unknown: 0,
    verified: 0,
  };
  for (const result of stageResults.values()) stageCounts[result] += 1;
  return {
    ok: issues.length === 0,
    status,
    stageCounts,
    providerFailureConfirmed,
    authorityEffect: value.authorityEffect === 'none' ? 'none' : 'invalid',
    issues,
  };
};
