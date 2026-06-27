import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { moduleBoundary, moduleFile, modulePath, moduleTargetPath } from '../../scripts/module-boundary-map.mjs';

export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

export const absolute = (path) => join(projectRoot, path);
export const exists = (path) => existsSync(absolute(path));
export const read = (path) => readFileSync(absolute(path), 'utf8');
export { moduleBoundary, moduleFile, modulePath, moduleTargetPath };

export const filesUnder = (path) => {
  const root = absolute(path);
  if (!existsSync(root)) return [];

  return readdirSync(root).flatMap((name) => {
    const entry = join(root, name);
    if (statSync(entry).isDirectory()) return filesUnder(relative(projectRoot, entry));
    return [relative(projectRoot, entry)];
  });
};

export const sourceFilesUnder = (path) => (
  filesUnder(path).filter(file => /\.(?:ts|jsx|css)$/.test(file))
);

export const check = (failures, condition, rule, detail = '') => {
  if (!condition) failures.push({ rule, detail });
};

export const checkRequiredFiles = (failures, files) => {
  files.forEach(file => check(failures, exists(file), 'required file exists', file));
};
