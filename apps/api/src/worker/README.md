# Worker

The worker runs **jobs**: background tasks taken from a queue, one at a time. Today the only queue is the email queue (SQS in production), and every job is an `EmailJob`.

- `../worker.ts`: the entry point. Polls the queue until SIGTERM/SIGINT.
- `sqs-worker.ts`: `processBatch()` receives a batch of messages, parses each into a job, runs the handler, and deletes the message once it's done. A message whose handler fails isn't deleted, so SQS retries it, and moves it to the dead-letter queue after 5 attempts.

Jobs are enqueued by the API and by the scheduler (see `../scheduler`), through `queue/email-queue.ts`. They're handled in `emails/handle-email-job.ts`.

## Running it locally

```sh
pnpm --filter @guacamole/api build
pnpm --filter @guacamole/api worker
```

It needs `EMAIL_QUEUE_URL`. Without it, the API and the scheduler send emails themselves, so the worker is only needed against a real queue.
