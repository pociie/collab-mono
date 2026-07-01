export interface RuntimeClock {
  now(): Date;
  nowMs(): number;
}

export class SystemRuntimeClock implements RuntimeClock {
  now(): Date {
    return new Date();
  }

  nowMs(): number {
    return Date.now();
  }
}
