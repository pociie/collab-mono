import {
  dynamicWorkflowExpectedOutputOf,
  type DynamicAgentDescriptor,
  type DynamicWorkflowMaterializationExpectedOutput,
} from '../workflow-declaration/index.js';

export type CompanionAgentTurnReasoningEffort = 'low' | 'medium' | 'high';

export interface CompanionAgentTurnContextItem {
  readonly kind: string;
  readonly label: string;
  readonly path?: string;
  readonly excerpt?: string;
  readonly content?: string;
}

export interface CompanionAgentTurnProfileSnapshot {
  readonly runId: string;
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
  readonly expectedOutput?: DynamicWorkflowMaterializationExpectedOutput;
  readonly dynamicAgent?: DynamicAgentDescriptor;
}

export interface CompanionAgentTurnProfileReviewSnapshot extends CompanionAgentTurnProfileSnapshot {
  readonly hasDynamicAgent: boolean;
  readonly startTraceSummary: string;
  readonly completionSummary: string;
}

export interface PrepareCompanionAgentTurnPlanInput<
  TToolPolicy = unknown,
  TRuntimeSandbox = unknown,
> {
  readonly systemPreamble?: string;
  readonly companion: CompanionAgentTurnProfileSnapshot;
  readonly context: readonly CompanionAgentTurnContextItem[];
  readonly model?: string;
  readonly reasoningEffort?: CompanionAgentTurnReasoningEffort;
  readonly toolPolicy?: TToolPolicy;
  readonly runtimeSandbox?: TRuntimeSandbox;
}

export interface CompanionAgentTurnChatMessage {
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

export interface CompanionAgentTurnChatInput<TToolPolicy = unknown, TRuntimeSandbox = unknown> {
  readonly system?: string;
  readonly messages: CompanionAgentTurnChatMessage[];
  readonly model?: string;
  readonly reasoningEffort?: CompanionAgentTurnReasoningEffort;
  readonly toolPolicy?: TToolPolicy;
  readonly runtimeSandbox?: TRuntimeSandbox;
}

export interface CompanionAgentTurnPreparationSnapshot<
  TToolPolicy = unknown,
  TRuntimeSandbox = unknown,
> {
  readonly chatInput: CompanionAgentTurnChatInput<TToolPolicy, TRuntimeSandbox>;
  readonly traceSummary: string;
  readonly outputSummary: string;
}

export interface CompanionAgentContextPresenceSnapshot {
  readonly contextCount: number;
  readonly hasSelectedContext: boolean;
}

export class CompanionAgentTurnProfile {
  private constructor(private readonly value: CompanionAgentTurnProfileSnapshot) {}

  static from(profile: CompanionAgentTurnProfileSnapshot): CompanionAgentTurnProfile {
    return new CompanionAgentTurnProfile(cloneCompanion(profile));
  }

  runId(): string {
    return this.value.runId;
  }

  label(): string {
    return this.value.label;
  }

  purpose(): string {
    return this.value.purpose;
  }

  instruction(): string {
    return this.value.instruction;
  }

  expectedOutput(): DynamicWorkflowMaterializationExpectedOutput | undefined {
    return this.value.expectedOutput;
  }

  dynamicAgent(): DynamicAgentDescriptor | undefined {
    return this.value.dynamicAgent ? cloneDynamicAgent(this.value.dynamicAgent) : undefined;
  }

  hasDynamicAgent(): boolean {
    return this.value.dynamicAgent !== undefined;
  }

  dynamicAgentInstruction(): string | undefined {
    return CompanionDynamicAgentInstruction.from(this.value.dynamicAgent).text();
  }

  startTraceSummary(): string {
    return `${this.value.label} companion agent turn을 시작합니다.`;
  }

  completionSummary(): string {
    return `${this.value.label} companion agent turn을 완료했습니다.`;
  }

  snapshot(): CompanionAgentTurnProfileReviewSnapshot {
    return {
      ...cloneCompanion(this.value),
      hasDynamicAgent: this.hasDynamicAgent(),
      startTraceSummary: this.startTraceSummary(),
      completionSummary: this.completionSummary(),
    };
  }
}

export class CompanionAgentContextBlock {
  private constructor(private readonly context: CompanionAgentTurnContextItem) {}

  static from(context: CompanionAgentTurnContextItem): CompanionAgentContextBlock {
    return new CompanionAgentContextBlock(cloneContextItem(context));
  }

