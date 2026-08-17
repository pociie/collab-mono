#!/usr/bin/env node
import { readFile, stat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

import { createOperationDocumentGraphInspector } from '../../composition/index.js';
import { BoundedDocumentSourceSet } from '../../domain/document-source.js';

const parseArguments = (arguments_: readonly string[]): {
  readonly files: readonly string[];
  readonly changedDocumentIds: readonly string[];
} => {
  const files: string[] = [];
  const changedDocumentIds: string[] = [];
  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    if (argument === '--changed') {
      const value = arguments_[index + 1];
      if (!value) throw new Error('--changed requires a document identifier');
      changedDocumentIds.push(value);
      index += 1;
    } else if (argument.startsWith('-')) {
      throw new Error(`unknown option: ${argument}`);
    } else {
      files.push(argument);
    }
  }
  if (files.length === 0) throw new Error('at least one explicit .loopop file is required');
  return { files, changedDocumentIds };
};

const main = async (): Promise<void> => {
  const arguments_ = parseArguments(process.argv.slice(2));
  BoundedDocumentSourceSet.assertDocumentCount(arguments_.files.length);
  BoundedDocumentSourceSet.assertChangedDocumentCount(
    arguments_.changedDocumentIds.length,
    arguments_.files.length,
  );
  const statistics = await Promise.all(arguments_.files.map(file => stat(file)));
  BoundedDocumentSourceSet.assertByteLengths(statistics.map(item => item.size));
  const sources = await Promise.all(
    arguments_.files.map(async file => ({
      uri: pathToFileURL(file).toString(),
      content: await readFile(file, 'utf8'),
    })),
  );
  const graph = await createOperationDocumentGraphInspector().execute({
    sources,
    changedDocumentIds: arguments_.changedDocumentIds,
  });
  process.stdout.write(`${JSON.stringify(graph.snapshot(), undefined, 2)}\n`);
  if (graph.hasErrors) process.exitCode = 1;
};

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 2;
});
