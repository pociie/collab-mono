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

export type InstructionMaterialSnapshot = {
  readonly channelId: string;
  readonly content: string;
  readonly attachmentCount: number;
  readonly attachments: ReadonlyArray<AttachedFile>;
  readonly modelOverride?: ModelSelection;
};

export class InstructionMaterial {
  private constructor(private readonly snapshot: InstructionMaterialSnapshot) {}

  static from(input: ComposedInput): InstructionMaterial {
    return new InstructionMaterial({
      channelId: input.channelId,
      content: input.content,
      attachmentCount: input.attachments.length,
      attachments: input.attachments.map(cloneAttachedFile),
      modelOverride: input.modelOverride ? { ...input.modelOverride } : undefined,
    });
  }

  hasAttachments(): boolean {
    return this.snapshot.attachmentCount > 0;
  }

  hasModelOverride(): boolean {
    return this.snapshot.modelOverride !== undefined;
  }

  toSnapshot(): InstructionMaterialSnapshot {
    return {
      ...this.snapshot,
      attachments: this.snapshot.attachments.map(cloneAttachedFile),
      modelOverride: this.snapshot.modelOverride ? { ...this.snapshot.modelOverride } : undefined,
    };
  }
}

export class PreparedInput {
  private constructor(private readonly input: ComposedInput) {}

  static compose(
    channelId: string,
    content: string,
    attachments: readonly AttachedFile[],
    modelOverride?: ModelSelection,
  ): PreparedInput {
    if (!PreparedInput.isReadyDraft({ content })) {
      throw new Error('ComposedInput requires non-empty content');
    }
    return new PreparedInput({
      channelId,
      content,
      attachments: attachments.map(cloneAttachedFile),
      modelOverride: modelOverride ? { ...modelOverride } : undefined,
    });
  }

  static fromSnapshot(input: ComposedInput): PreparedInput {
    return PreparedInput.compose(
      input.channelId,
      input.content,
      input.attachments,
      input.modelOverride,
    );
  }

  static isReadyDraft(draft: { content?: string }): draft is { content: string } {
    return typeof draft.content === 'string' && draft.content.trim().length > 0;
  }

  instructionMaterial(): InstructionMaterial {
    return InstructionMaterial.from(this.input);
  }

  hasAttachments(): boolean {
    return this.instructionMaterial().hasAttachments();
  }

  hasModelOverride(): boolean {
    return this.instructionMaterial().hasModelOverride();
  }

  toSnapshot(): ComposedInput {
    return {
      ...this.input,
      attachments: this.input.attachments.map(cloneAttachedFile),
      modelOverride: this.input.modelOverride ? { ...this.input.modelOverride } : undefined,
    };
  }
}

// 비즈니스 이벤트 — "입력이 구성됨"
// 불변식: content가 비어있으면 구성 불가
export const inputComposed = (
  channelId: string,
  content: string,
  attachments: AttachedFile[],
  modelOverride?: ModelSelection,
): ComposedInput => PreparedInput.compose(channelId, content, attachments, modelOverride).toSnapshot();

// 가드 — 현재 상태로 전송 가능한지 (content 존재 여부)
export const isReadyToSend = (
  draft: { content?: string },
): draft is { content: string } =>
  PreparedInput.isReadyDraft(draft);

/**
 * @deprecated Use `PreparedInput.fromSnapshot(input).instructionMaterial()`
 * for domain collaboration. Kept for snapshot compatibility.
 */
export const hasAttachments = (input: ComposedInput): boolean =>
  PreparedInput.fromSnapshot(input).hasAttachments();

/**
 * @deprecated Use `PreparedInput.fromSnapshot(input).instructionMaterial()`
 * for domain collaboration. Kept for snapshot compatibility.
 */
export const hasModelOverride = (input: ComposedInput): boolean =>
  PreparedInput.fromSnapshot(input).hasModelOverride();

function cloneAttachedFile(file: AttachedFile): AttachedFile {
  return {
    ...file,
    uploadedAt: new Date(file.uploadedAt),
  };
}