  text(): string {
    return [
      `[${this.context.kind}] ${this.context.label}`,
      this.context.path ? `path: ${this.context.path}` : undefined,
      this.context.excerpt ? `excerpt: ${this.context.excerpt}` : undefined,
      this.context.content ? `content:\n${this.context.content}` : undefined,
    ]
      .filter(Boolean)
      .join('\n');
  }
}

export class CompanionAgentContextPresence {
  private constructor(private readonly contexts: readonly CompanionAgentTurnContextItem[]) {}

  static from(contexts: readonly CompanionAgentTurnContextItem[]): CompanionAgentContextPresence {
    return new CompanionAgentContextPresence(contexts.map(cloneContextItem));
  }

  hasSelectedContext(): boolean {
    return this.contexts.length > 0;
  }

  message(): string {
    if (!this.hasSelectedContext()) return '전달된 추가 컨텍스트가 없습니다.';
    return this.contexts
      .map(context => CompanionAgentContextBlock.from(context).text())
      .join('\n\n---\n\n');
  }

  snapshot(): CompanionAgentContextPresenceSnapshot {
    return {
      contextCount: this.contexts.length,
      hasSelectedContext: this.hasSelectedContext(),
    };
  }
}

export class CompanionDynamicAgentInstruction {
  private constructor(private readonly dynamicAgent?: DynamicAgentDescriptor) {}

  static from(dynamicAgent: DynamicAgentDescriptor | undefined): CompanionDynamicAgentInstruction {
    return new CompanionDynamicAgentInstruction(
      dynamicAgent ? cloneDynamicAgent(dynamicAgent) : undefined,
    );
  }

  text(): string | undefined {
    if (!this.dynamicAgent) {
      return undefined;
    }

    return [
      '[Dynamic Agent]',
      `role: ${this.dynamicAgent.role}`,
      `purpose: ${this.dynamicAgent.purpose}`,
      `runtimeSkills: ${this.runtimeSkillsLabel()}`,
      `knowledgeRefs: ${this.knowledgeRefsLabel()}`,
      `allowedTools: ${this.allowedToolsLabel()}`,
      `deniedCapabilities: ${this.deniedCapabilitiesLabel()}`,
    ].join('\n');
  }

  private runtimeSkillsLabel(): string {
    return this.dynamicAgent?.runtimeSkills?.map(skill => skill.name).join(', ') || 'none';
  }

  private knowledgeRefsLabel(): string {
    return (
      this.dynamicAgent?.runtimeSkills
        ?.flatMap(skill => skill.knowledgeRefs ?? [])
        .filter((reference, index, references) => references.indexOf(reference) === index)
        .join(', ') || 'none'
    );
  }

  private allowedToolsLabel(): string {
    return this.dynamicAgent?.allowedTools.join(', ') || 'none';
  }

  private deniedCapabilitiesLabel(): string {
    return this.dynamicAgent?.deniedCapabilities.join(', ') || 'none';
  }
}

const cloneChatInput = <TToolPolicy, TRuntimeSandbox>(
  chatInput: CompanionAgentTurnChatInput<TToolPolicy, TRuntimeSandbox>,
): CompanionAgentTurnChatInput<TToolPolicy, TRuntimeSandbox> => ({
  ...chatInput,
  messages: chatInput.messages.map(message => ({ ...message })),
  toolPolicy: cloneUnknown(chatInput.toolPolicy) as TToolPolicy | undefined,
  runtimeSandbox: cloneUnknown(chatInput.runtimeSandbox) as TRuntimeSandbox | undefined,
});

export class CompanionAgentPreparedTurn<TToolPolicy = unknown, TRuntimeSandbox = unknown> {
  private constructor(
    private readonly value: CompanionAgentTurnPreparationSnapshot<TToolPolicy, TRuntimeSandbox>,
  ) {}

  static from<TToolPolicy = unknown, TRuntimeSandbox = unknown>(
    snapshot: CompanionAgentTurnPreparationSnapshot<TToolPolicy, TRuntimeSandbox>,
  ): CompanionAgentPreparedTurn<TToolPolicy, TRuntimeSandbox> {
    return new CompanionAgentPreparedTurn({
      chatInput: cloneChatInput(snapshot.chatInput),
      traceSummary: snapshot.traceSummary,
      outputSummary: snapshot.outputSummary,
    });
  }

  chatInput(): CompanionAgentTurnChatInput<TToolPolicy, TRuntimeSandbox> {
    return cloneChatInput(this.value.chatInput);
  }

  traceSummary(): string {
    return this.value.traceSummary;
  }

  outputSummary(): string {
    return this.value.outputSummary;
  }

