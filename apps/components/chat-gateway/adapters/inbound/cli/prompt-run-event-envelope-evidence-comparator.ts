import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  comparePromptRunEventEnvelopeEvidence,
  hasDirectSameRunCaptureProof,
  type PromptRunEventEnvelopeComparison,
  type PromptRunEventEnvelopeDriftClassification,
  type PromptRunEventEnvelopeEvidenceRecord,
} from './prompt-run-event-envelope-parity.js';

export interface PromptRunEventEnvelopeEvidenceComparatorConfig {
  readonly cliEvidencePath: string;
  readonly socketEvidencePath: string;
  readonly outputPath?: string;
  readonly intakeOutputPath?: string;
}

export interface PromptRunEventEnvelopeEvidenceComparisonReport {
  readonly kind: 'prompt_run_event_envelope_evidence_comparison';
  readonly generatedAt: string;
  readonly evidenceRefs: {
    readonly cliEvidencePath: string;
    readonly socketEvidencePath: string;
  };
  readonly status: PromptRunEventEnvelopeComparison['status'];
  readonly classification: PromptRunEventEnvelopeDriftClassification;
  readonly decisionClassification: PromptRunEventEnvelopeDecisionClassification;
  readonly comparedEventCount: number;
  readonly findings: PromptRunEventEnvelopeComparison['findings'];
  readonly nextAction: string;
  readonly replaySourceSignal?: string;
  readonly directDownstreamParityEvidenceSignal?: string;
  readonly expectedBehaviorDecisionGate?: PromptRunEventEnvelopeExpectedBehaviorDecisionGate;
  readonly promotionIntakeHint: PromptRunEventEnvelopePromotionIntakeHint;
  readonly promotionIntakeDraft: PromptRunEventEnvelopePromotionIntakeDraft;
  readonly comparison: PromptRunEventEnvelopeComparison;
}

export type PromptRunEventEnvelopeDecisionClassification =
  | PromptRunEventEnvelopeDriftClassification
  | 'source_bound_replay_decision_required';

export interface PromptRunEventEnvelopeExpectedBehaviorDecisionGate {
  readonly required: true;
  readonly reason: string;
  readonly recommendedDecision: 'defer_product_patch_until_direct_or_repeated_evidence';
  readonly allowedDecisions: readonly [
    'cli_capture_parity',
    'socket_publication_parity',
    'classifier_acceptance',
    'public_contract_gate',
  ];
  readonly nextPacket: string;
}

export interface PromptRunEventEnvelopePromotionIntakeHint {
  readonly selectedCandidate: 'downstream_websocket_parity';
  readonly promotionDecision: 'open_patch_evidence_task' | 'ask_user_for_decision' | 'reject_or_defer';
  readonly ownerModule: 'chat-gateway' | 'harness-plan-workflow';
  readonly changedArtifact: string;
  readonly acceptanceScenario: string;
  readonly localEvidenceRefs: readonly string[];
  readonly validationCommands: readonly string[];
  readonly runtimeImpact: 'none';
  readonly publicSurfaceImpact: 'none' | 'public_contract_gate_required';
  readonly patchEvidencePlan: string;
  readonly nextPacket: string;
  readonly nonOwnerRules: readonly string[];
}

export interface PromptRunEventEnvelopePromotionIntakeDraft extends PromptRunEventEnvelopePromotionIntakeHint {
  readonly selectedArchitecturePattern: 'fan_out_fan_in' | 'generator_validator';
  readonly architectureRationale: string;
  readonly decisionClassification: PromptRunEventEnvelopeDecisionClassification;
  readonly evidenceSearchPlan: readonly string[];
  readonly perspectiveFindings: readonly string[];
  readonly typescriptHandoffTarget: 'chat-gateway' | 'not_applicable_support_only';
  readonly moduleExecutionFlowBinding: string;
  readonly typescriptTestScope: string;
  readonly rejectedEvidence: readonly string[];
  readonly testJustification: string;
}

