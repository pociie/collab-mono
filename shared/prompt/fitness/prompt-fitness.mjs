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
  'shared/prompt/index.ts',
  'shared/prompt/runner.ts',
  'shared/prompt/openai.ts',
  'shared/prompt/domain/adjustment-proposal.ts',
  'shared/prompt/domain/adjustment-proposal-policy.ts',
  'shared/prompt/application/ports/inbound/run-adjustment.ts',
  'shared/prompt/application/ports/outbound/adjustment-agent.ts',
  'shared/prompt/application/ports/outbound/adjustment-response-decoder.ts',
  'shared/prompt/application/use-cases/run-adjustment-use-case.ts',
  'shared/prompt/adapters/outbound/openai/openai-agents-sdk.ts',
  'shared/prompt/adapters/outbound/response/interaction-normalizer.ts',
  'shared/prompt/adapters/outbound/response/json-adjustment-response-decoder.ts',
  'shared/prompt/adapters/outbound/response/response-reader.ts',
  'shared/prompt/composition/create-adjustment-runner.ts',
].forEach(file => check(existsSync(join(root, file)), 'required file exists', file));

sources('shared/prompt/domain').forEach(file => {
  check(!/adapters[/']|application[/']|openai/i.test(read(file)), 'prompt domain stays inward-facing', file);
});

sources('shared/prompt/application').forEach(file => {
  check(!/adapters[/']|openai/i.test(read(file)), 'prompt application stays adapter-independent', file);
});

const entry = read('shared/prompt/index.ts');
check(!entry.includes('adapters/'), 'prompt index does not export adapters', 'shared/prompt/index.ts');
check(!entry.includes('composition/'), 'prompt index does not export composition helpers', 'shared/prompt/index.ts');
check(read('shared/prompt/runner.ts').includes('composition/create-adjustment-runner'), 'prompt runner entry exposes adjustment runner composition', 'shared/prompt/runner.ts');
check(sources('shared/prompt/contract').length === 0, 'legacy contract shim stays removed', 'shared/prompt/contract');
check(sources('shared/prompt/features').length === 0, 'legacy feature shim stays removed', 'shared/prompt/features');
check(read('shared/prompt/application/use-cases/run-adjustment-use-case.ts').includes('AdjustmentResponseDecoder'), 'use case depends on decoder capability', 'run-adjustment-use-case.ts');
check(read('shared/prompt/application/use-cases/run-adjustment-use-case.ts').includes('createAdjustmentRequest'), 'Prompt delegates AST request creation to AST domain API', 'run-adjustment-use-case.ts');
check(read('shared/prompt/openai.ts').includes('adapters/outbound/openai'), 'OpenAI adapter has an explicit entry', 'shared/prompt/openai.ts');
check(!read('shared/prompt/adapters/outbound/response/json-adjustment-response-decoder.ts').includes('interactionKind'), 'JSON decoder delegates interaction aliases to registry', 'json-adjustment-response-decoder.ts');

if (failures.length > 0) {
  console.error(`Prompt fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}: ${detail}`));
  process.exitCode = 1;
} else {
  console.log('Prompt fitness passed');
}
