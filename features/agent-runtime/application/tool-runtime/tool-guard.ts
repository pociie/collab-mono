import {
  DefaultToolGuardPolicy,
  type ToolGuardDecision,
  type ToolResultGuardDecision as DomainToolResultGuardDecision,
} from '../../domain/tooling/index.js';
import type { AgentToolPlanItem, AgentToolResult } from './tool-runtime.js';

export type {
  ToolGuardDecision,
};

export type ToolResultGuardDecision = DomainToolResultGuardDecision<AgentToolResult>;

const defaultToolGuardPolicy = new DefaultToolGuardPolicy();

export function validateToolInput(item: AgentToolPlanItem): ToolGuardDecision {
  return defaultToolGuardPolicy.validateInput(item);
}

export function validateToolResult(result: AgentToolResult): ToolResultGuardDecision {
  return defaultToolGuardPolicy.validateResult(result);
}

export function blockedToolResult(
  item: AgentToolPlanItem,
  guard: ToolGuardDecision,
): AgentToolResult {
  return defaultToolGuardPolicy.blockedResult(item, guard) as AgentToolResult;
}
