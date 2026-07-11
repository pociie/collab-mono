import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type A2ARuntimePolicyHardeningDecisionClassification =
  | 'lifecycle_hardening_decision_required'
  | 'policy_evidence_absent';

export interface A2ARuntimePolicyHardeningIntakeConfig {
  readonly cliEvidencePath: string;
  readonly outputPath?: string;
}

export interface A2ARuntimePolicyHardeningObservation {
  readonly observed: boolean;
  readonly interruptionProjectionCount: number;
  readonly interruptionCount: number;
  readonly agentRuntimeInterruptionCount: number;
  readonly rejectedReasonCounts: Record<string, number>;
  readonly collaborationPolicySnapshotObservedCount: number;
  readonly requestedModeCounts: Record<string, number>;
  readonly selectedModeCounts: Record<string, number>;
  readonly a2aEligibilityCounts: Record<string, number>;
  readonly totals: Record<string, number>;
  readonly missingReason?: string;
}

export interface A2ARuntimePolicyHardeningIntakeDraft {
  readonly selectedCandidate: 'a2a_runtime_behavior';
  readonly promotionDecision: 'ask_user_for_decision' | 'reject_or_defer';
  readonly decisionClassification: A2ARuntimePolicyHardeningDecisionClassification;
  readonly selectedArchitecturePattern: 'generator_validator';
  readonly architectureRationale: string;
  readonly ownerModule: 'harness-plan-workflow';
  readonly changedArtifact: string;
  readonly acceptanceScenario: string;
  readonly evidenceSearchPlan: readonly string[];
  readonly perspectiveFindings: readonly string[];
  readonly typescriptHandoffTarget: 'agent-runtime' | 'not_applicable_support_only';
  readonly moduleExecutionFlowBinding: string;
  readonly typescriptTestScope: string;
  readonly localEvidenceRefs: readonly string[];
  readonly rejectedEvidence: readonly string[];
  readonly runtimeImpact: 'none' | 'report_only';
  readonly publicSurfaceImpact: 'none';
  readonly patchEvidencePlan: string;
  readonly testJustification: string;
  readonly validationCommands: readonly string[];
  readonly nonOwnerRules: readonly string[];
  readonly nextPacket: string;
}

export interface A2ARuntimePolicyHardeningIntakeReport {
  readonly kind: 'a2a_runtime_policy_hardening_intake';
  readonly generatedAt: string;
  readonly evidenceRefs: {
    readonly cliEvidencePath: string;
  };
  readonly observation: A2ARuntimePolicyHardeningObservation;
  readonly decisionClassification: A2ARuntimePolicyHardeningDecisionClassification;
  readonly lifecycleControlBoundarySignal: string;
  readonly promotionIntakeDraft: A2ARuntimePolicyHardeningIntakeDraft;
}

export async function createA2ARuntimePolicyHardeningIntakeReport(
  config: A2ARuntimePolicyHardeningIntakeConfig,
): Promise<A2ARuntimePolicyHardeningIntakeReport> {
  const cliEvidencePath = resolve(config.cliEvidencePath);
  const evidence = await readCliEvidence(cliEvidencePath);
  const observation = observeA2APolicyEvidence(evidence);
  const decisionClassification = decisionClassificationForObservation(observation);
  const lifecycleControlBoundarySignal = lifecycleControlBoundarySignalForObservation(
    observation,
    decisionClassification,
  );
  const report: A2ARuntimePolicyHardeningIntakeReport = {
    kind: 'a2a_runtime_policy_hardening_intake',
    generatedAt: new Date().toISOString(),
    evidenceRefs: { cliEvidencePath },
    observation,
    decisionClassification,
    lifecycleControlBoundarySignal,
    promotionIntakeDraft: draftForObservation(
      observation,
      decisionClassification,
      lifecycleControlBoundarySignal,
      cliEvidencePath,
      config.outputPath,
    ),
  };

  if (config.outputPath) {
    await writeFile(resolve(config.outputPath), `${JSON.stringify(report.promotionIntakeDraft, null, 2)}\n`, 'utf8');
  }
  return report;
}

async function readCliEvidence(path: string): Promise<Record<string, unknown>> {
  const parsed = JSON.parse(await readFile(path, 'utf8')) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`CLI evidence file must contain a JSON object: ${path}`);
  }
  return parsed as Record<string, unknown>;
}

