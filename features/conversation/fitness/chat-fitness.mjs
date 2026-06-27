#!/usr/bin/env node

import {
  check,
  checkRequiredFiles,
  moduleFile,
  read,
  sourceFilesUnder,
} from '../../fitness/fitness-helpers.mjs';

const failures = [];
const file = path => moduleFile('feature-conversation', path);

checkRequiredFiles(failures, [
  file('README.md'),
  file('index.ts'),
  file('composition.ts'),
  file('openai.ts'),
  file('ui.ts'),
  file('domain/index.ts'),
  file('application/index.ts'),
  file('domain/input/instruction-intent.ts'),
  file('application/ports/inbound/classify-instruction-intent.ts'),
  file('application/use-cases/classify-instruction-intent-use-case.ts'),
  file('domain/execution/instruction-correlation.ts'),
  file('application/ports/inbound/route-instruction-request.ts'),
  file('application/use-cases/route-instruction-request-use-case.ts'),
  file('domain/execution/coordination-approval.ts'),
  file('application/ports/inbound/resolve-coordination-approval.ts'),
  file('application/use-cases/resolve-coordination-approval-use-case.ts'),
  file('composition/bind-workflow-to-channel.ts'),
]);

sourceFilesUnder(file('domain')).forEach(file => {
  check(
    failures,
    !/adapters[/']|application[/']|@openai|@collab\/feature-|@nestjs|socket\.io|chat-gateway|\bReact\b/.test(read(file)),
    'chat domain stays inward-facing',
    file,
  );
});

sourceFilesUnder(file('application')).forEach(file => {
  check(
    failures,
    !/adapters[/']|@openai|@nestjs|socket\.io|chat-gateway|@collab\/feature-agent-runtime|\bReact\b/.test(read(file)),
    'chat application stays adapter-independent',
    file,
  );
});

const indexEntry = read(file('index.ts'));
check(failures, !indexEntry.includes('adapters/'), 'chat core index does not export adapters', file('index.ts'));
check(failures, !indexEntry.includes('composition/'), 'chat core index does not export composition helpers', file('index.ts'));
check(
  failures,
  read(file('composition.ts')).includes('composition/bind-workflow-to-channel'),
  'chat composition helpers have an explicit entry',
  file('composition.ts'),
);
check(
  failures,
  read(file('openai.ts')).includes('adapters/outbound/openai'),
  'chat OpenAI adapter has an explicit entry',
  file('openai.ts'),
);
check(
  failures,
  read(file('domain/input/instruction-intent.ts')).includes('workspace_change_requested') &&
    read(file('application/use-cases/classify-instruction-intent-use-case.ts')).includes('classifyInstructionIntent'),
  'conversation owns instruction intent language',
  file('domain/input/instruction-intent.ts'),
);
check(
  failures,
  read(file('domain/execution/instruction-correlation.ts')).includes('ConversationRequestRef') &&
    read(file('domain/execution/instruction-correlation.ts')).includes('ConversationTaskRef') &&
    read(file('application/use-cases/route-instruction-request-use-case.ts')).includes('routeForInstructionIntent') &&
    indexEntry.includes('createRouteInstructionRequestUseCase'),
  'conversation owns request/task correlation and instruction route language',
  file('domain/execution/instruction-correlation.ts'),
);

if (failures.length) {
  console.error(`Chat fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Chat fitness passed');
}
