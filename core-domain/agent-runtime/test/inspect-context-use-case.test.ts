import { describe, expect, it } from 'vitest';
import {
  createInspectContextUseCase,
  DefaultRuntimeContextInspectionReportAssembler,
  type RuntimeContextInspectionReportAssembly,
} from '../application/use-cases/inspect-context-use-case.js';

describe('createInspectContextUseCase', () => {
  it('projects deterministic runtime context inspection reports', () => {
    const report = createInspectContextUseCase().conduct({
      requestRefId: 'request-1',
      agentRole: 'orchestrator',
      toolPolicy: { workspaceEdit: 'proposalOnly' },
      loadedContext: [
        { kind: 'workspace_directory', label: 'src', path: '/workspace/src', excerpt: 'App.tsx' },
      ],
      intent: 'workspace_edit',
    });

    expect(report.status).toBe('sufficient');
    expect(report.missingContext).toEqual([]);
    expect(report.traceSummary).toContain('Context 충분');
  });

  it('keeps report collections isolated across conduct calls', () => {
    const useCase = createInspectContextUseCase();
    const firstReport = useCase.conduct({
      requestRefId: 'request-1',
      agentRole: 'sub_agent',
      toolPolicy: { workspaceEdit: 'disabled', providerNativeTools: 'allowed' },
      loadedContext: [
        { kind: 'workspace_file', label: '.env', path: '/workspace/.env', excerpt: 'TOKEN=secret' },
      ],
    });

    (firstReport.riskyContext as Array<{ code: string; message: string }>).push({
      code: 'mutated',
      message: 'mutated',
    });

    expect(useCase.conduct({
      requestRefId: 'request-1',
      agentRole: 'sub_agent',
      toolPolicy: { workspaceEdit: 'disabled', providerNativeTools: 'allowed' },
      loadedContext: [
        { kind: 'workspace_file', label: '.env', path: '/workspace/.env', excerpt: 'TOKEN=secret' },
      ],
    }).riskyContext.map(finding => finding.code)).toEqual([
      'provider_native_tools_enabled',
      'sensitive_ref',
    ]);
  });

  it('assembles inspection reports through an injected collaborator', () => {
    const received: unknown[] = [];
    const defaultAssembler = new DefaultRuntimeContextInspectionReportAssembler();
    const reportAssembler: RuntimeContextInspectionReportAssembly = {
      assemble(input) {
        received.push({
          status: input.outcome.status(),
          hasDeficiency: input.outcome.hasDeficiency(),
        });
        return defaultAssembler.assemble(input);
      },
    };

    const report = createInspectContextUseCase({ reportAssembler }).conduct({
      requestRefId: 'request-2',
      agentRole: 'orchestrator',
      toolPolicy: { workspaceEdit: 'proposalOnly' },
      loadedContext: [],
      intent: 'workspace_edit',
    });

    expect(report.status).toBe('insufficient');
    expect(received).toEqual([{
      status: 'insufficient',
      hasDeficiency: true,
    }]);
  });
});
