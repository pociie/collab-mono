import { evaluateQualification, type QualificationEvaluation } from '../domain/qualification.js';

export class EvaluateQualification {
  execute(input: unknown): QualificationEvaluation {
    return evaluateQualification(input);
  }
}
