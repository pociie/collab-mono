import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type ArtifactPromotionMaterial =
  | 'artifact_policies'
  | 'skill_packages'
  | 'assistant_hooks'
  | 'mcp_capability_snapshots';

export type ArtifactManifestPromotionDecisionClassification =
  | 'behavior_target_decision_required'
  | 'material_absent';

export interface ArtifactManifestPromotionIntakeConfig {
  readonly cliEvidencePath: string;
  readonly material: ArtifactPromotionMaterial;
  readonly outputPath?: string;
}

export interface ArtifactManifestPromotionMaterialObservation {
  readonly material: ArtifactPromotionMaterial;
  readonly observed: boolean;
  readonly evidence: Record<string, number | string | readonly string[]>;
  readonly missingReason?: string;
}

export interface ArtifactManifestPromotionGrantSourceObservation {
  readonly observed: boolean;
  readonly selectedAgentBoundaryObserved: boolean;
  readonly evidence: Record<string, number | string | boolean>;
  readonly missingReason?: string;
}

export interface ArtifactManifestPromotionIntakeDraft {
  readonly selectedCandidate: 'artifact_component_promotion';
  readonly promotionDecision: 'ask_user_for_decision' | 'reject_or_defer';
  readonly decisionClassification: ArtifactManifestPromotionDecisionClassification;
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

export interface ArtifactManifestPromotionIntakeReport {
  readonly kind: 'artifact_manifest_promotion_intake';
  readonly generatedAt: string;
  readonly evidenceRefs: {
    readonly cliEvidencePath: string;
  };
  readonly observation: ArtifactManifestPromotionMaterialObservation;
  readonly grantSourceObservation: ArtifactManifestPromotionGrantSourceObservation;
  readonly decisionClassification: ArtifactManifestPromotionDecisionClassification;
  readonly promotionIntakeDraft: ArtifactManifestPromotionIntakeDraft;
}

export async function createArtifactManifestPromotionIntakeReport(
  config: ArtifactManifestPromotionIntakeConfig,
): Promise<ArtifactManifestPromotionIntakeReport> {
  const cliEvidencePath = resolve(config.cliEvidencePath);
  const evidence = await readCliEvidence(cliEvidencePath);
  const observation = observeMaterial(evidence, config.material);
  const grantSourceObservation = observeGrantSourceBoundary(evidence);
  const decisionClassification = decisionClassificationForObservation(observation);
  const report: ArtifactManifestPromotionIntakeReport = {
    kind: 'artifact_manifest_promotion_intake',
    generatedAt: new Date().toISOString(),
    evidenceRefs: { cliEvidencePath },
    observation,
    grantSourceObservation,
    decisionClassification,
    promotionIntakeDraft: draftForObservation(
      observation,
      grantSourceObservation,
      decisionClassification,
      cliEvidencePath,
      config.outputPath,
    ),
  };

  if (config.outputPath) {
    await writeFile(
      resolve(config.outputPath),
      `${JSON.stringify(report.promotionIntakeDraft, null, 2)}\n`,
      'utf8',
    );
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

function observeMaterial(
  evidence: Record<string, unknown>,
  material: ArtifactPromotionMaterial,
): ArtifactManifestPromotionMaterialObservation {
  const runtimeManifestSummary = objectValue(
    objectValue(evidence['capturedEvidence'])?.['runtimeManifestSummary'],
  );
  if (!runtimeManifestSummary) {
    return {
      material,
      observed: false,
      evidence: {},
      missingReason: 'runtimeManifestSummary_missing',
    };
  }

  const artifactPolicySummary = objectValue(runtimeManifestSummary['artifactPolicySummary']);
  const artifactAssetSummary = objectValue(runtimeManifestSummary['artifactAssetSummary']);
  if (material === 'artifact_policies') {
    const contextPolicyKeys = stringArray(artifactPolicySummary?.['contextPolicyKeys']);
    const toolPolicyKeys = stringArray(artifactPolicySummary?.['toolPolicyKeys']);
    const handoffPolicyKeys = stringArray(artifactPolicySummary?.['handoffPolicyKeys']);
    const observed =
      Boolean(artifactPolicySummary) &&
      contextPolicyKeys.length + toolPolicyKeys.length + handoffPolicyKeys.length > 0;
    return {
      material,
      observed,
      evidence: {
        source: stringValue(artifactPolicySummary?.['source']) ?? 'unknown',
        contextPolicyKeys,
        toolPolicyKeys,
        handoffPolicyKeys,
      },
      missingReason: observed ? undefined : 'artifactPolicySummary_empty',
    };
  }

  const countByMaterial: Record<Exclude<ArtifactPromotionMaterial, 'artifact_policies'>, number> = {
    skill_packages: numberValue(artifactAssetSummary?.['skillPackageRefCount']),
    assistant_hooks: Math.max(
      numberValue(artifactAssetSummary?.['assistantHookTriggerCount']),
      numberValue(artifactAssetSummary?.['assistantHookPathCount']),
      sourceCountTotal(artifactAssetSummary?.['assistantHookSourceCounts']),
    ),
    mcp_capability_snapshots: numberValue(artifactAssetSummary?.['mcpCapabilitySnapshotCount']),
  };
  const count = countByMaterial[material];
  return {
    material,
    observed: count > 0,
    evidence: {
      count,
      skillPackageRefCount: numberValue(artifactAssetSummary?.['skillPackageRefCount']),
      assistantHookTriggerCount: numberValue(artifactAssetSummary?.['assistantHookTriggerCount']),
      assistantHookPathCount: numberValue(artifactAssetSummary?.['assistantHookPathCount']),
      mcpCapabilitySnapshotCount: numberValue(artifactAssetSummary?.['mcpCapabilitySnapshotCount']),
    },
    missingReason: count > 0 ? undefined : `${material}_not_observed`,
  };
}

function observeGrantSourceBoundary(
  evidence: Record<string, unknown>,
): ArtifactManifestPromotionGrantSourceObservation {
  const summary = objectValue(
    objectValue(evidence['capturedEvidence'])?.['runtimeGrantSourceSummary'],
  );
  if (!summary) {
    return {
      observed: false,
      selectedAgentBoundaryObserved: false,
      evidence: {},
      missingReason: 'runtimeGrantSourceSummary_missing',
    };
  }

  const selectedAgentBoundaryObserved = Boolean(summary['selectedAgentBoundaryObserved']);
  return {
    observed: true,
    selectedAgentBoundaryObserved,
    evidence: {
      selectedAgentBoundaryObserved,
      skillLoadCount: numberValue(summary['skillLoadCount']),
      skillPackageRefCount: numberValue(summary['skillPackageRefCount']),
      selectedSkillCount: numberValue(summary['selectedSkillCount']),
      requiredApprovalCount: numberValue(summary['requiredApprovalCount']),
      toolGrantPolicyDecision: stringValue(summary['toolGrantPolicyDecision']) ?? 'not_recorded',
    },
    missingReason: selectedAgentBoundaryObserved
      ? undefined
      : 'selected_agent_grant_boundary_not_observed',
  };
}

function draftForObservation(
  observation: ArtifactManifestPromotionMaterialObservation,
  grantSourceObservation: ArtifactManifestPromotionGrantSourceObservation,
  decisionClassification: ArtifactManifestPromotionDecisionClassification,
  cliEvidencePath: string,
  outputPath: string | undefined,
): ArtifactManifestPromotionIntakeDraft {
  const validationCommand = [
    'node apps/components/chat-gateway/dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js',
    `--cli-evidence ${cliEvidencePath}`,
    `--material ${observation.material}`,
    ...(outputPath ? [`--output ${resolve(outputPath)}`] : []),
  ].join(' ');
  const observationSignal = artifactMaterialObservationSignal(observation, decisionClassification);
  const grantSourceSignal = runtimeGrantSourceObservationSignal(grantSourceObservation);
  if (!observation.observed) {
    return {
      selectedCandidate: 'artifact_component_promotion',
      promotionDecision: 'reject_or_defer',
      decisionClassification,
      selectedArchitecturePattern: 'generator_validator',
      architectureRationale:
        'generator_validator fits because the TypeScript runner checks whether the selected artifact material is present in CLI evidence before any behavior work is selected.',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: `${observation.material} evidence selection`,
      acceptanceScenario: `CLI runtime manifest evidence does not show ${observation.material}; behavior promotion is deferred.`,
      evidenceSearchPlan: [
        `Inspect CLI evidence record: ${cliEvidencePath}`,
        observationSignal,
        'Inspect artifact promotion follow-up before opening product code.',
      ],
      perspectiveFindings: [
        `artifact_resource_reviewer did not observe ${observation.material} in runtimeManifestSummary diagnostics.`,
        'test_scope_reviewer rejects product tests because no named material is present.',
        'synthesis_reviewer defers artifact behavior promotion until material evidence appears.',
      ],
      typescriptHandoffTarget: 'not_applicable_support_only',
      moduleExecutionFlowBinding:
        'runtime preparation -> manifest diagnostic -> CLI patch evidence summary',
      typescriptTestScope:
        'no product test; selected artifact material was not observed in evidence',
      localEvidenceRefs: [
        cliEvidencePath,
        'docs/plan/harness/artifact-component-promotion-follow-up.md',
      ],
      rejectedEvidence: [
        `Do not promote ${observation.material} behavior without named material evidence.`,
        'Do not treat static artifact inventory or manifest diagnostics as consumer-chain proof.',
        observationSignal,
        grantSourceSignal,
      ],
      runtimeImpact: 'none',
      publicSurfaceImpact: 'none',
      patchEvidencePlan: 'not_required until named artifact material appears',
      testJustification:
        'No product test is justified because no behavior change or proven regression is selected.',
      validationCommands: [validationCommand],
      nonOwnerRules: nonOwnerRules(),
      nextPacket: 'reject or defer artifact promotion until named material evidence appears',
    };
  }

  return {
    selectedCandidate: 'artifact_component_promotion',
    promotionDecision: 'ask_user_for_decision',
    decisionClassification,
    selectedArchitecturePattern: 'generator_validator',
    architectureRationale:
      'generator_validator fits because the TypeScript runner found named artifact material, but a human/project decision is still required before report-only material can change runtime behavior.',
    ownerModule: 'harness-plan-workflow',
    changedArtifact: `${observation.material} behavior target selection`,
    acceptanceScenario: `CLI runtime manifest evidence shows ${observation.material}; select the behavior target before opening a module feature slice.`,
    evidenceSearchPlan: [
      `Inspect CLI evidence record: ${cliEvidencePath}`,
      observationSignal,
      'Inspect agent-runtime policy/preparation surfaces and chat-gateway artifact readiness before selecting the owner module.',
      'Inspect whether the selected material survives the full TypeScript consumer chain before extending runtime behavior.',
      'Dynamic workflow/capability continuity is implemented; if the target is planning, identify the planning-decision behavior needed beyond preserving artifact refs.',
      'If the target is tool grant policy, bind the question to the selected-agent capability/grant path where agent skillRefs become runtime skillLoads and skill grant sources.',
      grantSourceSignal,
      'Inspect artifact promotion follow-up required evidence before opening product code.',
    ],
    perspectiveFindings: [
      `artifact_resource_reviewer observed ${observation.material} in runtimeManifestSummary diagnostics.`,
      observationSignal,
      'runtime_policy_reviewer requires advisory-vs-runtime policy decision before behavior promotion.',
      'module_owner_reviewer requires consumer-chain proof before changing agent-runtime or chat-gateway contracts.',
      'runtime_policy_reviewer requires selected-agent capability/grant path, approval or denial behavior, and conflict rule before tool grant behavior can change.',
      `runtime_policy_reviewer preserved selected-agent grant boundary evidence: ${grantSourceSignal}.`,
      'test_scope_reviewer requires focused TypeScript behavior scope after a behavior target is selected.',
      'synthesis_reviewer asks for target owner, execution flow, consumer-chain proof, acceptance scenario, and runtime impact.',
    ],
    typescriptHandoffTarget: 'agent-runtime',
    moduleExecutionFlowBinding:
      'runtime preparation -> manifest diagnostic -> artifact behavior target decision',
    typescriptTestScope:
      'targeted question: choose focused agent-runtime or chat-gateway behavior test after selecting behavior target',
    localEvidenceRefs: [
      cliEvidencePath,
      'docs/plan/harness/artifact-component-promotion-follow-up.md',
      'docs/plan/harness/artifact-manifest-cli-evidence-summary-slice.md',
    ],
    rejectedEvidence: [
      'Do not treat artifact material presence as runtime behavior permission.',
      'Do not reopen artifact ref continuity; require planning-decision evidence before changing behavior beyond continuity.',
      'Do not load hooks, grant tools, or change driver behavior without owner policy, selected-agent capability/grant path, and acceptance scenario.',
      'Do not treat runtimeGrantSourceSummary as grant approval; it only preserves selected-agent capability/grant boundary evidence.',
    ],
    runtimeImpact: 'report_only',
    publicSurfaceImpact: 'none',
    patchEvidencePlan: 'not_required until behavior target selects patch or feature work',
    testJustification:
      'No product test is justified until the behavior target and changed TypeScript artifact are selected.',
    validationCommands: [validationCommand],
    nonOwnerRules: nonOwnerRules(),
    nextPacket: 'targeted question for artifact component promotion behavior target',
  };
}

function artifactMaterialObservationSignal(
  observation: ArtifactManifestPromotionMaterialObservation,
  decisionClassification: ArtifactManifestPromotionDecisionClassification,
): string {
  const missing = observation.missingReason ? `; missingReason=${observation.missingReason}` : '';
  return `artifact material evidence signal: material=${observation.material}; observed=${observation.observed}; decisionClassification=${decisionClassification}; evidence=${evidenceSummary(observation.evidence)}${missing}`;
}

function runtimeGrantSourceObservationSignal(
  observation: ArtifactManifestPromotionGrantSourceObservation,
): string {
  const missing = observation.missingReason ? `; missingReason=${observation.missingReason}` : '';
  return `runtime grant source evidence signal: observed=${observation.observed}; selectedAgentBoundaryObserved=${observation.selectedAgentBoundaryObserved}; evidence=${evidenceSummary(observation.evidence)}${missing}`;
}

function decisionClassificationForObservation(
  observation: ArtifactManifestPromotionMaterialObservation,
): ArtifactManifestPromotionDecisionClassification {
  return observation.observed ? 'behavior_target_decision_required' : 'material_absent';
}

function evidenceSummary(
  evidence: Record<string, number | string | boolean | readonly string[]>,
): string {
  const entries = Object.entries(evidence).sort(([left], [right]) => left.localeCompare(right));
  if (!entries.length) return 'none';
  return entries.map(([key, value]) => `${key}:${evidenceValueSummary(value)}`).join(',');
}

function evidenceValueSummary(value: number | string | boolean | readonly string[]): string {
  if (Array.isArray(value)) return value.length ? [...value].sort().join('+') : 'none';
  return String(value);
}

function nonOwnerRules(): readonly string[] {
  return [
    'conversation must not load artifact packages or select runtime skills/tools.',
    'chat-gateway must not turn artifact package refs into runtime policy or public socket payloads.',
    'agent-runtime must not enforce report-only artifact diagnostics without an accepted policy slice.',
    'artifacts packages must remain package material until a TypeScript owner accepts behavior.',
  ];
}

function objectValue(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function stringArray(value: unknown): readonly string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string').sort()
    : [];
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function sourceCountTotal(value: unknown): number {
  const record = objectValue(value);
  if (!record) return 0;
  return Object.values(record).reduce<number>((total, item) => total + numberValue(item), 0);
}

export function parseArtifactManifestPromotionIntakeArgs(
  argv: readonly string[],
): ArtifactManifestPromotionIntakeConfig {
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
  const material = options['--material'];
  if (!cliEvidencePath) throw new Error('--cli-evidence is required.');
  if (!isArtifactPromotionMaterial(material)) {
    throw new Error(
      '--material must be one of artifact_policies, skill_packages, assistant_hooks, mcp_capability_snapshots.',
    );
  }
  return {
    cliEvidencePath,
    material,
    outputPath: options['--output'],
  };
}

function isArtifactPromotionMaterial(
  value: string | undefined,
): value is ArtifactPromotionMaterial {
  return (
    value === 'artifact_policies' ||
    value === 'skill_packages' ||
    value === 'assistant_hooks' ||
    value === 'mcp_capability_snapshots'
  );
}

export const ARTIFACT_MANIFEST_PROMOTION_INTAKE_USAGE = `Usage:
  node dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js \\
    --cli-evidence <path> \\
    --material <artifact_policies|skill_packages|assistant_hooks|mcp_capability_snapshots> \\
    [--output <path>]

Reads chat-gateway CLI harness evidence and writes an artifact_component_promotion intake draft.
This command is report-only; it does not apply artifact policy, load hooks, grant tools, or change runtime behavior.
`;

async function main(): Promise<void> {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    process.stdout.write(ARTIFACT_MANIFEST_PROMOTION_INTAKE_USAGE);
    return;
  }
  const report = await createArtifactManifestPromotionIntakeReport(
    parseArtifactManifestPromotionIntakeArgs(process.argv.slice(2)),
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
