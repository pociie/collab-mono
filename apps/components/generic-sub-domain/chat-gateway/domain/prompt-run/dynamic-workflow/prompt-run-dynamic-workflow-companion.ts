import type {
  PromptRunDynamicWorkflowCompanionContractSnapshot,
  PromptRunDynamicWorkflowCompanionRunPlan,
  PromptRunDynamicWorkflowContextRef,
  PromptRunDynamicWorkflowHandoffPackage,
  PromptRunDynamicWorkflowMaterializationSummary,
  PromptRunDynamicWorkflowPreparation,
  PromptRunDynamicWorkflowPrimaryRun,
} from './prompt-run-dynamic-workflow-companion-types.js';
import { PromptRunDynamicWorkflowPrimaryOutput } from './prompt-run-dynamic-workflow-primary-output.js';

export class PromptRunDynamicWorkflowCompanionContract<
  THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage =
    PromptRunDynamicWorkflowHandoffPackage,
> {
  private constructor(
    private readonly preparation: PromptRunDynamicWorkflowPreparation<THandoffPackage>,
    private readonly primaryRun: PromptRunDynamicWorkflowPrimaryRun,
    private readonly contextRefs: readonly PromptRunDynamicWorkflowContextRef[],
    private readonly providerId: string | undefined,
    private readonly model: string | undefined,
  ) {}

  static from<THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage>(input: {
    readonly preparation: PromptRunDynamicWorkflowPreparation<THandoffPackage>;
    readonly primaryRun: PromptRunDynamicWorkflowPrimaryRun;
    readonly contextRefs: readonly PromptRunDynamicWorkflowContextRef[];
    readonly providerId?: string;
    readonly model?: string;
  }): PromptRunDynamicWorkflowCompanionContract<THandoffPackage> {
    const primaryRef = PromptRunDynamicWorkflowPrimaryOutput.from(input.primaryRun).contextRef();
    return new PromptRunDynamicWorkflowCompanionContract<THandoffPackage>(
      input.preparation,
      input.primaryRun,
      primaryRef ? [...input.contextRefs, primaryRef] : [...input.contextRefs],
      input.providerId,
      input.model,
    );
  }

  companionRunContract(
    runPlan: PromptRunDynamicWorkflowCompanionRunPlan<THandoffPackage>,
  ): PromptRunDynamicWorkflowCompanionContractSnapshot<THandoffPackage> {
    const handoffPackage = runPlan.handoff.package;
    const runtimeSkills = runtimeSkillsFrom(runPlan.dynamicAgent);
    const contextRefs = mergeContextRefs(
      this.contextRefs,
      knowledgeContextRefsFrom(runPlan.dynamicAgent),
    );
    return {
      label: runPlan.label,
      purpose: runPlan.purpose,
      instruction: runPlan.instruction,
      contextRefs,
      manifest: {
        providerId: runPlan.providerId ?? this.providerId,
        model: runPlan.model ?? this.model,
        skills: runtimeSkills.map(skill => ({
          name: skill.name,
          source: skill.source,
          packageRef: skill.id,
          description: skill.description,
          loadMode: 'run_private',
        })),
        mcps: [],
        assistantHooks: [],
        initScripts: [],
        handoffPackage,
        assembly: {
          planId: this.preparation.id,
          handoffPackageId: handoffPackage.id,
          handoffStatus: handoffPackage.status,
          selectedSkillNames: handoffPackage.selectedCapabilities.skills,
          selectedMcpNames: handoffPackage.selectedCapabilities.mcps,
          selectedAssistantHookNames: handoffPackage.selectedCapabilities.assistantHooks,
          selectedRuntimePolicyHookNames: handoffPackage.selectedCapabilities.runtimePolicyHooks,
          blockedToolCapabilities: [],
          requiredApprovals: handoffPackage.status === 'needs_approval' ? ['handoff.start'] : [],
        },
      },
      handoffTrace: {
        runKind: 'sub_agent',
        type: 'handoff',
        status: 'success',
        summary: `${this.primaryRun.label} -> ${runPlan.label} · ${runPlan.handoff.incomingEdges[0]?.handoffStrategy ?? 'selected_context'}`,
        detail: {
          ...runPlan.handoff,
          handoffPackage,
        },
      },
      contextAssemblyTrace: {
        runKind: 'sub_agent',
        type: 'context_assembly',
        status: 'success',
        summary: `dynamic workflow context ${runPlan.contextAssembly.contextCount}개 · expected ${runPlan.expectedOutput}`,
        detail: {
          workflowPlanId: this.preparation.workflowPlanId,
          nodeId: runPlan.nodeId,
          requiredContextKinds: runPlan.contextAssembly.requiredContextKinds,
          dynamicAgent: runPlan.dynamicAgent,
        },
      },
      outputPatch: {
        status: 'completed',
        output: {
          kind: 'text',
          summary: runPlan.preparedOutput.summary,
          content: runPlan.preparedOutput.content,
          data: runPlan.preparedOutput.data,
        },
      },
      outputTrace: {
        runKind: 'sub_agent',
        type: 'output_created',
        status: 'success',
        summary: 'dynamic workflow companion 실행 계약을 생성했습니다.',
        detail: {
          workflowPlanId: this.preparation.workflowPlanId,
          nodeId: runPlan.nodeId,
          scaffoldOnly: true,
        },
      },
    };
  }

  materializationSummary(input: {
    readonly orchestratorRunId: string;
    readonly companionRunIds: readonly string[];
  }): PromptRunDynamicWorkflowMaterializationSummary {
    return {
      trace: {
        runId: input.orchestratorRunId,
        runKind: 'orchestrator',
        type: 'dynamic_workflow_plan',
        status: 'success',
        summary: `dynamic workflow companion run ${input.companionRunIds.length}개를 materialize했습니다.`,
        detail: {
          workflowPlanId: this.preparation.workflowPlanId,
          materializedWorkflowId: this.preparation.materializedWorkflowId,
          companionRunIds: input.companionRunIds,
          scaffoldOnly: true,
          handoffPackageIds: this.preparation.companionRunPlans.map(
            runPlan => runPlan.handoff.package.id,
          ),
        },
      },
    };
  }
}

