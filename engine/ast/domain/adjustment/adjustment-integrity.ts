import { diagnostic, type Diagnostic } from '../diagnostic.js';
import type {
  AdjustmentArtifact,
  AdjustmentField,
  AdjustmentInteraction,
  AdjustmentOption,
  AdjustmentReviewItem,
} from './adjustment-interaction.js';
import {
  visitInteraction,
  type InteractionVisitor,
} from './adjustment-interaction-visitor.js';

export const validateAdjustmentArtifact = (
  artifact: AdjustmentArtifact,
  path: string,
): Diagnostic[] => {
  if (artifact.kind === 'image' && !artifact.url) {
    return [diagnostic('error', 'artifact.image_url_missing', 'ImageArtifact.url이 필요합니다.', path)];
  }
  if (artifact.kind === 'code' && !artifact.language) {
    return [diagnostic('error', 'artifact.code_language_missing', 'CodeArtifact.language가 필요합니다.', path)];
  }
  if (artifact.kind === 'text' && !artifact.content) {
    return [diagnostic('error', 'artifact.text_content_missing', 'TextArtifact.content가 필요합니다.', path)];
  }
  return [];
};

const validateOptions = (options: AdjustmentOption[], path: string): Diagnostic[] => (
  options.flatMap((option, optionIndex) => (
    option.artifacts?.flatMap((artifact, artifactIndex) => (
      validateAdjustmentArtifact(artifact, `${path}[${optionIndex}].artifacts[${artifactIndex}]`)
    )) ?? []
  ))
);

const validateReviewItems = (
  items: AdjustmentReviewItem[],
  path: string,
): Diagnostic[] => (
  items.flatMap((item, itemIndex) => (
    item.artifacts?.flatMap((artifact, artifactIndex) => (
      validateAdjustmentArtifact(artifact, `${path}[${itemIndex}].artifacts[${artifactIndex}]`)
    )) ?? []
  ))
);

const validateFields = (fields: AdjustmentField[], path: string): Diagnostic[] => (
  fields.flatMap((field, fieldIndex) => validateOptions(field.options ?? [], `${path}[${fieldIndex}].options`))
);

export const validateAdjustmentInteraction = (
  interaction: AdjustmentInteraction,
  path: string,
): Diagnostic[] => visitInteraction(interaction, {
  single_select: value => validateOptions(value.options, `${path}.options`),
  visual_select: value => validateOptions(value.options, `${path}.options`),
  code_direction: value => validateOptions(value.options, `${path}.options`),
  qa_review: value => validateReviewItems(value.items, `${path}.items`),
  form: value => validateFields(value.fields, `${path}.fields`),
} satisfies InteractionVisitor<Diagnostic[]>);
