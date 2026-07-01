import type {
  NegotiationSession,
  RunNegotiationSession,
  RunNegotiationSessionInput,
} from '../ports/inbound/run-negotiation-session.js';
import {
  RuntimeNegotiationSessionOpening,
  type RuntimeNegotiationPolicy,
} from '../../domain/runtime-session/index.js';
import {
  SystemRuntimeClock,
  type RuntimeClock,
} from '../runtime-clock.js';

export interface RuntimeNegotiationSessionOpener {
  open(input: RunNegotiationSessionInput): NegotiationSession;
}

export interface RuntimeNegotiationSessionMaterialAssembly {
  assemble(input: {
    readonly request: RunNegotiationSessionInput;
    readonly policy: RuntimeNegotiationPolicy;
    readonly clock: RuntimeClock;
  }): RuntimeNegotiationSessionMaterial;
}

export class DefaultRuntimeNegotiationSessionMaterialAssembler
implements RuntimeNegotiationSessionMaterialAssembly {
  assemble(input: {
    readonly request: RunNegotiationSessionInput;
    readonly policy: RuntimeNegotiationPolicy;
    readonly clock: RuntimeClock;
  }): RuntimeNegotiationSessionMaterial {
    return RuntimeNegotiationSessionMaterial.from(input);
  }
}

export type RunNegotiationSessionUseCaseDependencies =
  | {
      readonly opener: RuntimeNegotiationSessionOpener;
      readonly policy?: never;
      readonly materialAssembler?: never;
      readonly clock?: never;
    }
  | {
      readonly policy: RuntimeNegotiationPolicy;
      readonly opener?: never;
      readonly materialAssembler?: RuntimeNegotiationSessionMaterialAssembly;
      readonly clock?: RuntimeClock;
    };

export function createRunNegotiationSessionUseCase(
  input: RunNegotiationSessionUseCaseDependencies,
): RunNegotiationSession {
  const opener = negotiationSessionOpener(input);

  return {
    conduct(input: RunNegotiationSessionInput): NegotiationSession {
      return opener.open(input);
    },
  };
}

const negotiationSessionOpener = (
  input: RunNegotiationSessionUseCaseDependencies,
): RuntimeNegotiationSessionOpener => {
  if (input.opener) return input.opener;
  return new RuntimeNegotiationSessionRunner(input.policy, input.materialAssembler, input.clock);
};

export class RuntimeNegotiationSessionRunner implements RuntimeNegotiationSessionOpener {
  constructor(
    private readonly policy: RuntimeNegotiationPolicy,
    private readonly materialAssembler: RuntimeNegotiationSessionMaterialAssembly =
      new DefaultRuntimeNegotiationSessionMaterialAssembler(),
    private readonly clock: RuntimeClock = new SystemRuntimeClock(),
  ) {}

  open(input: RunNegotiationSessionInput): NegotiationSession {
    return this.materialAssembler.assemble({
      request: input,
      policy: this.policy,
      clock: this.clock,
    }).session();
  }
}

export class RuntimeNegotiationSessionMaterial {
  private constructor(private readonly input: {
    readonly request: RunNegotiationSessionInput;
    readonly policy: RuntimeNegotiationPolicy;
    readonly clock: RuntimeClock;
  }) {}

  static from(input: {
    readonly request: RunNegotiationSessionInput;
    readonly policy: RuntimeNegotiationPolicy;
    readonly clock: RuntimeClock;
  }): RuntimeNegotiationSessionMaterial {
    return new RuntimeNegotiationSessionMaterial(input);
  }

  session(): NegotiationSession {
    const openingPlan = RuntimeNegotiationSessionOpening.forRequest({
      source: this.input.request,
      policy: this.input.policy,
      createdAt: this.createdAt(),
    }).openingPlan();

    return {
      ...openingPlan.snapshot(),
      consensus: this.input.request.consensus,
    };
  }

  private createdAt(): number {
    return this.input.request.createdAt ?? this.input.clock.nowMs();
  }
}
