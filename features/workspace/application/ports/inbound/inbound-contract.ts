import type { z } from 'zod';

export interface InboundContract<TSchema extends z.ZodType> {
  id: string;
  version: number;
  input: TSchema;
}

export function defineInboundContract<TSchema extends z.ZodType>(
  contract: InboundContract<TSchema>,
): InboundContract<TSchema> {
  return contract;
}

export function bindInbound<TSchema extends z.ZodType, TResult>(
  contract: InboundContract<TSchema>,
  handler: (input: z.output<TSchema>) => TResult,
): (input: unknown) => TResult {
  return input => handler(contract.input.parse(input));
}