function observeA2APolicyEvidence(
  evidence: Record<string, unknown>,
): A2ARuntimePolicyHardeningObservation {
  const summary = objectValue(
    objectValue(evidence['capturedEvidence'])?.['runtimePolicyInterruptionSummary'],
  );
  if (!summary) {
    return emptyObservation('runtimePolicyInterruptionSummary_missing');
  }

  const collaborationSummary = objectValue(summary['collaborationPolicySnapshotSummary']);
  const interruptionProjectionCount = numberValue(summary['interruptionProjectionCount']);
  const interruptionCount = numberValue(summary['interruptionCount']);
  const agentRuntimeInterruptionCount = numberValue(summary['agentRuntimeInterruptionCount']);
  const collaborationPolicySnapshotObservedCount = numberValue(collaborationSummary?.['observedCount']);
  const observed = interruptionProjectionCount > 0
    || interruptionCount > 0
    || agentRuntimeInterruptionCount > 0
    || collaborationPolicySnapshotObservedCount > 0;

  return {
    observed,
    interruptionProjectionCount,
    interruptionCount,
    agentRuntimeInterruptionCount,
    rejectedReasonCounts: mergeNumberRecords(
      summary['rejectedReasonCounts'],
      collaborationSummary?.['rejectedReasonCounts'],
    ),
    collaborationPolicySnapshotObservedCount,
    requestedModeCounts: numberRecord(collaborationSummary?.['requestedModeCounts']),
    selectedModeCounts: numberRecord(collaborationSummary?.['selectedModeCounts']),
    a2aEligibilityCounts: numberRecord(collaborationSummary?.['a2aEligibilityCounts']),
    totals: numberRecord(collaborationSummary?.['totals']),
    missingReason: observed ? undefined : 'runtime_policy_interruption_not_observed',
  };
}

function emptyObservation(missingReason: string): A2ARuntimePolicyHardeningObservation {
  return {
    observed: false,
    interruptionProjectionCount: 0,
    interruptionCount: 0,
    agentRuntimeInterruptionCount: 0,
    rejectedReasonCounts: {},
    collaborationPolicySnapshotObservedCount: 0,
    requestedModeCounts: {},
    selectedModeCounts: {},
    a2aEligibilityCounts: {},
    totals: {},
    missingReason,
  };
}

