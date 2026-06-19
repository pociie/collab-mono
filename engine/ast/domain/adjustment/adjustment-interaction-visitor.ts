import type {
  AdjustmentInteraction,
  AdjustmentOption,
} from './adjustment-interaction.js';

export type InteractionKind = AdjustmentInteraction['kind'];

export type InteractionOf<K extends InteractionKind> = Extract<
  AdjustmentInteraction,
  { kind: K }
>;

export type InteractionVisitor<R> = {
  [K in InteractionKind]: (interaction: InteractionOf<K>) => R;
};

export const visitInteraction = <R>(
  interaction: AdjustmentInteraction,
  visitor: InteractionVisitor<R>,
): R => visitor[interaction.kind](interaction as never);

const legacyOptionsVisitor = {
  single_select: interaction => interaction.options,
  visual_select: interaction => interaction.options,
  code_direction: interaction => interaction.options,
  qa_review: () => [],
  form: () => [],
} satisfies InteractionVisitor<AdjustmentOption[]>;

export const legacyOptionsOf = (
  interaction: AdjustmentInteraction,
): AdjustmentOption[] => visitInteraction(interaction, legacyOptionsVisitor);
