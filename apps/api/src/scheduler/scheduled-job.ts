export interface ScheduledJob {
  name: string;
  start(): void;
  stop(): Promise<void>;
}
