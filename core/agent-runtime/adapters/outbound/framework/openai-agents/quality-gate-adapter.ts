import type { OutputGuardrail, TextOutput } from '@openai/agents';
import type { QualityGate } from '../../../../domain/index.js';
import type { AgentRuntimeContext } from './types.js';

export const toOutputGuardrail = (gate: QualityGate): OutputGuardrail<TextOutput, AgentRuntimeContext> => {
  switch (gate.kind) {
    case 'output_format':
      return {
        name: `gate-output-format-${gate.id}`,
        execute: async ({ agentOutput }) => {
          const text = typeof agentOutput === 'string' ? agentOutput : JSON.stringify(agentOutput);
          const looksLikeJson = text.trimStart().startsWith('{') || text.trimStart().startsWith('[');
          if (looksLikeJson) {
            try { JSON.parse(text); } catch {
              return { tripwireTriggered: true, outputInfo: { reason: 'JSON parse failed' } };
            }
          }
          return { tripwireTriggered: false, outputInfo: null };
        },
      };

    case 'scope_boundary':
      return {
        name: `gate-scope-boundary-${gate.id}`,
        execute: async ({ agentOutput, context }) => {
          const runtimeCtx = context.context as AgentRuntimeContext | null;
          if (!runtimeCtx) return { tripwireTriggered: false, outputInfo: null };
          const text = typeof agentOutput === 'string' ? agentOutput : JSON.stringify(agentOutput);
          const allowedScopes = runtimeCtx.workAreaIds;
          const filePathPattern = /src\/modules\/([a-z-]+)/g;
          let match: RegExpExecArray | null;
          while ((match = filePathPattern.exec(text)) !== null) {
            if (!allowedScopes.includes(match[1])) {
              return { tripwireTriggered: true, outputInfo: { reason: `scope_boundary: ${match[1]}` } };
            }
          }
          return { tripwireTriggered: false, outputInfo: null };
        },
      };

    case 'token_budget':
      return {
        name: `gate-token-budget-${gate.id}`,
        execute: async () => ({ tripwireTriggered: false, outputInfo: null }),
      };

    case 'coordination_threshold':
      return {
        name: `gate-coordination-${gate.id}`,
        execute: async ({ context }) => {
          const runtimeCtx = context.context as AgentRuntimeContext | null;
          if (!runtimeCtx) return { tripwireTriggered: false, outputInfo: null };
          const threshold = (gate.config['threshold'] as number | undefined) ?? 3;
          if (runtimeCtx.coordinationCount >= threshold) {
            return { tripwireTriggered: true, outputInfo: { reason: 'coordination_threshold exceeded' } };
          }
          return { tripwireTriggered: false, outputInfo: null };
        },
      };
  }
};
