import {
  createDefaultHandoffEvidenceRules,
  HandoffEvidenceGateEvaluator,
  HandoffReloadRequestMaterializer,
} from '../domain/handoff/index.js';
import {
  createEvaluateHandoffEvidenceGateUseCase,
} from '../application/use-cases/evaluate-handoff-evidence-gate-use-case.js';
import type {
  EvaluateHandoffEvidenceGate,
} from '../application/ports/inbound/evaluate-handoff-evidence-gate.js';

export function handoffEvidenceGateEvaluator(): HandoffEvidenceGateEvaluator {
  return new HandoffEvidenceGateEvaluator(
    createDefaultHandoffEvidenceRules(),
    new HandoffReloadRequestMaterializer(),
  );
}

export function evaluateHandoffEvidenceGateUseCase(): EvaluateHandoffEvidenceGate {
  return createEvaluateHandoffEvidenceGateUseCase({
    evaluator: handoffEvidenceGateEvaluator(),
  });
}
