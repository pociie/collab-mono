import type { AgentDefinition, AgentTier } from '../../../domain/index.js';
import type { WorkflowDeclaration } from '../../../domain/index.js';
import type { HarnessMetricConfig } from '../../../domain/index.js';
import type { WorkflowQualityProfile } from '../../../domain/index.js';
import type { HarnessQualityDashboard } from '../../../domain/index.js';
import type { QualitySignal, HarnessMetricId } from '../../../domain/index.js';

export interface AgentDefinitionRepository {
  findById(id: string): AgentDefinition | undefined;
  findByTier(tier: AgentTier): AgentDefinition[];
  findByBaseAgent(baseAgentId: string): AgentDefinition[];
  save(agent: AgentDefinition): void;
}

export interface WorkflowDeclarationRepository {
  findById(id: string): WorkflowDeclaration | undefined;
  findAll(): WorkflowDeclaration[];
  save(decl: WorkflowDeclaration): void;
}

export interface HarnessMetricConfigRepository {
  findAll(): HarnessMetricConfig[];
  saveAll(configs: HarnessMetricConfig[]): void;
}

export interface WorkflowQualityProfileRepository {
  findByDeclaration(declarationId: string): WorkflowQualityProfile | undefined;
  findAll(): WorkflowQualityProfile[];
  save(profile: WorkflowQualityProfile): void;
}

export interface HarnessQualityDashboardRepository {
  find(): HarnessQualityDashboard | undefined;
  save(dashboard: HarnessQualityDashboard): void;
}

// 기존 파이프라인(services/provenance)에서 신호를 읽는 읽기 전용 포트
export type RawSignalData = {
  metricId: HarnessMetricId;
  value: number;
  capturedAt: Date;
};

export interface HarnessSignalGateway {
  fetchSignals(input: {
    modules: ('DOCS' | 'MISSION' | 'GOAL' | 'WORKFLOW')[];
    metricIds: HarnessMetricId[];
    since: Date;
  }): Promise<RawSignalData[]>;
}
