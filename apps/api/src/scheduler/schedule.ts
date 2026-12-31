export interface Schedule {
  name: string;
  start(): void;
  stop(): Promise<void>;
}
