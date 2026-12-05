import express from "express";
import pino from "pino";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { redactPaths } from "../logger";
import { createRequestLogger, errorHandler } from "./request-logger";

function appWithLogs() {
  const lines: Record<string, unknown>[] = [];
  const stream = { write: (line: string) => lines.push(JSON.parse(line)) };
  const app = express();
  app.use(createRequestLogger(pino({ redact: redactPaths }, stream)));
  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.get("/signed-in", (_req, res) => {
    res.locals.user = { id: "user-1" };
    res.json({ ok: true });
  });
  app.get("/boom", () => {
    throw new Error("kaboom");
  });
  app.use(errorHandler);
  return { app, lines };
}

describe("request logger", () => {
  it("logs one line per request with method, path, status, duration and the user id", async () => {
    const { app, lines } = appWithLogs();

    await request(app).get("/signed-in").expect(200);

    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      level: 30,
      msg: "request completed",
      userId: "user-1",
      req: { method: "GET", url: "/signed-in" },
      res: { statusCode: 200 },
      responseTime: expect.any(Number),
    });
  });

  it("logs client errors at info level, not as errors", async () => {
    const { app, lines } = appWithLogs();

    await request(app).get("/missing").expect(404);

    expect(lines[0]).toMatchObject({ level: 30, res: { statusCode: 404 } });
  });

  it("never logs the session cookie or the authorization header", async () => {
    const { app, lines } = appWithLogs();

    await request(app)
      .get("/signed-in")
      .set("Cookie", "better-auth.session_token=secret")
      .set("Authorization", "Bearer secret")
      .expect(200);

    expect(JSON.stringify(lines)).not.toContain("secret");
    expect(lines[0]).toMatchObject({
      req: { headers: { cookie: "[Redacted]", authorization: "[Redacted]" } },
    });
  });

  it("skips the health check", async () => {
    const { app, lines } = appWithLogs();

    await request(app).get("/health").expect(200);

    expect(lines).toEqual([]);
  });

  it("logs an unhandled error with its stack and answers with a JSON 500", async () => {
    const { app, lines } = appWithLogs();

    const res = await request(app).get("/boom");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Internal server error" });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      level: 50,
      res: { statusCode: 500 },
      err: { message: "kaboom", stack: expect.stringContaining("kaboom") },
    });
  });
});