export async function comparePromptRunEventEnvelopeEvidenceFiles(
  config: PromptRunEventEnvelopeEvidenceComparatorConfig,
): Promise<PromptRunEventEnvelopeEvidenceComparisonReport> {
  const cliEvidencePath = resolve(config.cliEvidencePath);
  const socketEvidencePath = resolve(config.socketEvidencePath);
  const cliEvidence = await readEvidence(cliEvidencePath);
  const socketEvidence = await readEvidence(socketEvidencePath);
  const comparison = comparePromptRunEventEnvelopeEvidence({
    cliEvidence,
    socketEvidence,
  });
  const replaySourceSignal = sharedReplaySourceSignal(cliEvidence, socketEvidence);
  const scenarioIdentitySignal = sameScenarioIdentitySignal(cliEvidence, socketEvidence);
  const expectedBehaviorDecisionGate = expectedBehaviorDecisionGateForSource(cliEvidence, socketEvidence);
  const directDownstreamParityEvidenceSignal = directDownstreamParityEvidenceSignalForSource(
    cliEvidence,
    socketEvidence,
    expectedBehaviorDecisionGate,
  );
  const decisionClassification = decisionClassificationForComparison(
    comparison.classification,
    expectedBehaviorDecisionGate,
  );
  const report: PromptRunEventEnvelopeEvidenceComparisonReport = {
    kind: 'prompt_run_event_envelope_evidence_comparison',
    generatedAt: new Date().toISOString(),
    evidenceRefs: {
      cliEvidencePath,
      socketEvidencePath,
    },
    status: comparison.status,
    classification: comparison.classification,
    decisionClassification,
    comparedEventCount: comparison.comparedEventCount,
    findings: comparison.findings,
    nextAction: nextActionForClassification(comparison.classification, expectedBehaviorDecisionGate),
    replaySourceSignal,
    directDownstreamParityEvidenceSignal,
    expectedBehaviorDecisionGate,
    promotionIntakeHint: promotionIntakeHintForClassification(
      comparison.classification,
      cliEvidencePath,
      socketEvidencePath,
      config.outputPath ? resolve(config.outputPath) : undefined,
      config.intakeOutputPath ? resolve(config.intakeOutputPath) : undefined,
    ),
    promotionIntakeDraft: promotionIntakeDraftForClassification(
      comparison,
      decisionClassification,
      replaySourceSignal,
      scenarioIdentitySignal,
      directDownstreamParityEvidenceSignal,
      expectedBehaviorDecisionGate,
      cliEvidencePath,
      socketEvidencePath,
      config.outputPath ? resolve(config.outputPath) : undefined,
      config.intakeOutputPath ? resolve(config.intakeOutputPath) : undefined,
    ),
    comparison,
  };

  if (config.outputPath) {
    await writeFile(resolve(config.outputPath), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  }
  if (config.intakeOutputPath) {
    await writeFile(resolve(config.intakeOutputPath), `${JSON.stringify(report.promotionIntakeDraft, null, 2)}\n`, 'utf8');
  }
  return report;
}

async function readEvidence(path: string): Promise<PromptRunEventEnvelopeEvidenceRecord> {
  const parsed = JSON.parse(await readFile(path, 'utf8')) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Evidence file must contain a JSON object: ${path}`);
  }
  return parsed as PromptRunEventEnvelopeEvidenceRecord;
}

function promotionIntakeDraftForClassification(
  comparison: PromptRunEventEnvelopeComparison,
  decisionClassification: PromptRunEventEnvelopeDecisionClassification,
  replaySourceSignal: string | undefined,
  scenarioIdentitySignal: string | undefined,
  directDownstreamParityEvidenceSignal: string | undefined,
  expectedBehaviorDecisionGate: PromptRunEventEnvelopeExpectedBehaviorDecisionGate | undefined,
  cliEvidencePath: string,
  socketEvidencePath: string,
  outputPath: string | undefined,
  intakeOutputPath: string | undefined,
): PromptRunEventEnvelopePromotionIntakeDraft {
  const classification = comparison.classification;
  const comparisonSignal = eventEnvelopeComparisonSignal(comparison, decisionClassification);
  const hint = promotionIntakeHintForClassification(
    classification,
    cliEvidencePath,
    socketEvidencePath,
    outputPath,
    intakeOutputPath,
  );
  return {
    ...hint,
    selectedArchitecturePattern: classification === 'out_of_scope'
      ? 'fan_out_fan_in'
      : 'generator_validator',
    architectureRationale: architectureRationaleForClassification(classification),
    decisionClassification,
        evidenceSearchPlan: [
            `Inspect CLI evidence record: ${cliEvidencePath}`,
            `Inspect socket evidence record: ${socketEvidencePath}`,
            ...(outputPath ? [`Inspect comparison report: ${outputPath}`] : []),
            comparisonSignal,
            ...(scenarioIdentitySignal ? [scenarioIdentitySignal] : []),
            ...(directDownstreamParityEvidenceSignal ? [directDownstreamParityEvidenceSignal] : []),
            ...(classification === 'missing_capture_evidence' ? [
              'directDownstreamParityEvidence: missing; next evidence must use direct same-run or repeated-stable CLI/socket capture before product parity work.',
            ] : []),
            ...(expectedBehaviorDecisionGate ? [
                `expectedBehaviorDecisionGate: ${expectedBehaviorDecisionGate.recommendedDecision}`,
            ] : []),
      ...(replaySourceSignal ? [replaySourceSignal] : []),
      'Inspect downstream websocket parity runner packet before opening product code.',
    ],
    perspectiveFindings: [
      ...perspectiveFindingsForClassification(classification, comparison.findings),
      ...(directDownstreamParityEvidenceSignal ? [`patch_evidence_reviewer recorded ${directDownstreamParityEvidenceSignal}`] : []),
      ...(replaySourceSignal ? [`patch_evidence_reviewer observed ${replaySourceSignal}`] : []),
      comparisonSignal,
    ],
    typescriptHandoffTarget: hint.ownerModule === 'chat-gateway'
      ? 'chat-gateway'
      : 'not_applicable_support_only',
    moduleExecutionFlowBinding: 'socket ingress -> SubmitPrompt -> publication envelope compared with CLI ingress evidence',
    typescriptTestScope: typescriptTestScopeForClassification(classification),
    rejectedEvidence: [
      ...rejectedEvidenceForClassification(classification),
      ...(replaySourceSignal ? [
        'Do not treat shared replay source metadata as product behavior approval before the expected-behavior decision is selected.',
      ] : []),
      ...(expectedBehaviorDecisionGate ? [
        `expected behavior decision gate: recommendedDecision=${expectedBehaviorDecisionGate.recommendedDecision}; allowedDecisions=${expectedBehaviorDecisionGate.allowedDecisions.join(',')}`,
      ] : []),
      comparisonSignal,
    ],
    testJustification: testJustificationForClassification(classification),
  };
}

function sharedReplaySourceSignal(
  cliEvidence: PromptRunEventEnvelopeEvidenceRecord,
  socketEvidence: PromptRunEventEnvelopeEvidenceRecord,
): string | undefined {
  const source = cliEvidence.sharedReplaySource ?? socketEvidence.sharedReplaySource;
  if (!source) return undefined;
  return [
    'shared replay source signal:',
    `kind=${source.kind ?? 'unknown'};`,
    `cliRunId=${source.cliRunId ?? 'unknown'};`,
    `socketRunId=${source.socketRunId ?? 'unknown'};`,
    `independentRunPair=${source.independentRunPair === true ? 'true' : 'false'};`,
    `expectedBehaviorDecisionRequired=${source.expectedBehaviorDecisionRequired === true ? 'true' : 'false'}`,
  ].join(' ');
}

function sameScenarioIdentitySignal(
  cliEvidence: PromptRunEventEnvelopeEvidenceRecord,
  socketEvidence: PromptRunEventEnvelopeEvidenceRecord,
): string | undefined {
  const cliProvider = cliEvidence.execution?.providerId ?? cliEvidence.execution?.provider;
  const socketProvider = socketEvidence.execution?.providerId ?? socketEvidence.execution?.provider;
  const sameScenario = cliEvidence.scenarioId && cliEvidence.scenarioId === socketEvidence.scenarioId;
  const sameProvider = cliProvider && cliProvider === socketProvider;
  const sameModel = cliEvidence.execution?.model && cliEvidence.execution.model === socketEvidence.execution?.model;
  const sameWorkspace = cliEvidence.execution?.workspacePath && cliEvidence.execution.workspacePath === socketEvidence.execution?.workspacePath;
  if (!sameScenario || !sameProvider || !sameModel || !sameWorkspace) {
    return undefined;
  }
  return [
    'same scenario identity:',
    `scenarioId=${cliEvidence.scenarioId};`,
    `provider=${cliProvider};`,
    `model=${cliEvidence.execution?.model};`,
    `workspacePath=${cliEvidence.execution?.workspacePath}`,
  ].join(' ');
}

function directDownstreamParityEvidenceSignalForSource(
  cliEvidence: PromptRunEventEnvelopeEvidenceRecord,
  socketEvidence: PromptRunEventEnvelopeEvidenceRecord,
  expectedBehaviorDecisionGate: PromptRunEventEnvelopeExpectedBehaviorDecisionGate | undefined,
): string | undefined {
  const cliProvider = cliEvidence.execution?.providerId ?? cliEvidence.execution?.provider;
  const socketProvider = socketEvidence.execution?.providerId ?? socketEvidence.execution?.provider;
  const sameScenario = cliEvidence.scenarioId && cliEvidence.scenarioId === socketEvidence.scenarioId;
  const sameProvider = cliProvider && cliProvider === socketProvider;
  const sameModel = cliEvidence.execution?.model && cliEvidence.execution.model === socketEvidence.execution?.model;
  const sameWorkspace = cliEvidence.execution?.workspacePath && cliEvidence.execution.workspacePath === socketEvidence.execution?.workspacePath;
  if (!sameScenario || !sameProvider || !sameModel || !sameWorkspace) {
    return undefined;
  }

  if (expectedBehaviorDecisionGate) {
    return 'directDownstreamParityEvidence: source-bound replay only; direct same-run or repeated-stable evidence missing; same scenario identity observed but expectedBehaviorDecisionGate is required before product parity work.';
  }

  if (hasDirectSameRunCaptureProof(cliEvidence, socketEvidence)) {
    return `directDownstreamParityEvidence: direct same-run CLI/socket capture; same scenario identity; runId=${cliEvidence.runId}`;
  }

  const source = cliEvidence.sharedReplaySource ?? socketEvidence.sharedReplaySource;
  if (source?.kind) {
    return `directDownstreamParityEvidence: shared replay evidence; same scenario identity; replaySourceKind=${source.kind}; direct live proof not claimed.`;
  }

  if (cliEvidence.runId && socketEvidence.runId && cliEvidence.runId === socketEvidence.runId) {
    return 'directDownstreamParityEvidence: missing; matching run ids were observed but paired same-execution capture proof is absent.';
  }

  if (cliEvidence.runId && socketEvidence.runId && cliEvidence.runId !== socketEvidence.runId) {
    return 'directDownstreamParityEvidence: missing; same scenario identity observed but CLI/socket run ids differ; repeated-stable evidence not proven.';
  }

  return 'directDownstreamParityEvidence: missing; same scenario identity observed but direct same-run or repeated-stable proof is not recorded.';
}

function expectedBehaviorDecisionGateForSource(
  cliEvidence: PromptRunEventEnvelopeEvidenceRecord,
  socketEvidence: PromptRunEventEnvelopeEvidenceRecord,
): PromptRunEventEnvelopeExpectedBehaviorDecisionGate | undefined {
  const source = cliEvidence.sharedReplaySource ?? socketEvidence.sharedReplaySource;
  if (!source?.expectedBehaviorDecisionRequired) return undefined;
  return {
    required: true,
    reason: source.independentRunPair
      ? 'The shared replay was derived from stored event-envelope summaries from independent live run ids, so it can triage drift but cannot authorize product publication changes by itself.'
      : 'The shared replay source explicitly requires expected behavior selection before product publication changes.',
    recommendedDecision: 'defer_product_patch_until_direct_or_repeated_evidence',
    allowedDecisions: [
      'cli_capture_parity',
      'socket_publication_parity',
      'classifier_acceptance',
      'public_contract_gate',
    ],
    nextPacket: 'resources/plan/harness/downstream-websocket-parity-live-derived-replay-regression-slice.md',
  };
}

function eventEnvelopeComparisonSignal(
  comparison: PromptRunEventEnvelopeComparison,
  decisionClassification: PromptRunEventEnvelopeDecisionClassification,
): string {
  const findingNames = comparison.findings.length
    ? comparison.findings.map(finding => finding.finding).sort().join(',')
    : 'none';
  return [
    'event envelope comparison signal:',
    `status=${comparison.status};`,
    `classification=${comparison.classification};`,
    `decisionClassification=${decisionClassification};`,
    `comparedEventCount=${comparison.comparedEventCount};`,
    `findingCount=${comparison.findings.length};`,
    `findings=${findingNames}`,
  ].join(' ');
}

function decisionClassificationForComparison(
  classification: PromptRunEventEnvelopeDriftClassification,
  expectedBehaviorDecisionGate: PromptRunEventEnvelopeExpectedBehaviorDecisionGate | undefined,
): PromptRunEventEnvelopeDecisionClassification {
  if (classification === 'patch_owned_drift' && expectedBehaviorDecisionGate) {
    return 'source_bound_replay_decision_required';
  }
  return classification;
}

function nextActionForClassification(
  classification: PromptRunEventEnvelopeDriftClassification,
  expectedBehaviorDecisionGate?: PromptRunEventEnvelopeExpectedBehaviorDecisionGate,
): string {
  if (expectedBehaviorDecisionGate) {
    return 'Choose expected behavior from the live-derived replay regression packet before opening product code; default to deferring product publication changes until direct or repeated evidence exists.';
  }
  if (classification === 'no_drift') {
    return 'Record the comparison as patch evidence; do not open feature code from this result alone.';
  }
  if (classification === 'patch_owned_drift') {
    return 'Open a patch-owned drift regression only after the scenario identity and evidence refs are recorded in the intake.';
  }
  if (classification === 'public_contract_gate_required') {
    return 'Stop and open a public_contract_gate packet before any public socket payload change.';
  }
  if (classification === 'missing_capture_evidence') {
    return 'Capture complete and comparable CLI/socket evidence, using a deterministic fixture, shared replay, or repeated stable live captures before classifying count-only behavior drift.';
  }
  return 'Treat the comparison as out of scope until CLI and socket evidence use the same scenario, provider, model, and workspace.';
}

function architectureRationaleForClassification(
  classification: PromptRunEventEnvelopeDriftClassification,
): string {
  if (classification === 'out_of_scope') {
    return 'fan_out_fan_in is required because scenario identity must be reselected before a comparable CLI/socket decision can be synthesized.';
  }
  return 'generator_validator fits because the TypeScript runner generated a stored evidence comparison and the promotion intake validator must validate the resulting decision before work opens.';
}

function perspectiveFindingsForClassification(
  classification: PromptRunEventEnvelopeDriftClassification,
  findings: PromptRunEventEnvelopeComparison['findings'],
): readonly string[] {
  const observedFindings = findings.map(finding => (
    `patch_evidence_reviewer observed ${finding.finding}: ${finding.observedEvidence}`
  ));
  if (classification === 'patch_owned_drift') {
    return [
      'module_owner_reviewer selected chat-gateway for CLI/socket publication evidence.',
      'patch_evidence_reviewer accepted classified event-envelope drift as patch evidence.',
      'test_scope_reviewer requires a focused chat-gateway regression or expected-behavior decision before product behavior changes.',
      'synthesis_reviewer routes patch-owned drift through downstream-websocket-parity-live-derived-replay-regression-slice.md before implementation.',
      ...observedFindings,
    ];
  }
  if (classification === 'public_contract_gate_required') {
    return [
      'module_owner_reviewer selected chat-gateway public contract review before implementation.',
      'patch_evidence_reviewer rejected direct patching because socket payload expansion requires a gate.',
      'synthesis_reviewer deferred feature work to public_contract_gate.',
      ...observedFindings,
    ];
  }
  if (classification === 'missing_capture_evidence') {
    return [
      'patch_evidence_reviewer found incomplete or insufficient CLI/socket evidence records.',
      'test_scope_reviewer rejected product tests until complete capture evidence exists.',
      'synthesis_reviewer kept downstream websocket parity in patch evidence mode.',
      ...observedFindings,
    ];
  }
  if (classification === 'out_of_scope') {
    return [
      'business_flow_reviewer found CLI/socket scenario identity mismatch or missing comparable scenario.',
      'patch_evidence_reviewer rejected drift classification until provider/model/workspace identity matches.',
      'synthesis_reviewer asks for a targeted comparable scenario decision.',
      ...observedFindings,
    ];
  }
  return [
    'patch_evidence_reviewer recorded no CLI/socket event-envelope drift for the selected evidence records.',
    'test_scope_reviewer rejected new product tests because no changed behavior or proven regression exists.',
    'synthesis_reviewer deferred downstream websocket parity feature code after no-drift comparison.',
  ];
}

function typescriptTestScopeForClassification(
  classification: PromptRunEventEnvelopeDriftClassification,
): string {
  if (classification === 'patch_owned_drift') {
    return 'focused chat-gateway regression for the classified CLI/socket event-envelope drift';
  }
  if (classification === 'missing_capture_evidence') {
    return 'prompt-run-event-envelope-evidence-comparator.test.ts and capture evidence validation before product tests';
  }
  return 'no product test; comparison report does not prove changed behavior requiring implementation';
}

function rejectedEvidenceForClassification(
  classification: PromptRunEventEnvelopeDriftClassification,
): readonly string[] {
  if (classification === 'no_drift') {
    return ['Do not treat no-drift comparison as feature completion or product behavior proof.'];
  }
  if (classification === 'out_of_scope') {
    return ['Do not classify drift from CLI/socket evidence with different scenario identity.'];
  }
  if (classification === 'public_contract_gate_required') {
    return ['Do not patch public socket payload expansion without public_contract_gate.'];
  }
  return ['Do not infer route meaning or runtime behavior changes from transport evidence alone.'];
}

function testJustificationForClassification(
  classification: PromptRunEventEnvelopeDriftClassification,
): string {
  if (classification === 'patch_owned_drift') {
    return 'The comparison report is drift evidence; any new test must protect the selected chat-gateway publication behavior after the live-derived replay regression packet chooses expected behavior.';
  }
  if (classification === 'missing_capture_evidence') {
    return 'Only evidence-capture tests are justified until complete CLI/socket records exist.';
  }
  return 'No product test is justified until comparison evidence proves changed behavior or regression.';
}

function promotionIntakeHintForClassification(
  classification: PromptRunEventEnvelopeDriftClassification,
  cliEvidencePath: string,
  socketEvidencePath: string,
  outputPath: string | undefined,
  intakeOutputPath: string | undefined,
): PromptRunEventEnvelopePromotionIntakeHint {
  const localEvidenceRefs = [
    cliEvidencePath,
    socketEvidencePath,
    ...(outputPath ? [outputPath] : []),
    'resources/plan/harness/downstream-websocket-parity-evidence-comparison-runner-slice.md',
  ];
  const validationCommands = [
    comparatorCommand(cliEvidencePath, socketEvidencePath, outputPath, intakeOutputPath),
  ];
  const nonOwnerRules = [
    'conversation must not encode CLI/socket transport parity in route meaning.',
    'agent-runtime must not treat transport evidence as runtime behavior proof.',
    'chat-gateway must not change public socket payloads or prompt request shape without the selected gate.',
  ];

  if (classification === 'patch_owned_drift') {
    return {
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'open_patch_evidence_task',
      ownerModule: 'chat-gateway',
      changedArtifact: 'chat-gateway CLI/socket event-envelope parity regression',
      acceptanceScenario: 'same provider/model/workspace prompt-run produces classified CLI/socket event-envelope drift',
      localEvidenceRefs,
      validationCommands,
      runtimeImpact: 'none',
      publicSurfaceImpact: 'none',
      patchEvidencePlan: 'Use the comparison report to continue through the live-derived replay regression packet before selecting product behavior.',
      nextPacket: 'patch scenario packet: resources/plan/harness/downstream-websocket-parity-live-derived-replay-regression-slice.md',
      nonOwnerRules,
    };
  }

  if (classification === 'public_contract_gate_required') {
    return {
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'reject_or_defer',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: 'public socket payload contract gate',
      acceptanceScenario: 'comparison report detects top-level public socket diagnostic payload expansion',
      localEvidenceRefs,
      validationCommands,
      runtimeImpact: 'none',
      publicSurfaceImpact: 'public_contract_gate_required',
      patchEvidencePlan: 'Do not patch product behavior until a public_contract_gate packet accepts the payload change.',
      nextPacket: 'public contract gate before downstream websocket parity implementation',
      nonOwnerRules,
    };
  }

  if (classification === 'missing_capture_evidence') {
    return {
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'open_patch_evidence_task',
      ownerModule: 'chat-gateway',
      changedArtifact: 'production-like CLI/socket evidence capture',
      acceptanceScenario: 'same provider/model/workspace scenario has complete CLI and socket eventEnvelopeSummary records from a deterministic fixture, shared replay, or repeated stable live captures',
      localEvidenceRefs,
      validationCommands,
      runtimeImpact: 'none',
      publicSurfaceImpact: 'none',
      patchEvidencePlan: 'Capture complete and comparable CLI/socket evidence files before drift classification; directDownstreamParityEvidence is missing, so the next evidence must use direct same-run or repeated-stable CLI/socket capture before product parity work. Preserve SubmitPromptRequest and public socket payload guardrails; do not open a drift fix from a single independent live run pair with count-only differences.',
      nextPacket: 'patch evidence task for missing downstream websocket parity capture',
      nonOwnerRules,
    };
  }

  if (classification === 'out_of_scope') {
    return {
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'ask_user_for_decision',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: 'scenario identity selection',
      acceptanceScenario: 'CLI and socket captures must use the same scenario, provider, model, and workspace before classification',
      localEvidenceRefs,
      validationCommands,
      runtimeImpact: 'none',
      publicSurfaceImpact: 'none',
      patchEvidencePlan: 'Select or recapture comparable scenario identity before opening feature or patch code.',
      nextPacket: 'targeted question for comparable downstream websocket parity scenario',
      nonOwnerRules,
    };
  }

  return {
    selectedCandidate: 'downstream_websocket_parity',
    promotionDecision: 'reject_or_defer',
    ownerModule: 'harness-plan-workflow',
    changedArtifact: 'downstream websocket parity comparison record',
    acceptanceScenario: 'comparison report records no CLI/socket event-envelope drift for the selected scenario',
    localEvidenceRefs,
    validationCommands,
    runtimeImpact: 'none',
    publicSurfaceImpact: 'none',
    patchEvidencePlan: 'Record no-drift patch evidence; do not open feature code from this result alone.',
    nextPacket: 'defer downstream websocket parity feature code after no-drift comparison',
    nonOwnerRules,
  };
}

function comparatorCommand(
  cliEvidencePath: string,
  socketEvidencePath: string,
  outputPath: string | undefined,
  intakeOutputPath: string | undefined,
): string {
  return [
    'node apps/components/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js',
    `--cli-evidence ${cliEvidencePath}`,
    `--socket-evidence ${socketEvidencePath}`,
    ...(outputPath ? [`--output ${outputPath}`] : []),
    ...(intakeOutputPath ? [`--intake-output ${intakeOutputPath}`] : []),
  ].join(' ');
}

export function parsePromptRunEventEnvelopeEvidenceComparatorArgs(
  argv: readonly string[],
): PromptRunEventEnvelopeEvidenceComparatorConfig {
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
  const socketEvidencePath = options['--socket-evidence'];
  if (!cliEvidencePath) throw new Error('--cli-evidence is required.');
  if (!socketEvidencePath) throw new Error('--socket-evidence is required.');
  return {
    cliEvidencePath,
    socketEvidencePath,
    outputPath: options['--output'],
    intakeOutputPath: options['--intake-output'],
  };
}

export const PROMPT_RUN_EVENT_ENVELOPE_EVIDENCE_COMPARATOR_USAGE = `Usage:
  node dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js \\
    --cli-evidence <path> \\
    --socket-evidence <path> \\
    [--output <path>] \\
    [--intake-output <path>]

Compares stored CLI/socket prompt-run evidence records by event labels and payload envelope keys.
This command writes patch evidence only; it does not change SubmitPromptRequest, runtime behavior, or public socket payloads.
`;

async function main(): Promise<void> {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    process.stdout.write(PROMPT_RUN_EVENT_ENVELOPE_EVIDENCE_COMPARATOR_USAGE);
    return;
  }

  const report = await comparePromptRunEventEnvelopeEvidenceFiles(
    parsePromptRunEventEnvelopeEvidenceComparatorArgs(process.argv.slice(2)),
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
