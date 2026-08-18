import { readFile, stat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

import type {
  EvaluatePhaseTransitionRequest,
  EvaluatePhaseTransitionResult,
} from '../../application/evaluate-phase-transition.js';
import type { OperationDocumentGraphRequest } from '../../application/operation-document-graph-port.js';
import type { OperationDocumentGraph } from '../../domain/document-graph.js';
import { BoundedDocumentSourceSet, type OperationDocumentSource } from '../../domain/document-source.js';
import { cliHelp, parseCliCommand } from './cli-command.js';
import { parsePhaseEvaluationRequest, toPhaseTransitionRequest } from './phase-evaluation-request.js';
import {
  maximumPhaseRequestBytes,
  presentCapabilitiesReport,
  presentGraphReport,
  presentPhaseReport,
} from './portable-operation-model-report.js';

export interface CliFileReader {
  byteLength(file: string): Promise<number>;
  readUtf8(file: string): Promise<string>;
}

export class NodeCliFileReader implements CliFileReader {
  async byteLength(file: string): Promise<number> {
    return (await stat(file)).size;
  }

  async readUtf8(file: string): Promise<string> {
    return await readFile(file, 'utf8');
  }
}

export interface CliExecution {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: 0 | 1 | 2;
}

export interface OperationDocumentGraphInspection {
  execute(request: OperationDocumentGraphRequest): Promise<OperationDocumentGraph>;
}

export interface PhaseCandidateEvaluation {
  execute(request: EvaluatePhaseTransitionRequest): EvaluatePhaseTransitionResult;
}

const jsonLine = (value: unknown): string => `${JSON.stringify(value, undefined, 2)}\n`;

export class LoopOperationModelingCli {
  constructor(
    private readonly files: CliFileReader,
    private readonly graphInspector: OperationDocumentGraphInspection,
    private readonly phaseEvaluator: PhaseCandidateEvaluation,
  ) {}

  async execute(arguments_: readonly string[]): Promise<CliExecution> {
    try {
      const command = parseCliCommand(arguments_);
      if (command.kind === 'help') return { stdout: cliHelp, stderr: '', exitCode: 0 };
      if (command.kind === 'capabilities') {
        return { stdout: jsonLine(presentCapabilitiesReport()), stderr: '', exitCode: 0 };
      }
      if (command.kind === 'phase_candidate_evaluate') {
        const byteLength = await this.files.byteLength(command.requestFile);
        if (byteLength > maximumPhaseRequestBytes) {
          throw new Error(`phase evaluation request bytes must not exceed ${maximumPhaseRequestBytes}`);
        }
        const content = await this.files.readUtf8(command.requestFile);
        if (new TextEncoder().encode(content).byteLength > maximumPhaseRequestBytes) {
          throw new Error(`phase evaluation request bytes must not exceed ${maximumPhaseRequestBytes}`);
        }
        const document = parsePhaseEvaluationRequest(content);
        const result = this.phaseEvaluator.execute(toPhaseTransitionRequest(document));
        return {
          stdout: jsonLine(presentPhaseReport(document, result)),
          stderr: '',
          exitCode: result.admission.allowed ? 0 : 1,
        };
      }

      BoundedDocumentSourceSet.assertDocumentCount(command.files.length);
      BoundedDocumentSourceSet.assertChangedDocumentCount(
        command.changedDocumentIds.length,
        command.files.length,
      );
      const byteLengths = await Promise.all(command.files.map(file => this.files.byteLength(file)));
      BoundedDocumentSourceSet.assertByteLengths(byteLengths);
      const sources: readonly OperationDocumentSource[] = await Promise.all(
        command.files.map(async file => ({
          uri: pathToFileURL(file).toString(),
          content: await this.files.readUtf8(file),
        })),
      );
      const graph = await this.graphInspector.execute({
        sources,
        changedDocumentIds: command.changedDocumentIds,
      });
      const output = command.portable
        ? presentGraphReport(
            command.targetRevisionRef as string,
            sources,
            command.changedDocumentIds,
            graph.snapshot(),
          )
        : graph.snapshot();
      return { stdout: jsonLine(output), stderr: '', exitCode: graph.hasErrors ? 1 : 0 };
    } catch (error) {
      return {
        stdout: '',
        stderr: `${error instanceof Error ? error.message : String(error)}\n`,
        exitCode: 2,
      };
    }
  }
}
