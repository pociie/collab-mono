import { Injectable } from '@nestjs/common';
import { friendlyAIErrorMessage } from '../../services/errors.js';
import type {
  ApprovalRequestDto,
  OrchestratorRunDto,
  PendingWorkspaceApproval,
  RunTraceEventDto,
  SubAgentRunDto,
} from '../../services/types.js';
import {
  applyWorkspaceEditPlan,
  summarizeGitDiff,
} from '../../services/workspace-edit/workspace-edit-application.js';

export type ApprovalWorkflowClientPort = {
  emit(event: string, payload: unknown): void;
};

export type ApprovalWorkflowRunPort<Client extends ApprovalWorkflowClientPort> = {
  getSubAgentRun(id: string): SubAgentRunDto | undefined;
  getOrchestratorRun(id: string): OrchestratorRunDto | undefined;
  isCancelled(...runs: Array<OrchestratorRunDto | SubAgentRunDto | undefined>): boolean;
  updateSubAgentRun(
    client: Client,
    run: SubAgentRunDto,
    patch: Partial<SubAgentRunDto>,
  ): SubAgentRunDto;
  updateOrchestratorRun(
    client: Client,
    run: OrchestratorRunDto,
    patch: Partial<OrchestratorRunDto>,
  ): OrchestratorRunDto;
  emitRunTrace(client: Client, event: Omit<RunTraceEventDto, 'id' | 'ts'>): RunTraceEventDto;
  maybeEmitConsensusTrace(client: Client, orchestratorRun: OrchestratorRunDto): void;
};

function replyChunks(text: string): string[] {
  const chunks = text.match(/[\s\S]{1,180}/g) ?? [];
  return chunks.length > 0 ? chunks : [text];
}

@Injectable()
export class WorkspaceApprovalWorkflowService {
  reject<Client extends ApprovalWorkflowClientPort>(
    client: Client,
    approval: ApprovalRequestDto,
    pending: PendingWorkspaceApproval,
    runs: ApprovalWorkflowRunPort<Client>,
  ): void {
    const subAgentRun = runs.getSubAgentRun(approval.subAgentRunId);
    const orchestratorRun = runs.getOrchestratorRun(approval.orchestratorRunId);
    if (subAgentRun) {
      runs.updateSubAgentRun(client, subAgentRun, {
        status: 'cancelled',
        completedAt: Date.now(),
        output: { kind: 'error', summary: '사용자가 권한 확인을 거부했습니다.' },
      });
    }
    if (orchestratorRun) {
      runs.updateOrchestratorRun(client, orchestratorRun, {
        status: 'cancelled',
        completedAt: Date.now(),
        finalAnswer: '사용자가 권한 확인을 거부해 작업을 중단했습니다.',
      });
    }
    client.emit('chat_reply_error', {
      message: '사용자가 권한 확인을 거부해 작업을 중단했습니다.',
      requestRef: pending.requestRef,
      taskRef: pending.taskRef ? { ...pending.taskRef, status: 'failed' } : undefined,
    });
  }

