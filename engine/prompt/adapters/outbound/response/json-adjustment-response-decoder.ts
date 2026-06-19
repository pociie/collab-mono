import type {
  AdjustmentResponseDecoder,
  DecodedAdjustmentProposal,
} from '../../../application/ports/outbound/adjustment-response-decoder.js';
import type { AdjustmentProposalDiagnostic } from '../../../domain/adjustment-proposal-policy.js';
import { normalizeAdjustmentInteraction } from './interaction-normalizer.js';
import {
  jsonCandidate,
  object,
  property,
  string,
  stringify,
} from './response-reader.js';

const parse = (output: unknown): {
  value?: unknown;
  rawResponse: string;
  diagnostics: AdjustmentProposalDiagnostic[];
} => {
  const rawResponse = stringify(output);
  if (output && typeof output === 'object') {
    return { value: output, rawResponse, diagnostics: [] };
  }

  if (typeof output !== 'string') {
    return {
      rawResponse,
      diagnostics: [{
        level: 'error',
        code: 'adjustment.response_invalid',
        message: 'AI 응답이 object 또는 JSON 문자열이 아닙니다.',
      }],
    };
  }

  const candidate = jsonCandidate(output) ?? output;
  try {
    return {
      value: JSON.parse(candidate),
      rawResponse,
      diagnostics: candidate === output
        ? []
        : [{
            level: 'info',
            code: 'adjustment.response_json_extracted',
            message: 'AI 응답 본문에서 JSON object를 추출했습니다.',
          }],
    };
  } catch {
    return {
      rawResponse,
      diagnostics: [{
        level: 'error',
        code: 'adjustment.response_json_invalid',
        message: 'AI 응답을 JSON object로 해석할 수 없습니다.',
      }],
    };
  }
};

export const decodeAdjustmentProposal = (output: unknown): DecodedAdjustmentProposal => {
  const parsed = parse(output);
  if (!parsed.value) return parsed;

  const source = object(parsed.value);
  if (!source) {
    return {
      rawResponse: parsed.rawResponse,
      diagnostics: [
        ...parsed.diagnostics,
        {
          level: 'error',
          code: 'adjustment.proposal_object_missing',
          message: 'AI 응답에서 adjustment proposal object를 찾을 수 없습니다.',
        },
      ],
    };
  }

  const interaction = normalizeAdjustmentInteraction(source);
  return {
    rawResponse: parsed.rawResponse,
    diagnostics: parsed.diagnostics,
    proposal: {
      schemaVersion: 1,
      category: string(source.category) ?? '',
      type: string(source.type) ?? interaction.kind,
      title: string(property(source, ['title', 'label', 'name'])) ?? '',
      question: string(property(source, ['question', 'prompt', 'request'])) ?? '',
      rationale: string(property(source, ['rationale', 'reason'])),
      blocking: typeof source.blocking === 'boolean' ? source.blocking : false,
      interaction,
    },
  };
};

export const jsonAdjustmentResponseDecoder: AdjustmentResponseDecoder = {
  decode: decodeAdjustmentProposal,
};
