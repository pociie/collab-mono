#!/usr/bin/env node

import {
  check,
  checkRequiredFiles,
  moduleFile,
  read,
  sourceFilesUnder,
} from '../../fitness/fitness-helpers.mjs';

const failures = [];
const file = path => moduleFile('feature-agent-runtime', path);

checkRequiredFiles(failures, [
  file('README.md'),
  file('index.ts'),
  file('engine.ts'),
  file('ui.ts'),
  file('worker.ts'),
  file('domain/index.ts'),
  file('application/index.ts'),
  file('application/chat-runtime-policy.ts'),
  file('application/chat-runtime-context.ts'),
  file('application/chat-runtime-confidence.ts'),
  file('application/chat-runtime-manifest.ts'),
  file('application/ports/inbound/generate-agent-reply.ts'),
  file('application/ports/inbound/generate-structured-output.ts'),
  file('application/use-cases/generate-agent-reply-use-case.ts'),
  file('application/use-cases/generate-structured-output-use-case.ts'),
]);

sourceFilesUnder(file('domain')).forEach(file => {
  check(
    failures,
    !/adapters[/']|application[/']|@openai|@strands|@modelcontextprotocol|@nestjs|socket\.io|chat-gateway|\bReact\b/.test(read(file)),
    'agent domain stays framework-independent',
    file,
  );
});

sourceFilesUnder(file('application')).forEach(file => {
  check(
    failures,
    !/adapters[/']|@openai|@strands|@nestjs|socket\.io|chat-gateway|@collab\/feature-conversation|\bReact\b/.test(read(file)),
    'agent application stays adapter-independent',
    file,
  );
});

const engineEntry = read(file('engine.ts'));
const indexEntry = read(file('index.ts'));
check(
  failures,
  !indexEntry.includes('adapters/'),
  'agent core index does not export adapter implementations',
  file('index.ts'),
);
check(
  failures,
  engineEntry.includes('adapters/outbound/framework'),
  'agent runtime adapters are exposed from engine entry',
  file('engine.ts'),
);
check(
  failures,
  read(file('application/use-cases/generate-agent-reply-use-case.ts')).includes('WorkflowAIStreamEvent') &&
    read(file('application/use-cases/generate-structured-output-use-case.ts')).includes('generateStructured'),
  'agent runtime owns model generation application boundaries',
  file('application/index.ts'),
);
check(
  failures,
  read(file('application/chat-runtime-policy.ts')).includes('selectRuntimeAgentClaim') &&
    read(file('application/chat-runtime-policy.ts')).includes('resolveChatRuntimeToolPolicy') &&
    indexEntry.includes('selectRuntimeAgentClaim'),
  'agent runtime owns interactive execution policy and agent claim selection',
  file('application/chat-runtime-policy.ts'),
);
check(
  failures,
  read(file('application/chat-runtime-context.ts')).includes('compactChatRuntimeContextRefs') &&
    read(file('application/chat-runtime-confidence.ts')).includes('inferChatRuntimeTaskClass') &&
    read(file('application/chat-runtime-manifest.ts')).includes('createChatRuntimeManifestSnapshot') &&
    indexEntry.includes('compactChatRuntimeContextRefs') &&
    indexEntry.includes('inferChatRuntimeTaskClass') &&
    indexEntry.includes('createChatRuntimeManifestSnapshot'),
  'agent runtime owns chat context compaction, manifest materialization, and confidence trace classification',
  file('application/index.ts'),
);

if (failures.length) {
  console.error(`Agent fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Agent fitness passed');
}
