import type { OutputGuardrail, TextOutput } from '@openai/agents';
import type { QualityGate } from '../../../../domain/quality/quality-gate.js';
import type { AgentRuntimeContext } from './types.js';

function extractPathRefs(text: string): string[] {
  const matches = text.match(/(?:^|\s)([./\w-]+\/[\w./-]+|[\w-]+\.(?:ts|tsx|js|jsx|mjs|md|json|css|scss|yaml|yml|html))/g) ?? [];
  return matches.map(match => match.trim()).filter(Boolean);
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function pathScopeRules(value: unknown): Record<string, readonly string[]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value)
    .map(([prefix, scopes]) => [prefix, stringArray(scopes)])
    .filter(([, scopes]) => scopes.length > 0));
}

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
          const allowedPathPrefixes = stringArray(gate.config['allowedPathPrefixes']);
          const rules = pathScopeRules(gate.config['pathScopeRules']);
          const workAreas = new Set(runtimeCtx.workAreaIds);
          for (const path of extractPathRefs(text)) {
            if (allowedPathPrefixes.length > 0 && !allowedPathPrefixes.some(prefix => path.startsWith(prefix))) {
              return { tripwireTriggered: true, outputInfo: { reason: `scope_boundary:path:${path}` } };
            }
            for (const [prefix, scopes] of Object.entries(rules)) {
              if (path.startsWith(prefix) && !scopes.some(scope => workAreas.has(scope))) {
                return { tripwireTriggered: true, outputInfo: { reason: `scope_boundary:${path}:${scopes.join('|')}` } };
              }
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
