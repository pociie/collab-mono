export interface DocumentSequenceReader {
  getPreviousIds(id: string): string[];
  getNextIds(id: string): string[];
  traceBackward(id: string): string[];
  traceForward(id: string): string[];
  findPath(from: string, to: string): string[] | null;
}
