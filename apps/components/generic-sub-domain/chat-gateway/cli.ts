import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import {
  SUBMIT_PROMPT,
  type SubmitPrompt,
} from './application/ports/inbound/prompt-submission-use-case-ports.js';
import { runChatPromptCli } from './adapters/inbound/cli/chat-prompt-cli-runner.js';
import {
  CHAT_PROMPT_CLI_USAGE,
} from './adapters/inbound/cli/chat-prompt-cli-request.js';
import {
  chatGatewayTestRuntimeEnabled,
} from './composition/chat-gateway-test-runtime.js';

async function main(): Promise<void> {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    process.stdout.write(CHAT_PROMPT_CLI_USAGE);
    return;
  }

  chatGatewayTestRuntimeEnabled(process.env);
  const app = await NestFactory.createApplicationContext(AppModule, {
    abortOnError: false,
    logger: false,
  });

  try {
    const submitPrompt = app.get<SubmitPrompt>(SUBMIT_PROMPT);
    const exitCode = await runChatPromptCli({
      argv: process.argv.slice(2),
      io: {
        cwd: process.cwd(),
        env: process.env,
        stdin: process.stdin,
        stdout: process.stdout,
        stderr: process.stderr,
      },
      submitPrompt,
    });
    process.exitCode = exitCode;
  } finally {
    await app.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
