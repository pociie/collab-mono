import { io } from 'socket.io-client';
import type {
  GoalSummaryItem,
  MissionSummaryItem,
  MissionWorkflowPlanQualification,
  WorkflowPlan,
} from '@collab/feature-agent-runtime/read-model';

const MISSION_WORKFLOW_PLAN_TIMEOUT_MS = 600_000;

export interface MissionWorkflowPlanningClientRequest {
  readonly requestId: string;
  readonly teamId: string;
  readonly missionId: string;
  readonly mission: MissionSummaryItem;
  readonly goals: readonly GoalSummaryItem[];
}

export type MissionWorkflowPlanningClientResult =
  | {
      readonly status: 'qualified';
      readonly requestId: string;
      readonly missionId: string;
      readonly plan: WorkflowPlan;
      readonly qualification: MissionWorkflowPlanQualification;
    }
  | {
      readonly status: 'rejected';
      readonly requestId: string;
      readonly missionId: string;
      readonly qualification: MissionWorkflowPlanQualification;
    };

export function requestMissionWorkflowPlan(
  request: MissionWorkflowPlanningClientRequest,
  namespace = '/chat',
  signal?: AbortSignal,
): Promise<MissionWorkflowPlanningClientResult> {
  const socket = io(namespace, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    withCredentials: true,
  });
  return new Promise((resolve, reject) => {
    const timeout = globalThis.setTimeout(() => {
      close();
      reject(new Error('AI 미션 워크플로우 분석 시간이 초과되었습니다.'));
    }, MISSION_WORKFLOW_PLAN_TIMEOUT_MS);
    const close = () => {
      globalThis.clearTimeout(timeout);
      signal?.removeEventListener('abort', onAbort);
      socket.removeAllListeners();
      socket.close();
    };
    const onAbort = () => {
      close();
      reject(new DOMException('Mission workflow planning aborted', 'AbortError'));
    };
    if (signal?.aborted) return onAbort();
    signal?.addEventListener('abort', onAbort, { once: true });
    socket.once('connect_error', error => {
      close();
      reject(error);
    });
    socket.once('exception', payload => {
      close();
      reject(
        new Error(
          isRecord(payload) && typeof payload['message'] === 'string'
            ? payload['message']
            : 'Chat Gateway가 AI 미션 워크플로우 요청을 거부했습니다.',
        ),
      );
    });
    socket.once('connect', () => {
      socket.emit(
        'request_mission_workflow_plan',
        request,
        (response: MissionWorkflowPlanningClientResult | { message?: string }) => {
          close();
          if (
            isPlanningResult(response) &&
            response.requestId === request.requestId &&
            response.missionId === request.missionId
          ) {
            resolve(response);
          } else reject(new Error(planningResponseErrorMessage(response)));
        },
      );
    });
  });
}

function isPlanningResult(value: unknown): value is MissionWorkflowPlanningClientResult {
  if (!isRecord(value) || !isRecord(value.qualification)) return false;
  if (typeof value.requestId !== 'string' || typeof value.missionId !== 'string') return false;
  if (value.status === 'rejected') return value.qualification.status === 'unqualified';
  return value.status === 'qualified' && isRecord(value.plan) && value.plan.source === 'llm';
}

function planningResponseErrorMessage(value: unknown): string {
  if (isRecord(value) && typeof value['message'] === 'string') return value['message'];
  return 'AI 미션 워크플로우 응답이 유효하지 않습니다.';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
