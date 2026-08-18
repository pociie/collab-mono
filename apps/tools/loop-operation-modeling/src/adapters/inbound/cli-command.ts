export type CliCommand =
  | { readonly kind: 'help' }
  | { readonly kind: 'capabilities' }
  | {
      readonly kind: 'graph_inspect';
      readonly files: readonly string[];
      readonly changedDocumentIds: readonly string[];
      readonly portable: boolean;
      readonly targetRevisionRef?: string;
      readonly legacy: boolean;
    }
  | { readonly kind: 'phase_candidate_evaluate'; readonly requestFile: string };

const requiredValue = (arguments_: readonly string[], index: number, option: string): string => {
  const value = arguments_[index + 1];
  if (!value || value.startsWith('-')) throw new Error(`${option} requires a value`);
  return value;
};

const parseGraph = (arguments_: readonly string[], legacy: boolean): CliCommand => {
  const files: string[] = [];
  const changedDocumentIds: string[] = [];
  let portable = false;
  let targetRevisionRef: string | undefined;
  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    if (argument === '--changed') {
      changedDocumentIds.push(requiredValue(arguments_, index, '--changed'));
      index += 1;
    } else if (argument === '--portable') {
      portable = true;
    } else if (argument === '--target-revision') {
      if (targetRevisionRef !== undefined) throw new Error('--target-revision may be provided once');
      targetRevisionRef = requiredValue(arguments_, index, '--target-revision');
      index += 1;
    } else if (argument.startsWith('-')) {
      throw new Error(`unknown option: ${argument}`);
    } else {
      files.push(argument);
    }
  }
  if (files.length === 0) throw new Error('at least one explicit .loopop file is required');
  if (legacy && (portable || targetRevisionRef !== undefined)) {
    throw new Error('portable output requires the graph inspect subcommand');
  }
  if (portable && !targetRevisionRef) {
    throw new Error('--portable requires --target-revision');
  }
  if (!portable && targetRevisionRef !== undefined) {
    throw new Error('--target-revision requires --portable');
  }
  return Object.freeze({
    kind: 'graph_inspect',
    files: Object.freeze(files),
    changedDocumentIds: Object.freeze(changedDocumentIds),
    portable,
    targetRevisionRef,
    legacy,
  });
};

export const parseCliCommand = (arguments_: readonly string[]): CliCommand => {
  const [command, subcommand, ...rest] = arguments_;
  if (!command) throw new Error('a command or explicit .loopop file is required');
  if (command === '--help' || command === '-h' || command === 'help') {
    if (arguments_.length !== 1) throw new Error('help accepts no additional arguments');
    return Object.freeze({ kind: 'help' });
  }
  if (command === 'capabilities') {
    if (subcommand !== undefined && subcommand !== '--json') {
      throw new Error(`unknown option: ${subcommand}`);
    }
    if (rest.length > 0) throw new Error(`unknown option: ${rest[0]}`);
    return Object.freeze({ kind: 'capabilities' });
  }
  if (command === 'graph') {
    if (subcommand !== 'inspect') throw new Error('graph requires the inspect subcommand');
    return parseGraph(rest, false);
  }
  if (command === 'phase') {
    if (subcommand !== 'evaluate') throw new Error('phase requires the evaluate subcommand');
    let requestFile: string | undefined;
    for (let index = 0; index < rest.length; index += 1) {
      const argument = rest[index];
      if (argument !== '--request') throw new Error(`unknown option: ${argument}`);
      if (requestFile !== undefined) throw new Error('--request may be provided once');
      requestFile = requiredValue(rest, index, '--request');
      index += 1;
    }
    if (!requestFile) throw new Error('phase evaluate requires --request');
    return Object.freeze({ kind: 'phase_candidate_evaluate', requestFile });
  }
  return parseGraph(arguments_, true);
};

export const cliHelp = `collab-loop-model commands:
  capabilities --json
  graph inspect --portable --target-revision <ref> <file...> [--changed <document-id>...]
  phase evaluate --request <request.json>

Legacy local graph inspection:
  collab-loop-model <file...> [--changed <document-id>...]
`;
