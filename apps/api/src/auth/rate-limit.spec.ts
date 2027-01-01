import "../env";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import app from "../app";
import { auth } from "./auth";

const secret = "spec-origin-secret";

const post = (path: string, forwardedFor: string, originSecret = secret) =>
  request(app)
    .post(`/api/auth${path}`)
    .set("X-Forwarded-For", forwardedFor)
    .set("X-Origin-Secret", originSecret)
    .send({ email: "rate-limit-spec@example.com", password: "wrong-password-123" });

const statuses = async (count: number, send: (attempt: number) => request.Test) => {
  const result: number[] = [];
  for (let attempt = 0; attempt < count; attempt++) result.push((await send(attempt)).status);
  return result;
};

describe("auth rate limiting", () => {
  let wasEnabled: boolean;

  beforeAll(async () => {
    const context = await auth.$context;
    wasEnabled = context.rateLimit.enabled;
    context.rateLimit.enabled = true;
    vi.stubEnv("ORIGIN_SECRET", secret);
    vi.stubEnv("PROXY_HOPS", "0");
  });

  afterAll(async () => {
    (await auth.$context).rateLimit.enabled = wasEnabled;
    vi.unstubAllEnvs();
  });

  it("limits repeated failed sign-ins per client", async () => {
    const attempts = await statuses(6, () => post("/sign-in/email", "203.0.113.1"));

    expect(attempts).toEqual([401, 401, 401, 401, 401, 429]);
    expect((await post("/sign-in/email", "203.0.113.2")).status).toBe(401);
  });

  it("is not escaped by spoofed headers", async () => {
    await statuses(5, () => post("/sign-in/email", "203.0.113.3"));

    const forged = await post("/sign-in/email", "1.1.1.1, 203.0.113.3").set(
      "X-Client-Ip",
      "2.2.2.2",
    );

    expect(forged.status).toBe(429);
  });

  it("limits a client that reaches the origin directly, whatever it forwards", async () => {
    const attempts = await statuses(6, (attempt) =>
      post("/sign-in/email", `198.51.100.${attempt}`, "guess"),
    );

    expect(attempts.at(-1)).toBe(429);
  });

  it("separates clients behind the load balancer", async () => {
    vi.stubEnv("PROXY_HOPS", "1");
    await statuses(5, () => post("/sign-in/email", "203.0.113.4, 130.176.0.1"));

    expect((await post("/sign-in/email", "203.0.113.4, 130.176.0.1")).status).toBe(429);
    expect((await post("/sign-in/email", "203.0.113.5, 130.176.0.1")).status).toBe(401);
    vi.stubEnv("PROXY_HOPS", "0");
  });

  it.each([
    ["/sign-up/email", 5, "203.0.113.6"],
    ["/send-verification-email", 3, "203.0.113.7"],
  ])("allows %s %i times a minute", async (path, max, ip) => {
    const attempts = await statuses(max + 1, () => post(path, ip));

    expect(attempts.slice(0, max)).not.toContain(429);
    expect(attempts.at(-1)).toBe(429);
  });
});
