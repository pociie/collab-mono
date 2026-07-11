import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type PhaseRequirementPromotionDecisionClassification =
  | 'runtime_output_gap_decision_required'
  | 'phase_requirement_evidence_absent';

export interface PhaseRequirementPromotionIntakeConfig {
  readonly cliEvidencePath: string;
  readonly outputPath?: string;
}

export interface PhaseRequirementPromotionObservation {
  readonly observed: boolean;
  readonly observedCount: number;
  readonly phaseIds: readonly string[];
  readonly decisions: Record<string, number>;
  readonly totals: Record<string, number>;
  readonly missingReason?: string;
}

export interface PhaseRequirementPromotionIntakeDraft {
  readonly selectedCandidate: 'runtime_phase_requirement_consumption';
  readonly promotionDecision: 'ask_user_for_decision' | 'reject_or_defer';
  readonly decisionClassification: PhaseRequirementPromotionDecisionClassification;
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

export interface PhaseRequirementPromotionIntakeReport {
  readonly kind: 'phase_requirement_promotion_intake';
  readonly generatedAt: string;
  readonly evidenceRefs: {
    readonly cliEvidencePath: string;
  };
  readonly observation: PhaseRequirementPromotionObservation;
  readonly decisionClassification: PhaseRequirementPromotionDecisionClassification;
  readonly promotionIntakeDraft: PhaseRequirementPromotionIntakeDraft;
}

export async function createPhaseRequirementPromotionIntakeReport(
  config: PhaseRequirementPromotionIntakeConfig,
): Promise<PhaseRequirementPromotionIntakeReport> {
  const cliEvidencePath = resolve(config.cliEvidencePath);
  const evidence = await readCliEvidence(cliEvidencePath);
  const observation = observePhaseRequirementEvidence(evidence);
  const decisionClassification = decisionClassificationForObservation(observation);
  const report: PhaseRequirementPromotionIntakeReport = {
    kind: 'phase_requirement_promotion_intake',
    generatedAt: new Date().toISOString(),
    evidenceRefs: { cliEvidencePath },
    observation,
    decisionClassification,
    promotionIntakeDraft: draftForObservation(
      observation,
      decisionClassification,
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

function observePhaseRequirementEvidence(
  evidence: Record<string, unknown>,
): PhaseRequirementPromotionObservation {
  const summary = objectValue(
    objectValue(evidence['capturedEvidence'])?.['phaseRequirementTraceSummary'],
  );
  if (!summary) {
    return {
      observed: false,
      observedCount: 0,
      phaseIds: [],
      decisions: {},
      totals: {},
      missingReason: 'phaseRequirementTraceSummary_missing',
    };
  }
  const observedCount = numberValue(summary['observedCount']);
  return {
    observed: observedCount > 0,
    observedCount,
    phaseIds: stringArray(summary['phaseIds']),
    decisions: numberRecord(summary['decisions']),
    totals: numberRecord(summary['totals']),
    missingReason: observedCount > 0 ? undefined : 'phase_requirement_trace_not_observed',
  };
}

function draftForObservation(
  observation: PhaseRequirementPromotionObservation,
  decisionClassification: PhaseRequirementPromotionDecisionClassification,
  cliEvidencePath: string,
  outputPath: string | undefined,
): PhaseRequirementPromotionIntakeDraft {
  const validationCommand = [
    'node apps/components/chat-gateway/dist/adapters/inbound/cli/phase-requirement-promotion-intake.js',
    `--cli-evidence ${cliEvidencePath}`,
    ...(outputPath ? [`--output ${resolve(outputPath)}`] : []),
  ].join(' ');
  const observationSignal = phaseRequirementObservationSignal(observation, decisionClassification);

  if (!observation.observed) {
    return {
      selectedCandidate: 'runtime_phase_requirement_consumption',
      promotionDecision: 'reject_or_defer',
      decisionClassification,
      selectedArchitecturePattern: 'generator_validator',
      architectureRationale: 'generator_validator fits because the TypeScript runner checks whether CLI evidence contains emitted phase requirement trace material before direct runtime consumption is considered.',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: 'phase requirement evidence selection',
      acceptanceScenario: 'CLI evidence does not show phase requirement trace material; direct runtime consumption is deferred.',
      evidenceSearchPlan: [
        `Inspect CLI evidence record: ${cliEvidencePath}`,
        observationSignal,
        'Inspect runtime phase requirement consumption follow-up before opening product code.',
      ],
      perspectiveFindings: [
        'runtime_policy_reviewer did not observe phase requirement trace evidence in CLI summary.',
        'test_scope_reviewer rejects product tests because no phase requirement evidence is present.',
        'synthesis_reviewer defers direct runtime consumption until evidence appears.',
      ],
      typescriptHandoffTarget: 'not_applicable_support_only',
      moduleExecutionFlowBinding: 'runtime preparation -> traceProjection -> CLI patch evidence summary',
      typescriptTestScope: 'no product test; phase requirement trace evidence was not observed',
      localEvidenceRefs: [
        cliEvidencePath,
        'resources/plan/harness/runtime-phase-requirement-consumption-follow-up.md',
      ],
      rejectedEvidence: [
        'Do not promote direct phase requirement consumption without emitted phase requirement trace evidence.',
        observationSignal,
      ],
      runtimeImpact: 'none',
      publicSurfaceImpact: 'none',
      patchEvidencePlan: 'not_required until phase requirement evidence appears',
      testJustification: 'No product test is justified because no behavior change or proven regression is selected.',
      validationCommands: [validationCommand],
      nonOwnerRules: nonOwnerRules(),
      nextPacket: 'reject or defer runtime phase requirement consumption until trace evidence appears',
    };
  }

  return {
    selectedCandidate: 'runtime_phase_requirement_consumption',
    promotionDecision: 'ask_user_for_decision',
    decisionClassification,
    selectedArchitecturePattern: 'generator_validator',
    architectureRationale: 'generator_validator fits because the TypeScript runner found phase requirement trace evidence, but a separate owner decision is still required before report-only material can affect runtime preparation behavior.',
    ownerModule: 'harness-plan-workflow',
    changedArtifact: 'phase requirement runtime behavior target selection',
    acceptanceScenario: 'CLI evidence shows phase requirement trace material; select the runtime output gap before opening a module feature slice.',
    evidenceSearchPlan: [
      `Inspect CLI evidence record: ${cliEvidencePath}`,
      observationSignal,
      'Inspect agent-runtime runtime preparation surfaces before selecting a behavior target.',
      'Inspect runtime phase requirement consumption follow-up required evidence before opening product code.',
    ],
    perspectiveFindings: [
      `runtime_policy_reviewer observed ${observation.observedCount} phase requirement trace item(s).`,
      observationSignal,
      'module_owner_reviewer keeps future direct behavior work in agent-runtime.',
      'test_scope_reviewer requires focused agent-runtime behavior scope after runtime output gap is selected.',
      'synthesis_reviewer asks for output gap, phase material, acceptance scenario, runtime impact, and validation.',
    ],
    typescriptHandoffTarget: 'agent-runtime',
    moduleExecutionFlowBinding: 'runtime preparation -> traceProjection -> CLI patch evidence summary -> runtime output gap decision',
    typescriptTestScope: 'targeted question: choose focused agent-runtime behavior test after selecting runtime output gap',
    localEvidenceRefs: [
      cliEvidencePath,
      'resources/plan/harness/runtime-phase-requirement-consumption-follow-up.md',
      'resources/plan/harness/runtime-phase-requirement-cli-evidence-summary-slice.md',
    ],
    rejectedEvidence: [
      'Do not treat phase requirement trace presence as runtime behavior permission.',
      'Do not make phase requirement decisions block execution without lifecycle hardening evidence.',
    ],
    runtimeImpact: 'report_only',
    publicSurfaceImpact: 'none',
    patchEvidencePlan: 'not_required until behavior target selects patch or feature work',
    testJustification: 'No product test is justified until the runtime output gap and changed TypeScript artifact are selected.',
    validationCommands: [validationCommand],
    nonOwnerRules: nonOwnerRules(),
    nextPacket: 'targeted question for runtime phase requirement consumption behavior target',
  };
}

function phaseRequirementObservationSignal(
  observation: PhaseRequirementPromotionObservation,
  decisionClassification: PhaseRequirementPromotionDecisionClassification,
): string {
  const phases = observation.phaseIds.length ? observation.phaseIds.join(',') : 'none';
  const decisions = recordSummary(observation.decisions);
  const totals = recordSummary(observation.totals);
  const missing = observation.missingReason ? `; missingReason=${observation.missingReason}` : '';
  return `phase requirement evidence signal: observedCount=${observation.observedCount}; decisionClassification=${decisionClassification}; phaseIds=${phases}; decisions=${decisions}; totals=${totals}${missing}`;
}

function decisionClassificationForObservation(
  observation: PhaseRequirementPromotionObservation,
): PhaseRequirementPromotionDecisionClassification {
  return observation.observed
    ? 'runtime_output_gap_decision_required'
    : 'phase_requirement_evidence_absent';
}

function recordSummary(record: Record<string, number>): string {
  const entries = Object.entries(record).sort(([left], [right]) => left.localeCompare(right));
  if (!entries.length) return 'none';
  return entries.map(([key, value]) => `${key}:${value}`).join(',');
}

function nonOwnerRules(): readonly string[] {
  return [
    'chat-gateway must not inject phase requirements into prompt requests, runtime preparation input, or public payloads.',
    'conversation must not construct runtime phase requirement material.',
    'agent-runtime must not turn report-only phase requirement decisions into hard gates without accepted evidence.',
  ];
}

function objectValue(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

function stringArray(value: unknown): readonly string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string').sort()
    : [];
}

function numberRecord(value: unknown): Record<string, number> {
  const record = objectValue(value);
  if (!record) return {};
  return Object.fromEntries(
    Object.entries(record)
      .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1])),
  );
}

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function parsePhaseRequirementPromotionIntakeArgs(
  argv: readonly string[],
): PhaseRequirementPromotionIntakeConfig {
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

export const PHASE_REQUIREMENT_PROMOTION_INTAKE_USAGE = `Usage:
  node dist/adapters/inbound/cli/phase-requirement-promotion-intake.js \\
    --cli-evidence <path> \\
    [--output <path>]

Reads chat-gateway CLI harness evidence and writes a runtime_phase_requirement_consumption intake draft.
This command is report-only; it does not alter runtime preparation, manifests, guardrails, drivers, or public payloads.
`;

async function main(): Promise<void> {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    process.stdout.write(PHASE_REQUIREMENT_PROMOTION_INTAKE_USAGE);
    return;
  }
  const report = await createPhaseRequirementPromotionIntakeReport(
    parsePhaseRequirementPromotionIntakeArgs(process.argv.slice(2)),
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