function draftForObservation(
  observation: A2ARuntimePolicyHardeningObservation,
  decisionClassification: A2ARuntimePolicyHardeningDecisionClassification,
  lifecycleControlBoundarySignal: string,
  cliEvidencePath: string,
  outputPath: string | undefined,
): A2ARuntimePolicyHardeningIntakeDraft {
  const validationCommand = [
    'node apps/components/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js',
    `--cli-evidence ${cliEvidencePath}`,
    ...(outputPath ? [`--output ${resolve(outputPath)}`] : []),
  ].join(' ');
  const observationSignal = a2aPolicyObservationSignal(observation, decisionClassification);

  if (!observation.observed) {
    return {
      selectedCandidate: 'a2a_runtime_behavior',
      promotionDecision: 'reject_or_defer',
      decisionClassification,
      selectedArchitecturePattern: 'generator_validator',
      architectureRationale: 'generator_validator fits because the TypeScript runner checks whether CLI evidence contains runtime policy interruption or report-only collaboration policy material before any A2A hardening question is opened.',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: 'A2A runtime policy evidence selection',
      acceptanceScenario: 'CLI evidence does not show runtime policy interruption or A2A policy snapshot material; lifecycle hardening is deferred.',
      evidenceSearchPlan: [
        `Inspect CLI evidence record: ${cliEvidencePath}`,
        observationSignal,
        lifecycleControlBoundarySignal,
        'Inspect A2A runtime behavior hardening follow-up before opening agent-runtime code.',
      ],
      perspectiveFindings: [
        'runtime_policy_reviewer did not observe A2A runtime policy interruption evidence in CLI summary.',
        `runtime_policy_reviewer recorded ${lifecycleControlBoundarySignal}`,
        'test_scope_reviewer rejects product tests because no A2A policy evidence is present.',
        'synthesis_reviewer defers lifecycle hardening until repeated scenario evidence appears.',
      ],
      typescriptHandoffTarget: 'not_applicable_support_only',
      moduleExecutionFlowBinding: 'collaboration policy snapshot -> gateway interruption projection -> CLI patch evidence summary',
      typescriptTestScope: 'no product test; A2A runtime policy evidence was not observed',
      localEvidenceRefs: [
        cliEvidencePath,
        'resources/plan/harness/a2a-runtime-behavior-hardening-follow-up.md',
      ],
      rejectedEvidence: [
        'Do not promote A2A runtime behavior without runtime policy interruption or collaboration policy evidence.',
        'Do not open runtime A2A behavior without lifecycle, budget, aggregation, stop, rollback, tool boundary, and regression evidence.',
        lifecycleControlBoundarySignal,
        observationSignal,
      ],
      runtimeImpact: 'none',
      publicSurfaceImpact: 'none',
      patchEvidencePlan: 'not_required until repeated local-execution failure evidence appears',
      testJustification: 'No product test is justified because no behavior change or proven A2A hardening target is selected.',
      validationCommands: [validationCommand],
      nonOwnerRules: nonOwnerRules(),
      nextPacket: 'reject or defer A2A lifecycle hardening until runtime policy evidence appears',
    };
  }

  return {
    selectedCandidate: 'a2a_runtime_behavior',
    promotionDecision: 'ask_user_for_decision',
    decisionClassification,
    selectedArchitecturePattern: 'generator_validator',
    architectureRationale: 'generator_validator fits because the TypeScript runner found A2A policy/interruption evidence, but a separate lifecycle hardening decision is still required before agent-runtime behavior can change.',
    ownerModule: 'harness-plan-workflow',
    changedArtifact: 'A2A lifecycle hardening target selection',
    acceptanceScenario: 'CLI evidence shows A2A policy/interruption material; select whether repeated local-execution failure and lifecycle controls justify an agent-runtime hardening proposal.',
      evidenceSearchPlan: [
        `Inspect CLI evidence record: ${cliEvidencePath}`,
        observationSignal,
        lifecycleControlBoundarySignal,
        'Inspect agent-runtime collaboration policy and lifecycle surfaces before selecting a hardening target.',
        'Inspect lifecycle, budget, aggregation, stop condition, rollback, tool boundary, and regression requirements before opening A2A runtime behavior.',
        'Inspect A2A runtime behavior hardening follow-up required evidence before opening product code.',
    ],
    perspectiveFindings: [
      `runtime_policy_reviewer observed ${observation.interruptionCount} interruption item(s) and ${observation.collaborationPolicySnapshotObservedCount} collaboration policy snapshot(s).`,
      observationSignal,
      `runtime_policy_reviewer recorded ${lifecycleControlBoundarySignal}`,
      'module_owner_reviewer keeps any future A2A lifecycle behavior in agent-runtime.',
      'test_scope_reviewer requires focused lifecycle/policy tests only after hardening controls are selected.',
      'synthesis_reviewer asks for repeated failure, role contracts, budget, aggregation, stop condition, rollback, tool boundary, and regression evidence.',
    ],
    typescriptHandoffTarget: 'agent-runtime',
    moduleExecutionFlowBinding: 'collaboration policy snapshot -> gateway interruption projection -> CLI patch evidence summary -> lifecycle hardening decision',
    typescriptTestScope: 'targeted question: choose focused agent-runtime lifecycle/policy tests after selecting hardening controls',
    localEvidenceRefs: [
      cliEvidencePath,
      'resources/plan/harness/a2a-runtime-behavior-hardening-follow-up.md',
      'resources/plan/harness/a2a-runtime-policy-cli-evidence-summary-slice.md',
    ],
    rejectedEvidence: [
      'Do not treat A2A eligibility or interruption evidence as permission to execute A2A.',
      'Do not open runtime A2A behavior without lifecycle, budget, aggregation, stop, rollback, tool boundary, and regression evidence.',
      lifecycleControlBoundarySignal,
    ],
    runtimeImpact: 'report_only',
    publicSurfaceImpact: 'none',
    patchEvidencePlan: 'requires repeated local-execution failure scenario before lifecycle hardening proposal',
    testJustification: 'No product test is justified until the lifecycle hardening controls and changed agent-runtime artifact are selected.',
    validationCommands: [validationCommand],
    nonOwnerRules: nonOwnerRules(),
    nextPacket: 'targeted question for A2A lifecycle hardening decision',
  };
}

function a2aPolicyObservationSignal(
  observation: A2ARuntimePolicyHardeningObservation,
  decisionClassification: A2ARuntimePolicyHardeningDecisionClassification,
): string {
  const missing = observation.missingReason ? `; missingReason=${observation.missingReason}` : '';
  return [
    'A2A policy evidence signal:',
    `observed=${observation.observed};`,
    `decisionClassification=${decisionClassification};`,
    `interruptionProjectionCount=${observation.interruptionProjectionCount};`,
    `interruptionCount=${observation.interruptionCount};`,
    `agentRuntimeInterruptionCount=${observation.agentRuntimeInterruptionCount};`,
    `collaborationPolicySnapshotObservedCount=${observation.collaborationPolicySnapshotObservedCount};`,
    `requestedModes=${recordSummary(observation.requestedModeCounts)};`,
    `selectedModes=${recordSummary(observation.selectedModeCounts)};`,
    `a2aEligibility=${recordSummary(observation.a2aEligibilityCounts)};`,
    `rejectedReasons=${recordSummary(observation.rejectedReasonCounts)};`,
    `totals=${recordSummary(observation.totals)}${missing}`,
  ].join(' ');
}

