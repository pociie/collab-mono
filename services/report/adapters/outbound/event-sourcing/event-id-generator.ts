export interface EventIdGenerator {
  next(prefix: string): string;
}
