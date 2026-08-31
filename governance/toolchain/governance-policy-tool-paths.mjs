// @ts-check
import { resolve } from 'node:path';

/**
 * @typedef {object} GovernancePolicyTool
 * @property {string} name
 * @property {string} packageName
 * @property {string} binaryName
 */

export const projectRoot = resolve('.');
export const governanceToolRoot = resolve(projectRoot, 'governance/toolchain');

/** @type {readonly Readonly<GovernancePolicyTool>[]} */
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

/** @param {string} packageName */
export function governanceToolBinDir(packageName) {
  return resolve(governanceToolRoot, packageName, 'bin');
}

/** @param {GovernancePolicyTool} tool */
export function governanceToolBinaryPath(tool) {
  return resolve(governanceToolBinDir(tool.packageName), tool.binaryName);
}

/** @param {string | undefined} [basePath] */
export function governanceToolPathEnv(basePath = process.env.PATH) {
  return [...governancePolicyTools.map(tool => governanceToolBinDir(tool.packageName)), basePath]
    .filter(Boolean)
    .join(':');
}

/** @param {string} path */
export function relativeToProject(path) {
  return path.startsWith(`${projectRoot}/`) ? path.slice(projectRoot.length + 1) : path;
}
