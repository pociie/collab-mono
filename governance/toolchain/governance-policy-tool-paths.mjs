import { resolve } from 'node:path';

export const projectRoot = resolve('.');
export const governanceToolRoot = resolve(projectRoot, 'governance/toolchain');

export const governancePolicyTools = [
  {
    name: 'scorecard',
    packageName: 'openssf-scorecard',
    binaryName: process.platform === 'win32' ? 'scorecard.exe' : 'scorecard',
  },
  {
    name: 'opa',
    packageName: 'opa',
    binaryName: process.platform === 'win32' ? 'opa.exe' : 'opa',
  },
];

export function governanceToolBinDir(packageName) {
  return resolve(governanceToolRoot, packageName, 'bin');
}

export function governanceToolBinaryPath(tool) {
  return resolve(governanceToolBinDir(tool.packageName), tool.binaryName);
}

export function governanceToolPathEnv(basePath = process.env.PATH) {
  return [
    ...governancePolicyTools.map(tool => governanceToolBinDir(tool.packageName)),
    basePath,
  ]
    .filter(Boolean)
    .join(':');
}

export function relativeToProject(path) {
  return path.startsWith(`${projectRoot}/`) ? path.slice(projectRoot.length + 1) : path;
}
