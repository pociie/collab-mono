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
  'shared/ast/index.ts',
  'shared/ast/document-pair.ts',
  'shared/ast/domain/document/active-document.ts',
  'shared/ast/domain/document/document-integrity.ts',
  'shared/ast/domain/hierarchy/vertex-hierarchy.ts',
  'shared/ast/domain/workflow/agent-workflow.ts',
  'shared/ast/domain/workflow/prompt-template.ts',
  'shared/ast/domain/adjustment/adjustment-interaction.ts',
  'shared/ast/domain/adjustment/adjustment-interaction-visitor.ts',
  'shared/ast/domain/adjustment/create-adjustment-request.ts',
  'shared/ast/application/ports/outbound/markdown-parser.ts',
  'shared/ast/application/ports/outbound/sidecar-codec.ts',
  'shared/ast/application/use-cases/compile-document-pair/compile-document-pair-use-case.ts',
  'shared/ast/adapters/outbound/markdown/remark-markdown-parser.ts',
  'shared/ast/adapters/outbound/sidecar/yaml-sidecar-codec.ts',
  'shared/ast/composition/create-document-ast-compiler.ts',
].forEach(file => check(existsSync(join(root, file)), 'required file exists', file));

sources('shared/ast/domain').forEach(file => {
  check(!/application[/']|adapters[/']|composition[/']|(?:from ['"](?:yaml|mdast|unified|remark-parse)['"])/.test(read(file)), 'AST domain stays infrastructure-independent', file);
});

sources('shared/ast/application').forEach(file => {
  check(!/adapters[/']|composition[/']|(?:from ['"](?:yaml|mdast|unified|remark-parse)['"])/.test(read(file)), 'AST application stays adapter-independent', file);
});

const entry = read('shared/ast/index.ts');
check(!entry.includes('adapters/'), 'AST language entry does not export adapters', 'shared/ast/index.ts');
check(read('shared/ast/document-pair.ts').includes('composition/'), 'document pair entry exposes explicit composition', 'shared/ast/document-pair.ts');
check(read('shared/prompt/application/use-cases/run-adjustment-use-case.ts').includes('createAdjustmentRequest'), 'Prompt materializes requests through AST domain API', 'run-adjustment-use-case.ts');

if (failures.length > 0) {
  console.error(`AST fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}: ${detail}`));
  process.exitCode = 1;
} else {
  console.log('AST fitness passed');
}
