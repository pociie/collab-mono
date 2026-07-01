import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  moduleFile as mappedModuleFile,
  modulePath as mappedModulePath,
} from '../../scripts/module-boundary-map.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function moduleFile(key, filePath = '') {
  return mappedModuleFile(key, filePath);
}

export function modulePath(key) {
  return mappedModulePath(key);
}

export function read(filePath) {
  return fs.readFileSync(path.resolve(rootDir, filePath), 'utf8');
}

export function exists(filePath) {
  return fs.existsSync(path.resolve(rootDir, filePath));
}

export function check(failures, condition, rule, detail = '') {
  if (!condition) failures.push({ rule, detail });
}

export function checkRequiredFiles(failures, files) {
  files.forEach(filePath => {
    check(failures, exists(filePath), 'required file exists', filePath);
  });
}

export function sourceFilesUnder(dirPath) {
  const absoluteDir = path.resolve(rootDir, dirPath);
  if (!fs.existsSync(absoluteDir)) return [];

  const files = [];
  const visit = current => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name === 'dist' || entry.name === 'node_modules' || entry.name === '.turbo') {
        continue;
      }
      const next = path.join(current, entry.name);
      if (entry.isDirectory()) {
        visit(next);
        continue;
      }
      if (entry.isFile() && /\.(ts|tsx|mts|cts)$/.test(entry.name)) {
        files.push(path.relative(rootDir, next));
      }
    }
  };

  visit(absoluteDir);
  return files.sort();
}

export function filesUnder(dirPath) {
  const absoluteDir = path.resolve(rootDir, dirPath);
  if (!fs.existsSync(absoluteDir)) return [];

  const files = [];
  const visit = current => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name === 'dist' || entry.name === 'node_modules' || entry.name === '.turbo') {
        continue;
      }
      const next = path.join(current, entry.name);
      if (entry.isDirectory()) {
        visit(next);
        continue;
      }
      if (entry.isFile()) {
        files.push(path.relative(rootDir, next));
      }
    }
  };

  visit(absoluteDir);
  return files.sort();
}