  async accept<Client extends ApprovalWorkflowClientPort>(
    client: Client,
    pending: PendingWorkspaceApproval,
    runs: ApprovalWorkflowRunPort<Client>,
  ): Promise<void> {
    const approval = pending.approval;
    const subAgentRun = runs.getSubAgentRun(approval.subAgentRunId);
    const orchestratorRun = runs.getOrchestratorRun(approval.orchestratorRunId);
    if (!subAgentRun || !orchestratorRun) {
      client.emit('chat_reply_error', {
        message: '승인된 작업을 찾을 수 없습니다.',
        requestRef: pending.requestRef,
        taskRef: pending.taskRef ? { ...pending.taskRef, status: 'failed' } : undefined,
      });
      return;
    }
    if (runs.isCancelled(orchestratorRun, subAgentRun)) return;
    runs.updateSubAgentRun(client, subAgentRun, {
      status: 'running',
      output: {
        kind: 'structured',
        summary: '사용자 승인을 받아 보존된 작업 컨텍스트로 재개합니다.',
        data: pending.plan,
      },
    });

    runs.emitRunTrace(client, {
      runId: subAgentRun.id,
      runKind: 'sub_agent',
      type: 'file_edit',
      status: 'running',
      summary: '사용자 승인을 받아 워크스페이스 파일 작성을 시작합니다.',
    });

    try {
      const applied = await applyWorkspaceEditPlan(
        pending.workspacePath,
        pending.plan,
      );
      for (const path of applied.relativePaths) {
        client.emit('chat_trace_event', {
          event: {
            type: 'workspace_file_edit',
            action: 'create',
            path,
            status: 'success',
            summary: '파일을 워크스페이스에 기록했습니다.',
          },
          requestRef: pending.requestRef,
          taskRef: pending.taskRef ? { ...pending.taskRef, status: 'running' } : undefined,
        });
        runs.emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'file_edit',
          status: 'success',
          summary: path,
        });
      }
      client.emit('chat_trace_event', {
        event: {
          type: 'file',
          action: 'edited',
          count: applied.relativePaths.length,
          paths: applied.relativePaths,
        },
        requestRef: pending.requestRef,
        taskRef: pending.taskRef ? { ...pending.taskRef, status: 'running' } : undefined,
      });
      const diff = await summarizeGitDiff(pending.workspacePath, applied.relativePaths);
      client.emit('chat_trace_event', {
        event: {
          type: 'git_diff',
          status: diff.files.length > 0 ? 'success' : 'failed',
          summary: diff.summary,
          files: diff.files,
        },
        requestRef: pending.requestRef,
        taskRef: pending.taskRef ? { ...pending.taskRef, status: 'running' } : undefined,
      });
      runs.emitRunTrace(client, {
        runId: subAgentRun.id,
        runKind: 'sub_agent',
        type: 'verification',
        status: diff.files.length > 0 ? 'success' : 'failed',
        summary: `git diff: ${diff.summary}`,
        detail: diff.files,
      });

      const reply = [
        pending.plan.summary || '워크스페이스 파일 작성을 완료했습니다.',
        '',
        applied.relativePaths.length > 0
          ? `작성/수정한 파일:\n${applied.relativePaths.map(path => `- ${path}`).join('\n')}`
          : '작성된 파일이 없습니다.',
        pending.plan.verification?.length
          ? `\n확인 방법:\n${pending.plan.verification.map(step => `- ${step}`).join('\n')}`
          : '',
      ].filter(Boolean).join('\n');

      for (const delta of replyChunks(reply)) {
        client.emit('chat_reply_delta', {
          delta,
          requestRef: pending.requestRef,
          taskRef: pending.taskRef ? { ...pending.taskRef, status: 'running' } : undefined,
        });
      }

      runs.updateSubAgentRun(client, subAgentRun, {
        status: 'completed',
        completedAt: Date.now(),
        output: {
          kind: 'workspace_edit',
          summary: pending.plan.summary,
          content: reply,
          data: { files: applied.relativePaths, verification: pending.plan.verification ?? [] },
        },
      });
      runs.emitRunTrace(client, {
        runId: subAgentRun.id,
        runKind: 'sub_agent',
        type: 'output_created',
        status: 'success',
        summary: '워크스페이스 파일 작성 작업을 완료했습니다.',
        detail: { files: applied.relativePaths },
      });
      runs.maybeEmitConsensusTrace(client, orchestratorRun);
      runs.updateOrchestratorRun(client, orchestratorRun, {
        status: 'completed',
        completedAt: Date.now(),
        finalAnswer: reply,
      });
      client.emit('chat_reply', {
        content: reply,
        requestRef: pending.requestRef,
        taskRef: pending.taskRef ? { ...pending.taskRef, status: 'completed' } : undefined,
        completedAt: Date.now(),
      });
    } catch (err) {
      const message = friendlyAIErrorMessage(err);
      runs.updateSubAgentRun(client, subAgentRun, {
        status: 'failed',
        completedAt: Date.now(),
        output: { kind: 'error', summary: message },
      });
      runs.updateOrchestratorRun(client, orchestratorRun, {
        status: 'failed',
        completedAt: Date.now(),
        finalAnswer: message,
      });
      runs.emitRunTrace(client, {
        runId: subAgentRun.id,
        runKind: 'sub_agent',
        type: 'error',
        status: 'failed',
        summary: message,
      });
      client.emit('chat_reply_error', {
        message,
        requestRef: pending.requestRef,
        taskRef: pending.taskRef ? { ...pending.taskRef, status: 'failed' } : undefined,
      });
    }
  }
}