  snapshot(): CompanionAgentTurnPreparationSnapshot<TToolPolicy, TRuntimeSandbox> {
    return {
      chatInput: this.chatInput(),
      traceSummary: this.value.traceSummary,
      outputSummary: this.value.outputSummary,
    };
  }
}

export class CompanionAgentTurnPreparationPlan<TToolPolicy = unknown, TRuntimeSandbox = unknown> {
  private constructor(
    private readonly input: PrepareCompanionAgentTurnPlanInput<TToolPolicy, TRuntimeSandbox>,
  ) {}

  static from<TToolPolicy = unknown, TRuntimeSandbox = unknown>(
    input: PrepareCompanionAgentTurnPlanInput<TToolPolicy, TRuntimeSandbox>,
  ): CompanionAgentTurnPreparationPlan<TToolPolicy, TRuntimeSandbox> {
    return new CompanionAgentTurnPreparationPlan(clonePlanInput(input));
  }

  preparedTurn(): CompanionAgentPreparedTurn<TToolPolicy, TRuntimeSandbox> {
    const contextPresence = this.contextPresence();
    const companion = this.profile();
    const system = [
      this.input.systemPreamble,
      '당신은 Collab dynamic workflow의 companion sub-agent입니다.',
      '전체 대화가 아니라 전달된 handoff/context와 instruction만 근거로 작업하세요.',
      '다른 agent의 숨은 추론을 가정하지 말고, 불확실한 부분은 명시하세요.',
      dynamicWorkflowExpectedOutputOf(companion.expectedOutput()).companionInstruction(),
      companion.dynamicAgentInstruction(),
    ]
      .filter(Boolean)
      .join('\n\n');

    const user = [
      `[Companion Run]\nlabel: ${companion.label()}\npurpose: ${companion.purpose()}`,
      `[Instruction]\n${companion.instruction()}`,
      `[Selected Context]\n${contextPresence.message()}`,
    ].join('\n\n');

    return CompanionAgentPreparedTurn.from({
      chatInput: {
        system,
        messages: [{ role: 'user', content: user }],
        model: this.input.model,
        reasoningEffort: this.input.reasoningEffort,
        toolPolicy: this.input.toolPolicy,
        runtimeSandbox: this.input.runtimeSandbox,
      },
      traceSummary: companion.startTraceSummary(),
      outputSummary: companion.completionSummary(),
    });
  }

  prepare(): CompanionAgentTurnPreparationSnapshot<TToolPolicy, TRuntimeSandbox> {
    return this.preparedTurn().snapshot();
  }

  contextPresence(): CompanionAgentContextPresence {
    return CompanionAgentContextPresence.from(this.input.context);
  }

  profile(): CompanionAgentTurnProfile {
    return CompanionAgentTurnProfile.from(this.input.companion);
  }
}

const clonePlanInput = <TToolPolicy, TRuntimeSandbox>(
  input: PrepareCompanionAgentTurnPlanInput<TToolPolicy, TRuntimeSandbox>,
): PrepareCompanionAgentTurnPlanInput<TToolPolicy, TRuntimeSandbox> => ({
  ...input,
  companion: cloneCompanion(input.companion),
  context: input.context.map(cloneContextItem),
  toolPolicy: cloneUnknown(input.toolPolicy) as TToolPolicy | undefined,
  runtimeSandbox: cloneUnknown(input.runtimeSandbox) as TRuntimeSandbox | undefined,
});

const cloneCompanion = (
  companion: CompanionAgentTurnProfileSnapshot,
): CompanionAgentTurnProfileSnapshot => ({
  ...companion,
  dynamicAgent: companion.dynamicAgent ? cloneDynamicAgent(companion.dynamicAgent) : undefined,
});

const cloneDynamicAgent = (dynamicAgent: DynamicAgentDescriptor): DynamicAgentDescriptor => ({
  ...dynamicAgent,
  allowedContextKinds: [...dynamicAgent.allowedContextKinds],
  allowedTools: [...dynamicAgent.allowedTools],
  deniedCapabilities: [...dynamicAgent.deniedCapabilities],
  runtimeSkills: dynamicAgent.runtimeSkills?.map(skill => ({
    ...skill,
    knowledgeRefs: [...(skill.knowledgeRefs ?? [])],
    successEvidence: [...skill.successEvidence],
    stopConditions: [...skill.stopConditions],
    effectClaims: skill.effectClaims.map(claim => ({ ...claim })),
  })),
});

const cloneContextItem = (
  context: CompanionAgentTurnContextItem,
): CompanionAgentTurnContextItem => ({ ...context });

const cloneUnknown = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(item => cloneUnknown(item));
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, cloneUnknown(entry)]),
    );
  }
  return value;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object';