function runtimeSkillsFrom(value: unknown): readonly {
  readonly id: string;
  readonly name: string;
  readonly source: string;
  readonly description: string;
}[] {
  if (!value || typeof value !== 'object' || !('runtimeSkills' in value)) return [];
  const skills = (value as { runtimeSkills?: unknown }).runtimeSkills;
  if (!Array.isArray(skills)) return [];
  return skills.filter(
    (
      skill,
    ): skill is {
      id: string;
      name: string;
      source: string;
      description: string;
    } =>
      Boolean(
        skill &&
        typeof skill === 'object' &&
        typeof (skill as Record<string, unknown>).id === 'string' &&
        typeof (skill as Record<string, unknown>).name === 'string' &&
        typeof (skill as Record<string, unknown>).source === 'string' &&
        typeof (skill as Record<string, unknown>).description === 'string',
      ),
  );
}

function knowledgeContextRefsFrom(value: unknown): readonly PromptRunDynamicWorkflowContextRef[] {
  if (!value || typeof value !== 'object' || !('runtimeSkills' in value)) return [];
  const skills = (value as { runtimeSkills?: unknown }).runtimeSkills;
  if (!Array.isArray(skills)) return [];
  const references = skills.flatMap(skill => {
    if (!skill || typeof skill !== 'object' || !('knowledgeRefs' in skill)) return [];
    const refs = (skill as { knowledgeRefs?: unknown }).knowledgeRefs;
    if (!Array.isArray(refs)) return [];
    return refs.filter(
      (reference): reference is string =>
        typeof reference === 'string' && reference.trim().length > 0,
    );
  });
  return [...new Set(references)].map(path => ({
    kind: 'workspace_file' as const,
    path,
    name: path.split('/').at(-1) ?? path,
  }));
}

function mergeContextRefs(
  existing: readonly PromptRunDynamicWorkflowContextRef[],
  additions: readonly PromptRunDynamicWorkflowContextRef[],
): readonly PromptRunDynamicWorkflowContextRef[] {
  const workspacePaths = new Set(
    existing.flatMap(ref => (ref.kind === 'workspace_file' ? [ref.path] : [])),
  );
  return [
    ...existing,
    ...additions.filter(ref => ref.kind !== 'workspace_file' || !workspacePaths.has(ref.path)),
  ];
}