function lifecycleControlBoundarySignalForObservation(
  observation: A2ARuntimePolicyHardeningObservation,
  decisionClassification: A2ARuntimePolicyHardeningDecisionClassification,
): string {
  if (!observation.observed) {
    return [
      'lifecycleControlBoundary:',
      'not_selected;',
      `decisionClassification=${decisionClassification};`,
      'policyEvidence=absent;',
      'requiredBeforeA2A=lifecycle owner/root,budget controls,aggregation rule,stop condition,rollback path,tool boundary,regression evidence;',
      'fallback=local_phase_execution',
    ].join(' ');
  }
  return [
    'lifecycleControlBoundary:',
    'decision_required;',
    `decisionClassification=${decisionClassification};`,
    'policyEvidence=observed;',
    'requiredBeforeA2A=lifecycle owner/root,budget controls,aggregation rule,stop condition,rollback path,tool boundary,regression evidence;',
    'runtimePermission=not_selected',
  ].join(' ');
}

function decisionClassificationForObservation(
  observation: A2ARuntimePolicyHardeningObservation,
): A2ARuntimePolicyHardeningDecisionClassification {
  return observation.observed
    ? 'lifecycle_hardening_decision_required'
    : 'policy_evidence_absent';
}

function recordSummary(record: Record<string, number>): string {
  const entries = Object.entries(record).sort(([left], [right]) => left.localeCompare(right));
  if (!entries.length) return 'none';
  return entries.map(([key, value]) => `${key}:${value}`).join(',');
}

function nonOwnerRules(): readonly string[] {
  return [
    'conversation must not select runtime A2A execution or concrete runtime agents.',
    'chat-gateway must not execute A2A, widen socket payloads for A2A, or bypass runtime policy.',
    'agent-runtime must not execute A2A unless lifecycle hardening proposal and regression gates are accepted.',
    'support tooling must not treat CLI policy evidence as A2A runtime behavior permission.',
  ];
}

function objectValue(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

function numberRecord(value: unknown): Record<string, number> {
  const record = objectValue(value);
  if (!record) return {};
  return Object.fromEntries(
    Object.entries(record)
      .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1])),
  );
}

function mergeNumberRecords(
  ...values: readonly unknown[]
): Record<string, number> {
  const merged: Record<string, number> = {};
  for (const value of values) {
    for (const [key, count] of Object.entries(numberRecord(value))) {
      merged[key] = (merged[key] ?? 0) + count;
    }
  }
  return merged;
}

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function parseA2ARuntimePolicyHardeningIntakeArgs(
  argv: readonly string[],
): A2ARuntimePolicyHardeningIntakeConfig {
  const options: Record<string, string> = {};
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (!flag?.startsWith('--')) {
      throw new Error(`Unexpected argument: ${flag}`);
    }
    const value = argv[index + 1];
    if (!value || value.startsWith('--')) {
      throw new Error(`Missing value for ${flag}`);
    }
    options[flag] = value;
    index += 1;
  }
  const cliEvidencePath = options['--cli-evidence'];
  if (!cliEvidencePath) throw new Error('--cli-evidence is required.');
  return {
    cliEvidencePath,
    outputPath: options['--output'],
  };
}

export const A2A_RUNTIME_POLICY_HARDENING_INTAKE_USAGE = `Usage:
  node dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js \\
    --cli-evidence <path> \\
    [--output <path>]

Reads chat-gateway CLI harness evidence and writes an a2a_runtime_behavior intake draft.
This command is report-only; it does not execute A2A, select runtime agents, add lifecycle roots, or change public payloads.
`;

async function main(): Promise<void> {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    process.stdout.write(A2A_RUNTIME_POLICY_HARDENING_INTAKE_USAGE);
    return;
  }
  const report = await createA2ARuntimePolicyHardeningIntakeReport(
    parseA2ARuntimePolicyHardeningIntakeArgs(process.argv.slice(2)),
  );
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

const executedPath = process.argv[1] ? resolve(process.argv[1]) : undefined;
if (executedPath === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}
