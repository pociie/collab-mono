import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { runChatPromptCli } from './adapters/inbound/cli/chat-prompt-cli-runner.js';
import { CHAT_PROMPT_CLI_USAGE } from './adapters/inbound/cli/chat-prompt-cli-request.js';
import { rejectCliWithoutOboAuthority } from './adapters/inbound/cli/cli-obo-authority-policy.js';
import { runWithSocketRequestAuthority } from './adapters/security/socket-request-authority-context.js';
import {
  SUBMIT_PROMPT,
  type SubmitPrompt,
} from './application/ports/inbound/prompt-submission-use-case-ports.js';
import { chatGatewayTestRuntimeEnabled } from './composition/chat-gateway-test-runtime.js';

async function main(): Promise<void> {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    process.stdout.write(CHAT_PROMPT_CLI_USAGE);
    return;
  }

  const testRuntimeEnabled = chatGatewayTestRuntimeEnabled(process.env);
  if (!testRuntimeEnabled) {
    process.exitCode = rejectCliWithoutOboAuthority(process.stderr);
    return;
  }

  const testAuthority = testCliAuthority(process.env);

  const app = await NestFactory.createApplicationContext(AppModule, {
    abortOnError: false,
    logger: false,
  });
  try {
    const submitPrompt = app.get<SubmitPrompt>(SUBMIT_PROMPT);
    process.exitCode = await runWithSocketRequestAuthority(testAuthority, () =>
      runChatPromptCli({
        argv: process.argv.slice(2),
        io: {
          cwd: process.cwd(),
          env: process.env,
          stdin: process.stdin,
          stdout: process.stdout,
          stderr: process.stderr,
        },
        submitPrompt,
      }),
    );
  } finally {
    await app.close();
  }
}

function testCliAuthority(environment: NodeJS.ProcessEnv) {
  const opaqueSession = environment['COLLAB_CHAT_TEST_SESSION'];
  const principalId = environment['COLLAB_CHAT_TEST_PRINCIPAL_ID'];
  const teamId = environment['COLLAB_CHAT_TEST_TEAM_ID'];
  if (
    typeof opaqueSession !== 'string' ||
    opaqueSession.length < 32 ||
    opaqueSession.length > 512 ||
    !safeTestIdentifier(principalId) ||
    !safeTestIdentifier(teamId)
  ) {
    throw new Error('Chat Gateway test CLI authority is invalid');
  }
  return Object.freeze({
    opaqueSession,
    principalId,
    memberships: Object.freeze([
      Object.freeze({ teamId, role: 'member' as const, projectIds: Object.freeze([]) }),
    ]),
    expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
  });
}

function safeTestIdentifier(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= 200 &&
    /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value)
  );
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
