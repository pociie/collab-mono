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
  'engine/prompt/index.ts',
  'engine/prompt/runner.ts',
  'engine/prompt/openai.ts',
  'engine/prompt/domain/adjustment-proposal.ts',
  'engine/prompt/domain/adjustment-proposal-policy.ts',
  'engine/prompt/application/ports/inbound/run-adjustment.ts',
  'engine/prompt/application/ports/outbound/adjustment-agent.ts',
  'engine/prompt/application/ports/outbound/adjustment-response-decoder.ts',
  'engine/prompt/application/use-cases/run-adjustment-use-case.ts',
  'engine/prompt/adapters/outbound/openai/openai-agents-sdk.ts',
  'engine/prompt/adapters/outbound/response/interaction-normalizer.ts',
  'engine/prompt/adapters/outbound/response/json-adjustment-response-decoder.ts',
  'engine/prompt/adapters/outbound/response/response-reader.ts',
  'engine/prompt/composition/create-adjustment-runner.ts',
].forEach(file => check(existsSync(join(root, file)), 'required file exists', file));

sources('engine/prompt/domain').forEach(file => {
  check(!/adapters[/']|application[/']|openai/i.test(read(file)), 'prompt domain stays inward-facing', file);
});

sources('engine/prompt/application').forEach(file => {
  check(!/adapters[/']|openai/i.test(read(file)), 'prompt application stays adapter-independent', file);
});

const entry = read('engine/prompt/index.ts');
check(!entry.includes('adapters/'), 'prompt index does not export adapters', 'engine/prompt/index.ts');
check(!entry.includes('composition/'), 'prompt index does not export composition helpers', 'engine/prompt/index.ts');
check(read('engine/prompt/runner.ts').includes('composition/create-adjustment-runner'), 'prompt runner entry exposes adjustment runner composition', 'engine/prompt/runner.ts');
check(sources('engine/prompt/contract').length === 0, 'legacy contract shim stays removed', 'engine/prompt/contract');
check(sources('engine/prompt/features').length === 0, 'legacy feature shim stays removed', 'engine/prompt/features');
check(read('engine/prompt/application/use-cases/run-adjustment-use-case.ts').includes('AdjustmentResponseDecoder'), 'use case depends on decoder capability', 'run-adjustment-use-case.ts');
check(read('engine/prompt/application/use-cases/run-adjustment-use-case.ts').includes('createAdjustmentRequest'), 'Prompt delegates AST request creation to AST domain API', 'run-adjustment-use-case.ts');
check(read('engine/prompt/openai.ts').includes('adapters/outbound/openai'), 'OpenAI adapter has an explicit entry', 'engine/prompt/openai.ts');
check(!read('engine/prompt/adapters/outbound/response/json-adjustment-response-decoder.ts').includes('interactionKind'), 'JSON decoder delegates interaction aliases to registry', 'json-adjustment-response-decoder.ts');

if (failures.length > 0) {
  console.error(`Prompt fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}: ${detail}`));
  process.exitCode = 1;
} else {
  console.log('Prompt fitness passed');
}
