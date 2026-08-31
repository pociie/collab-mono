// @ts-check
import { loadCicdYamlContract } from '../../operation-manifest.mjs';
import { fileComplianceSchema, withFileRequirements } from '../../pipeline/file-compliance.mjs';

const localRuntimeReadiness = loadCicdYamlContract(
  new URL('./local-runtime.requirements.yml', import.meta.url),
  fileComplianceSchema,
  'local runtime readiness requirements',
);

/** @param {string} targetId */
export function localRuntimeReadinessCompliance(targetId) {
  return withFileRequirements(localRuntimeReadiness, [
    {
      kind: 'file_exists',
      id: 'deployment-target',
      path: `config/deploy/targets/${targetId}.json`,
      required: true,
    },
  ]);
}
