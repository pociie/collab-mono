import { describe, expect, it } from 'vitest';
import {
  PromptRunRoutingKnowledgeEvidenceProjection,
  type PromptRunRuntimeKnowledgeContext,
} from '../index.js';

const knowledge = (
  input: Partial<PromptRunRuntimeKnowledgeContext> = {},
): PromptRunRuntimeKnowledgeContext => ({
  provider: 'lightrag',
  documentCount: 1,
  policyHints: [],
  documents: [{
    id: 'doc-1',
    title: 'Workspace permission gates',
    tags: ['permission-gate'],
    policyHints: [],
    score: 1.3,
  }],
  ...input,
});

describe('PromptRunRoutingKnowledgeEvidenceProjection', () => {
  it('projects permission gate routing knowledge into runtime workflow evidence', () => {
    expect(PromptRunRoutingKnowledgeEvidenceProjection
      .from(knowledge())
      .runtimeWorkflowEvidence())
      .toEqual([{
        id: 'doc-1',
        source: 'lightrag',
        supportsRoleNeeds: ['risk_reviewer'],
        supportsCapabilities: ['risk.review'],
        requiredContextKinds: ['workspace_file'],
        riskSignals: ['permission_gate'],
        verificationSignals: [],
        confidence: 1,
        summary: 'Workspace permission gates',
      }]);
  });

  it('combines policy hints and tags into role, capability, risk, and verification evidence', () => {
    const evidence = PromptRunRoutingKnowledgeEvidenceProjection.from(knowledge({
      provider: 'local_manifest',
      policyHints: ['known_failure_should_be_used_as_regression_evidence'],
      documents: [{
        id: 'doc-2',
        title: 'Design and regression plan',
        tags: ['design-artifact', 'plan-inspection'],
        policyHints: ['tool_execution_should_be_reflected_in_route_contract'],
        score: 0.02,
      }],
    })).runtimeWorkflowEvidence();

    expect(evidence[0]).toMatchObject({
      source: 'local_manifest',
      supportsRoleNeeds: ['design_reviewer', 'risk_reviewer', 'test_planner'],
      supportsCapabilities: ['design.review', 'tool.policy.review', 'test.plan', 'implementation.plan'],
      requiredContextKinds: ['mission_doc', 'tool_result'],
      riskSignals: ['tool_policy'],
      verificationSignals: ['known_failure_regression'],
      confidence: 0.1,
    });
  });

  it('does not create evidence when routing knowledge is unavailable', () => {
    expect(PromptRunRoutingKnowledgeEvidenceProjection.from(knowledge({
      provider: 'none',
      documentCount: 0,
      documents: [],
    })).runtimeWorkflowEvidence()).toEqual([]);
  });
});
