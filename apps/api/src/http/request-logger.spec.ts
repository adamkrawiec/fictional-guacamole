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
  app.use(express.json({ limit: "1kb" }));
  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.get("/signed-in", (_req, res) => {
    res.locals.user = { id: "user-1" };
    res.json({ ok: true });
  });
  app.get("/boom", () => {
    throw new Error("kaboom");
  });
  app.post("/echo", (req, res) => res.json(req.body));
  app.get("/teapot", () => {
    throw Object.assign(new Error("internal detail"), { status: 418, expose: false });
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

  it("never logs query params outside the allowlist, so tokens in links stay out", async () => {
    const { app, lines } = appWithLogs();

    await request(app).get("/missing?token=SECRETTOKEN&callbackURL=%2F").expect(404);

    expect(JSON.stringify(lines)).not.toContain("SECRETTOKEN");
    expect(lines[0]).toMatchObject({ req: { method: "GET", url: "/missing" } });
    expect(lines[0].req).not.toHaveProperty("query");
  });

  it("logs the search phrase and paging, and nothing else from the query", async () => {
    const { app, lines } = appWithLogs();

    await request(app)
      .get("/missing?title=Buy%20milk&page=2&pageSize=5&token=SECRETTOKEN")
      .expect(404);

    expect(lines[0]).toMatchObject({
      req: { url: "/missing", query: { title: "Buy milk", page: "2", pageSize: "5" } },
    });
    expect(Object.keys((lines[0].req as { query: object }).query)).toEqual([
      "title",
      "page",
      "pageSize",
    ]);
    expect(JSON.stringify(lines)).not.toContain("SECRETTOKEN");
  });

  it("logs only single string values, cut to 200 characters", async () => {
    const { app, lines } = appWithLogs();

    await request(app)
      .get(`/missing?title=${"x".repeat(300)}&page=1&page=2`)
      .expect(404);

    expect(lines[0]).toMatchObject({ req: { query: { title: "x".repeat(200) } } });
    expect((lines[0].req as { query: object }).query).not.toHaveProperty("page");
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

  it("keeps the 400 for a malformed JSON body, logged as info", async () => {
    const { app, lines } = appWithLogs();

    const res = await request(app)
      .post("/echo")
      .set("Content-Type", "application/json")
      .send('{"title": ');

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
    expect(lines[0]).toMatchObject({ level: 30, res: { statusCode: 400 } });
    expect(lines[0]).not.toHaveProperty("err");
  });

  it("keeps the 413 for a body that is too large", async () => {
    const { app } = appWithLogs();

    const res = await request(app)
      .post("/echo")
      .send({ text: "x".repeat(2048) });

    expect(res.status).toBe(413);
  });

  it("hides the message of a client error that isn't meant to be shown", async () => {
    const { app } = appWithLogs();

    const res = await request(app).get("/teapot");

    expect(res.status).toBe(418);
    expect(res.body).toEqual({ error: "I'm a Teapot" });
  });
});
