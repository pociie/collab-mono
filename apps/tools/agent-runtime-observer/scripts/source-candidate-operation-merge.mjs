export function sameSourceOperation(left, right) {
  if (
    left.kind === 'set-registered-component-recipe-default' ||
    right.kind === 'set-registered-component-recipe-default'
  ) {
    return (
      left.kind === right.kind &&
      left.adapterId === right.adapterId &&
      left.targetFile === right.targetFile
    );
  }
  return left.variable === right.variable && left.targetFile === right.targetFile;
}

export function upsertSourceOperation(operations, operation) {
  const next = structuredClone(operations);
  const index = next.findIndex(existing => sameSourceOperation(existing, operation));
  if (index >= 0) next[index] = structuredClone(operation);
  else next.push(structuredClone(operation));
  return next;
}
