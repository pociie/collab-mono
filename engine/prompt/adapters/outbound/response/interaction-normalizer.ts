import type {
  AdjustmentArtifact,
  AdjustmentField,
  AdjustmentInteraction,
  AdjustmentOption,
  AdjustmentReviewItem,
} from '../../../../ast/index.js';
import {
  array,
  object,
  property,
  string,
  strings,
} from './response-reader.js';

type InteractionKind = AdjustmentInteraction['kind'];
type SelectableInteractionKind = Extract<
  InteractionKind,
  'single_select' | 'visual_select' | 'code_direction'
>;

interface InteractionNormalizer {
  readonly kind: InteractionKind;
  readonly aliases: readonly string[];
  normalize(source: Record<string, unknown>): AdjustmentInteraction;
}

const normalizeArtifact = (value: unknown): AdjustmentArtifact | undefined => {
  const artifact = object(value);
  const kind = string(artifact?.kind);
  if (!artifact || !kind) return undefined;

  const common = {
    id: string(artifact.id),
    label: string(property(artifact, ['label', 'name'])),
    ref: string(artifact.ref),
    role: string(artifact.role) as AdjustmentArtifact['role'],
  };

  if (kind === 'image') {
    return { ...common, kind, url: string(artifact.url) ?? '', alt: string(artifact.alt) };
  }
  if (kind === 'code') {
    return {
      ...common,
      kind,
      language: string(artifact.language) ?? '',
      filePath: string(property(artifact, ['filePath', 'file'])),
      content: string(property(artifact, ['content', 'code'])),
    };
  }
  if (kind === 'diff') {
    return {
      ...common,
      kind,
      format: string(artifact.format) as 'unified' | 'split' | undefined,
      filePath: string(property(artifact, ['filePath', 'file'])),
      content: string(property(artifact, ['content', 'patch'])),
      beforeRef: string(artifact.beforeRef),
      afterRef: string(artifact.afterRef),
      patchRef: string(artifact.patchRef),
    };
  }
  if (kind === 'test_case') {
    return {
      ...common,
      kind,
      testCaseId: string(property(artifact, ['testCaseId', 'testId'])),
      priority: string(artifact.priority) as 'low' | 'normal' | 'high' | undefined,
      expectedResult: string(property(artifact, ['expectedResult', 'expected'])),
    };
  }
  if (kind === 'text') {
    return { ...common, kind, content: string(artifact.content) ?? '' };
  }
  return undefined;
};

const normalizeOption = (value: unknown, index: number): AdjustmentOption => {
  const option = object(value) ?? {};
  return {
    ...option,
    id: string(option.id) ?? `option-${index + 1}`,
    label: string(property(option, ['label', 'name', 'title'])) ?? `Option ${index + 1}`,
    shortLabel: string(property(option, ['shortLabel', 'short'])),
    description: string(property(option, ['description', 'desc', 'summary'])),
    rationale: string(property(option, ['rationale', 'reason'])),
    tags: strings(option.tags),
    criteria: strings(option.criteria),
    artifacts: array(option.artifacts)
      .map(normalizeArtifact)
      .filter((artifact): artifact is AdjustmentArtifact => Boolean(artifact)),
  };
};

const normalizeReviewItem = (value: unknown, index: number): AdjustmentReviewItem => {
  const item = object(value) ?? {};
  return {
    id: string(item.id) ?? `review-${index + 1}`,
    label: string(property(item, ['label', 'name', 'title'])) ?? `Review ${index + 1}`,
    description: string(property(item, ['description', 'desc', 'summary'])),
    priority: string(item.priority) as AdjustmentReviewItem['priority'],
    artifacts: array(item.artifacts)
      .map(normalizeArtifact)
      .filter((artifact): artifact is AdjustmentArtifact => Boolean(artifact)),
  };
};

const normalizeField = (value: unknown, index: number): AdjustmentField => {
  const field = object(value) ?? {};
  return {
    id: string(field.id) ?? `field-${index + 1}`,
    label: string(property(field, ['label', 'name', 'title'])) ?? `Field ${index + 1}`,
    input: (string(property(field, ['input', 'inputType', 'kind'])) ?? 'textarea') as AdjustmentField['input'],
    placeholder: string(field.placeholder),
    required: typeof field.required === 'boolean' ? field.required : false,
    options: array(field.options).map(normalizeOption),
  };
};

class SelectableInteractionNormalizer implements InteractionNormalizer {
  constructor(
    readonly kind: SelectableInteractionKind,
    readonly aliases: readonly string[],
  ) {}

  normalize(source: Record<string, unknown>): AdjustmentInteraction {
    return {
      kind: this.kind,
      options: array(source.options).map(normalizeOption),
    };
  }
}

class ReviewInteractionNormalizer implements InteractionNormalizer {
  readonly kind = 'qa_review' as const;
  readonly aliases = ['qa_review', 'qa-review'];

  normalize(source: Record<string, unknown>): AdjustmentInteraction {
    return {
      kind: this.kind,
      items: array(property(source, ['items', 'testCases', 'options'])).map(normalizeReviewItem),
    };
  }
}

class FormInteractionNormalizer implements InteractionNormalizer {
  readonly kind = 'form' as const;
  readonly aliases = ['form', 'direction'];

  normalize(source: Record<string, unknown>): AdjustmentInteraction {
    return {
      kind: this.kind,
      fields: array(property(source, ['fields', 'questions'])).map(normalizeField),
    };
  }
}

export class InteractionNormalizerRegistry {
  private readonly byAlias = new Map<string, InteractionNormalizer>();

  constructor(
    private readonly fallback: InteractionNormalizer,
    normalizers: InteractionNormalizer[],
  ) {
    normalizers.forEach((normalizer) => {
      normalizer.aliases.forEach((alias) => {
        if (this.byAlias.has(alias)) throw new Error(`Duplicate interaction alias: ${alias}`);
        this.byAlias.set(alias, normalizer);
      });
    });
  }

  normalize(source: Record<string, unknown>): AdjustmentInteraction {
    const alias = string(property(source, ['kind', 'type', 'template']));
    return ((alias ? this.byAlias.get(alias) : undefined) ?? this.fallback).normalize(source);
  }
}

const singleSelect = new SelectableInteractionNormalizer('single_select', [
  'single_select',
  'option_select',
]);

const interactionNormalizers = new InteractionNormalizerRegistry(singleSelect, [
  singleSelect,
  new SelectableInteractionNormalizer('visual_select', [
    'visual_select',
    'visual-select',
    'visual_decision',
  ]),
  new SelectableInteractionNormalizer('code_direction', [
    'code_direction',
    'code-select',
    'code_select',
  ]),
  new ReviewInteractionNormalizer(),
  new FormInteractionNormalizer(),
]);

export const normalizeAdjustmentInteraction = (
  proposal: Record<string, unknown>,
): AdjustmentInteraction => (
  interactionNormalizers.normalize(object(proposal.interaction) ?? proposal)
);
