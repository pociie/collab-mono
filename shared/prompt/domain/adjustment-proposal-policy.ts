import type {
  AdjustmentArtifact,
  AdjustmentField,
  AdjustmentOption,
  AdjustmentReviewItem,
} from '../../ast/index.js';
import { visitInteraction, type InteractionVisitor } from '../../ast/index.js';
import type { AdjustmentProposal } from './adjustment-proposal.js';

export type AdjustmentProposalDiagnostic = {
  level: 'info' | 'warning' | 'error';
  code: string;
  message: string;
  path?: string;
};

const error = (code: string, message: string, path?: string): AdjustmentProposalDiagnostic => ({
  level: 'error',
  code,
  message,
  path,
});

const validateArtifacts = (
  artifacts: AdjustmentArtifact[] = [],
  path: string,
): AdjustmentProposalDiagnostic[] =>
  artifacts.flatMap((artifact, index) => {
    const artifactPath = `${path}.artifacts[${index}]`;
    if (artifact.kind === 'image' && !artifact.url) {
      return [
        error(
          'adjustment.artifact_image_url_missing',
          'Image artifact에는 url이 필요합니다.',
          artifactPath,
        ),
      ];
    }
    if (artifact.kind === 'code' && !artifact.language) {
      return [
        error(
          'adjustment.artifact_code_language_missing',
          'Code artifact에는 language가 필요합니다.',
          artifactPath,
        ),
      ];
    }
    if (artifact.kind === 'text' && !artifact.content) {
      return [
        error(
          'adjustment.artifact_text_content_missing',
          'Text artifact에는 content가 필요합니다.',
          artifactPath,
        ),
      ];
    }
    return [];
  });

const duplicateIdDiagnostics = (
  values: Array<{ id: string }>,
  path: string,
): AdjustmentProposalDiagnostic[] => {
  const seen = new Set<string>();
  return values.flatMap((value, index) => {
    if (!value.id)
      return [error('adjustment.item_id_missing', '항목 ID가 필요합니다.', `${path}[${index}].id`)];
    if (seen.has(value.id)) {
      return [
        error(
          'adjustment.item_id_duplicate',
          `항목 ID "${value.id}"가 중복되었습니다.`,
          `${path}[${index}].id`,
        ),
      ];
    }
    seen.add(value.id);
    return [];
  });
};

const validateOptions = (
  options: AdjustmentOption[],
  path: string,
): AdjustmentProposalDiagnostic[] => [
  ...(options.length > 0
    ? []
    : [error('adjustment.options_missing', '하나 이상의 선택지가 필요합니다.', path)]),
  ...duplicateIdDiagnostics(options, path),
  ...options.flatMap((option, index) => [
    ...(!option.label
      ? [
          error(
            'adjustment.option_label_missing',
            '선택지 label이 필요합니다.',
            `${path}[${index}].label`,
          ),
        ]
      : []),
    ...validateArtifacts(option.artifacts, `${path}[${index}]`),
  ]),
];

const validateReviewItems = (
  items: AdjustmentReviewItem[],
  path: string,
): AdjustmentProposalDiagnostic[] => [
  ...(items.length > 0
    ? []
    : [error('adjustment.review_items_missing', '하나 이상의 검토 항목이 필요합니다.', path)]),
  ...duplicateIdDiagnostics(items, path),
  ...items.flatMap((item, index) => validateArtifacts(item.artifacts, `${path}[${index}]`)),
];

const validateFields = (
  fields: AdjustmentField[],
  path: string,
): AdjustmentProposalDiagnostic[] => [
  ...(fields.length > 0
    ? []
    : [error('adjustment.fields_missing', '하나 이상의 입력 필드가 필요합니다.', path)]),
  ...duplicateIdDiagnostics(fields, path),
  ...fields.flatMap((field, index) =>
    ['text', 'textarea', 'select'].includes(field.input)
      ? []
      : [
          error(
            'adjustment.field_input_invalid',
            `입력 방식 "${field.input}"을 지원하지 않습니다.`,
            `${path}[${index}].input`,
          ),
        ],
  ),
];

export const validateAdjustmentProposal = (
  proposal: AdjustmentProposal,
): AdjustmentProposalDiagnostic[] => {
  const diagnostics: AdjustmentProposalDiagnostic[] = [];
  if (proposal.schemaVersion !== 1)
    diagnostics.push(
      error(
        'adjustment.schema_version_invalid',
        '지원하지 않는 schema version입니다.',
        'schemaVersion',
      ),
    );
  if (!proposal.category)
    diagnostics.push(error('adjustment.category_missing', 'category가 필요합니다.', 'category'));
  if (!proposal.title)
    diagnostics.push(error('adjustment.title_missing', 'title이 필요합니다.', 'title'));
  if (!proposal.question)
    diagnostics.push(error('adjustment.question_missing', 'question이 필요합니다.', 'question'));

  diagnostics.push(
    ...visitInteraction(proposal.interaction, {
      single_select: interaction => validateOptions(interaction.options, 'interaction.options'),
      visual_select: interaction => validateOptions(interaction.options, 'interaction.options'),
      code_direction: interaction => validateOptions(interaction.options, 'interaction.options'),
      qa_review: interaction => validateReviewItems(interaction.items, 'interaction.items'),
      form: interaction => validateFields(interaction.fields, 'interaction.fields'),
    } satisfies InteractionVisitor<AdjustmentProposalDiagnostic[]>),
  );
  return diagnostics;
};
