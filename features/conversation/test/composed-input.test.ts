import { describe, expect, it } from 'vitest';
import {
  isNonDefaultModel,
  modelSelected,
  SelectedModel,
} from '../domain/input/model-selection.js';
import {
  PreparedInput,
} from '../domain/input/composed-input.js';
import type {
  AttachedFile,
} from '../domain/input/attached-file.js';
import {
  hasAttachments,
  hasModelOverride,
  inputComposed,
  isReadyToSend,
} from '../domain/input/index.js';

const file = (): AttachedFile => ({
  id: 'file-1',
  name: 'README.md',
  mimeType: 'text/markdown',
  sizeBytes: 120,
  ref: 'workspace://README.md',
  uploadedAt: new Date('2026-01-01T00:00:00.000Z'),
});

describe('PreparedInput and SelectedModel', () => {
  it('keeps input composition invariants inside the prepared input object', () => {
    const model = SelectedModel.forSession('agent-docs', 'gpt-5.5').toSnapshot();
    const prepared = PreparedInput.compose('ch-1', 'README 문서를 작성해줘', [file()], model);
    const material = prepared.instructionMaterial();

    expect(prepared.hasAttachments()).toBe(true);
    expect(prepared.hasModelOverride()).toBe(true);
    expect(material.hasAttachments()).toBe(true);
    expect(material.hasModelOverride()).toBe(true);
    expect(material.toSnapshot()).toEqual({
      channelId: 'ch-1',
      content: 'README 문서를 작성해줘',
      attachmentCount: 1,
      attachments: [file()],
      modelOverride: model,
    });
    expect(prepared.toSnapshot()).toEqual(inputComposed('ch-1', 'README 문서를 작성해줘', [file()], model));
    expect(() => PreparedInput.compose('ch-1', '   ', [])).toThrow('ComposedInput requires non-empty content');
    expect(isReadyToSend({ content: '작성해줘' })).toBe(true);
    expect(isReadyToSend({ content: '   ' })).toBe(false);
  });

  it('returns defensive instruction material snapshots', () => {
    const prepared = PreparedInput.compose('ch-1', '자료를 참고해줘', [file()]);
    const materialSnapshot = prepared.instructionMaterial().toSnapshot();

    materialSnapshot.attachments[0]?.uploadedAt.setUTCFullYear(2030);

    expect(prepared.instructionMaterial().toSnapshot().attachments[0]?.uploadedAt.toISOString())
      .toBe('2026-01-01T00:00:00.000Z');
  });

  it('keeps legacy guards equivalent to prepared input and selected model objects', () => {
    const selected = modelSelected('agent-docs', 'gpt-5.5');
    const input = PreparedInput.compose('ch-1', '문서를 작성해줘', [file()], selected).toSnapshot();

    expect(hasAttachments(input)).toBe(true);
    expect(hasModelOverride(input)).toBe(true);
    expect(SelectedModel.fromSnapshot(selected).preferenceAgainst('gpt-5').toSnapshot()).toEqual({
      agentId: 'agent-docs',
      modelId: 'gpt-5.5',
      defaultModelId: 'gpt-5',
      scope: 'session',
      override: true,
    });
    expect(SelectedModel.fromSnapshot(selected).isDifferentFrom('gpt-5')).toBe(true);
    expect(isNonDefaultModel(selected, 'gpt-5.5')).toBe(false);
  });
});
