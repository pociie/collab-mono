import { describe, expect, it } from 'vitest';
import type { ContextAssemblyPlan, HandoffContextPackage } from '../application/chat-runtime-assembly.js';
import type {
  BuildHandoffContextPackagePlanInput,
  BuildHandoffContextPackagePlanOutput,
  MaterializeHandoffContextPackageInput,
} from '../application/ports/inbound/build-handoff-context-package.js';
import {
  HandoffPackagePlanBuilder,
  type HandoffPackagePlanningOutputAssembly,
  type HandoffPackagePlanOpenInputAssembly,
} from '../application/handoff-package-planning.js';
import {
  createBuildHandoffContextPackageUseCase,
  type HandoffContextPackageMaterialization,
  type HandoffContextPackagePlanner,
} from '../application/use-cases/build-handoff-context-package-use-case.js';

describe('createBuildHandoffContextPackageUseCase', () => {
  it('delegates planning and materialization through the handoff package runner', () => {
    const planInput = {
      assemblyInput: {},
      contextLoads: [],
      outputContract: { kind: 'text' },
      selectedCapabilities: [],
    } as unknown as BuildHandoffContextPackagePlanInput;
    const planOutput: BuildHandoffContextPackagePlanOutput = {
      filteredRefs: {
        reused: [],
        stale: [],
        rejected: [],
      },
      sufficiency: {
        status: 'ready',
        blockers: [],
      },
      budgetSummary: {
        initialContextRefCount: 0,
        reusableContextRefCount: 0,
        staleContextRefCount: 0,
        rejectedContextRefCount: 0,
      },
    };
    const materializeInput = {
      assemblyPlan: { id: 'assembly-1' } as ContextAssemblyPlan,
    } satisfies MaterializeHandoffContextPackageInput;
    const materialized = { id: 'handoff-package-1' } as unknown as HandoffContextPackage;
    const received: {
      plan?: BuildHandoffContextPackagePlanInput;
      materialize?: MaterializeHandoffContextPackageInput;
    } = {};
    const planner: HandoffContextPackagePlanner = {
      plan(input) {
        received.plan = input;
        return planOutput;
      },
    };
    const materializer: HandoffContextPackageMaterialization = {
      materialize(input) {
        received.materialize = input;
        return materialized;
      },
    };
    const useCase = createBuildHandoffContextPackageUseCase({ planner, materializer });

    expect(useCase.plan(planInput)).toBe(planOutput);
    expect(useCase.materialize(materializeInput)).toBe(materialized);
    expect(received).toEqual({
      plan: planInput,
      materialize: materializeInput,
    });
  });

  it('assembles the domain handoff open input through an injected assembler', () => {
    const planInput = {
      assemblyInput: {},
      contextLoads: [],
      outputContract: { kind: 'text' },
      selectedCapabilities: [],
    } as unknown as BuildHandoffContextPackagePlanInput;
    const received: BuildHandoffContextPackagePlanInput[] = [];
    const assembler: HandoffPackagePlanOpenInputAssembly = {
      assemble(input) {
        received.push(input);
        return undefined;
      },
    };
    const builder = new HandoffPackagePlanBuilder(assembler);

    expect(builder.plan(planInput)).toEqual({
      plan: undefined,
      continuationReview: undefined,
      filteredRefs: {
        reused: [],
        stale: [],
        rejected: [],
      },
      sufficiency: {
        status: 'ready',
        blockers: [],
      },
      budgetSummary: {
        initialContextRefCount: 0,
        reusableContextRefCount: 0,
        staleContextRefCount: 0,
        rejectedContextRefCount: 0,
      },
    });
    expect(received).toEqual([planInput]);
  });

  it('assembles handoff planning output through an injected assembler', () => {
    const planInput = {
      assemblyInput: {},
      contextLoads: [],
      outputContract: { kind: 'text' },
      selectedCapabilities: [],
    } as unknown as BuildHandoffContextPackagePlanInput;
    const received: unknown[] = [];
    const outputAssembler: HandoffPackagePlanningOutputAssembly = {
      assemble(input) {
        received.push({
          hasPlan: input.outcome.hasPlan(),
          filteredRefs: input.outcome.filteredRefs(),
        });
        return {
          plan: undefined,
          continuationReview: undefined,
          filteredRefs: {
            reused: [],
            stale: [],
            rejected: [{
              id: 'output-assembler-ref',
              kind: 'workspace_file',
              label: 'Output Assembler Ref',
              source: 'runtime_trace',
              freshness: 'fresh',
              reason: 'Injected output assembler rejected this ref.',
              propagation: 'never',
            }],
          },
          sufficiency: {
            status: 'blocked',
            blockers: ['Injected output assembler blocked handoff.'],
          },
          budgetSummary: {
            initialContextRefCount: 0,
            reusableContextRefCount: 0,
            staleContextRefCount: 0,
            rejectedContextRefCount: 1,
          },
        };
      },
    };
    const builder = new HandoffPackagePlanBuilder(
      { assemble: () => undefined },
      outputAssembler,
    );

    expect(builder.plan(planInput)).toMatchObject({
      filteredRefs: {
        rejected: [{
          id: 'output-assembler-ref',
        }],
      },
      sufficiency: {
        status: 'blocked',
      },
      budgetSummary: {
        rejectedContextRefCount: 1,
      },
    });
    expect(received).toEqual([expect.objectContaining({
      hasPlan: false,
      filteredRefs: {
        reused: [],
        stale: [],
        rejected: [],
      },
    })]);
  });
});
