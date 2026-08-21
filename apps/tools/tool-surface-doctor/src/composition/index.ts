import { EvaluateQualification } from '../application/evaluate-qualification.js';
import { InspectToolSurface } from '../application/tool-surface-inspection-port.js';
import { NodeReadOnlyCommandAdapter } from '../adapters/outbound/node-read-only-command-adapter.js';
import { OrcaCodexInspectionAdapter } from '../adapters/outbound/orca-codex-inspection-adapter.js';

export const createQualificationEvaluator = (): EvaluateQualification =>
  new EvaluateQualification();

export const createToolSurfaceInspector = (): InspectToolSurface =>
  new InspectToolSurface(new OrcaCodexInspectionAdapter(new NodeReadOnlyCommandAdapter()));
