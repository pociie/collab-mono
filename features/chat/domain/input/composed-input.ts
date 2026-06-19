// 협력 5: 입력 구성 — 전송 준비가 완료된 입력 Value Object
// ReceiveInstruction use case로 전달되는 단위다.

import type { AttachedFile } from './attached-file.js';
import type { ModelSelection } from './model-selection.js';

export type ComposedInput = {
  readonly channelId: string;
  readonly content: string;
  readonly attachments: ReadonlyArray<AttachedFile>;
  readonly modelOverride?: ModelSelection;    // 세션 한정 모델 변경 (선택)
};

// 비즈니스 이벤트 — "입력이 구성됨"
// 불변식: content가 비어있으면 구성 불가
export const inputComposed = (
  channelId: string,
  content: string,
  attachments: AttachedFile[],
  modelOverride?: ModelSelection,
): ComposedInput => {
  if (!content.trim()) throw new Error('ComposedInput requires non-empty content');
  return { channelId, content, attachments, modelOverride };
};

// 가드 — 현재 상태로 전송 가능한지 (content 존재 여부)
export const isReadyToSend = (
  draft: { content?: string },
): draft is { content: string } =>
  typeof draft.content === 'string' && draft.content.trim().length > 0;

// 가드 — 첨부 파일이 있는지
export const hasAttachments = (input: ComposedInput): boolean =>
  input.attachments.length > 0;

// 가드 — 세션 모델 오버라이드가 있는지
export const hasModelOverride = (input: ComposedInput): boolean =>
  input.modelOverride !== undefined;
