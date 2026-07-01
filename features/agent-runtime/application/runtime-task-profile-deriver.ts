import type {
  RuntimeTaskProfile,
  RuntimeTaskProfileDerivationInput,
  RuntimeWorkflowKnowledgeEvidence,
} from '../domain/confidence/index.js';
import {
  RuntimeTaskProfileDerivation,
} from '../domain/confidence/index.js';
import {
  HandoffPackagePlanReview,
} from '../domain/handoff/index.js';
import {
  RuntimeContextRiskMaterialCandidate,
} from '../domain/context-package/index.js';
import {
  RuntimeExecutionPlan,
} from '../domain/runtime-session/index.js';
import type {
  ContextAssemblyPlan,
} from './chat-runtime-assembly.js';
import {
  chatRuntimeRouteOf,
} from './chat-runtime-policy.js';
import type {
  ContextInspectionReport,
} from './ports/inbound/inspect-context.js';
import type {
  ConfidenceVerificationSignals,
} from './ports/inbound/evaluate-execution-confidence.js';

export interface RuntimeTaskProfileDeriver {
  derive(input: {
    readonly assemblyPlan: ContextAssemblyPlan;
    readonly inspection?: ContextInspectionReport;
    readonly verificationSignals?: ConfidenceVerificationSignals;
    readonly knowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
  }): RuntimeTaskProfile;
}

export function createRuntimeTaskProfileDeriver(): RuntimeTaskProfileDeriver {
  return new DefaultRuntimeTaskProfileDeriver();
}

export class DefaultRuntimeTaskProfileDeriver implements RuntimeTaskProfileDeriver {
  constructor(
    private readonly derivationInputAssembler: RuntimeTaskProfileDerivationInputAssembly =
      new DefaultRuntimeTaskProfileDerivationInputAssembler(),
  ) {}

  derive(input: Parameters<RuntimeTaskProfileDeriver['derive']>[0]): RuntimeTaskProfile {
    const profile = RuntimeTaskProfileDerivation
      .from(this.derivationInputAssembler.assemble(input))
      .taskProfile();

    return profile.snapshot();
  }
}

export interface RuntimeTaskProfileDerivationInputAssembly {
  assemble(input: Parameters<RuntimeTaskProfileDeriver['derive']>[0]): RuntimeTaskProfileDerivationInput;
}

export class DefaultRuntimeTaskProfileDerivationInputAssembler
implements RuntimeTaskProfileDerivationInputAssembly {
  assemble(input: Parameters<RuntimeTaskProfileDeriver['derive']>[0]): RuntimeTaskProfileDerivationInput {
    return RuntimeTaskProfileDerivationMaterial.from(input).derivationInput();
  }
}

class RuntimeTaskProfileDerivationMaterial {
  private constructor(private readonly input: {
    readonly assemblyPlan: ContextAssemblyPlan;
    readonly inspection?: ContextInspectionReport;
    readonly verificationSignals?: ConfidenceVerificationSignals;
    readonly knowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
  }) {}

  static from(input: {
    readonly assemblyPlan: ContextAssemblyPlan;
    readonly inspection?: ContextInspectionReport;
    readonly verificationSignals?: ConfidenceVerificationSignals;
    readonly knowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
  }): RuntimeTaskProfileDerivationMaterial {
    return new RuntimeTaskProfileDerivationMaterial(input);
  }

  derivationInput(): RuntimeTaskProfileDerivationInput {
    const { assemblyPlan } = this.input;
    const runtimeExecution = RuntimeExecutionPlan.fromSnapshot(assemblyPlan.runtimeExecution);
    return {
      routeKind: assemblyPlan.route,
      output: runtimeExecution.output().taskProfileMaterial(),
      routeRequirement: chatRuntimeRouteOf(assemblyPlan.route).requirement(),
      toolPolicy: assemblyPlan.policy.toolPolicy,
      toolLoads: assemblyPlan.toolLoads,
      mcpLoads: assemblyPlan.mcpLoads,
      assistantHookLoads: assemblyPlan.assistantHookLoads,
      contextLoads: assemblyPlan.contextLoads,
      handoff: this.handoffCarryoverMaterial(),
      inspection: this.inspectionRiskMaterial(),
      verificationSignals: this.input.verificationSignals,
      knowledgeEvidence: this.input.knowledgeEvidence,
    };
  }

  private handoffCarryoverMaterial(): RuntimeTaskProfileDerivationInput['handoff'] {
    return HandoffPackagePlanReview
      .fromOptionalPlan(this.input.assemblyPlan.handoff)
      ?.carryoverMaterial();
  }

  private inspectionRiskMaterial(): RuntimeTaskProfileDerivationInput['inspection'] {
    return RuntimeContextRiskMaterialCandidate
      .fromOptionalInspection(this.input.inspection)
      .material();
  }
}
