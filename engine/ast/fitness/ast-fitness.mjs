import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const read = path => readFileSync(join(root, path), 'utf8');
const walk = (path) => {
  const absolute = join(root, path);
  if (!existsSync(absolute)) return [];
  return readdirSync(absolute).flatMap(name => {
    const target = join(absolute, name);
    return statSync(target).isDirectory()
      ? walk(relative(root, target))
      : [relative(root, target)];
  });
};
const sources = path => walk(path).filter(file => /\.(?:ts|js|mjs)$/.test(file));
const failures = [];
const check = (condition, rule, detail) => {
  if (!condition) failures.push({ rule, detail });
};

[
  'engine/ast/index.ts',
  'engine/ast/document-pair.ts',
  'engine/ast/domain/document/active-document.ts',
  'engine/ast/domain/document/document-integrity.ts',
  'engine/ast/domain/hierarchy/vertex-hierarchy.ts',
  'engine/ast/domain/workflow/agent-workflow.ts',
  'engine/ast/domain/workflow/prompt-template.ts',
  'engine/ast/domain/adjustment/adjustment-interaction.ts',
  'engine/ast/domain/adjustment/adjustment-interaction-visitor.ts',
  'engine/ast/domain/adjustment/create-adjustment-request.ts',
  'engine/ast/application/ports/outbound/markdown-parser.ts',
  'engine/ast/application/ports/outbound/sidecar-codec.ts',
  'engine/ast/application/use-cases/compile-document-pair/compile-document-pair-use-case.ts',
  'engine/ast/adapters/outbound/markdown/remark-markdown-parser.ts',
  'engine/ast/adapters/outbound/sidecar/yaml-sidecar-codec.ts',
  'engine/ast/composition/create-document-ast-compiler.ts',
].forEach(file => check(existsSync(join(root, file)), 'required file exists', file));

sources('engine/ast/domain').forEach(file => {
  check(!/application[/']|adapters[/']|composition[/']|(?:from ['"](?:yaml|mdast|unified|remark-parse)['"])/.test(read(file)), 'AST domain stays infrastructure-independent', file);
});

sources('engine/ast/application').forEach(file => {
  check(!/adapters[/']|composition[/']|(?:from ['"](?:yaml|mdast|unified|remark-parse)['"])/.test(read(file)), 'AST application stays adapter-independent', file);
});

const entry = read('engine/ast/index.ts');
check(!entry.includes('adapters/'), 'AST language entry does not export adapters', 'engine/ast/index.ts');
check(read('engine/ast/document-pair.ts').includes('composition/'), 'document pair entry exposes explicit composition', 'engine/ast/document-pair.ts');
check(read('engine/prompt/application/use-cases/run-adjustment-use-case.ts').includes('createAdjustmentRequest'), 'Prompt materializes requests through AST domain API', 'run-adjustment-use-case.ts');

if (failures.length > 0) {
  console.error(`AST fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}: ${detail}`));
  process.exitCode = 1;
} else {
  console.log('AST fitness passed');
}
