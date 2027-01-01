import express from "express";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { matchesSecret, resolveClientIp, setClientIp } from "./client-ip";

const viewer = "203.0.113.7";
const edge = "130.176.0.1";
const alb = "172.31.0.10";

describe("resolveClientIp", () => {
  it.each([
    ["CloudFront to the instance", edge, viewer, 0, true, viewer],
    ["CloudFront and the ALB", alb, `${viewer}, ${edge}`, 1, true, viewer],
    ["spoofed entries through CloudFront", edge, `1.1.1.1, ${viewer}`, 0, true, viewer],
    ["spoofed entries behind both", alb, `1.1.1.1, ${viewer}, ${edge}`, 1, true, viewer],
    ["direct to the instance", viewer, "1.1.1.1", 0, false, viewer],
    ["direct to the ALB", alb, `1.1.1.1, ${viewer}`, 1, false, viewer],
    ["no forwarded header", viewer, undefined, 1, false, viewer],
    ["an empty forwarded entry", edge, "1.1.1.1, ", 0, true, edge],
  ])("%s", (_case, socketAddress, forwardedFor, proxyHops, viaCloudFront, expected) => {
    expect(resolveClientIp({ socketAddress, forwardedFor, proxyHops, viaCloudFront })).toBe(
      expected,
    );
  });
});

describe("matchesSecret", () => {
  it("accepts only the configured secret", () => {
    expect(matchesSecret("s3cret", "s3cret")).toBe(true);
    expect(matchesSecret("s3creT", "s3cret")).toBe(false);
    expect(matchesSecret("longer-s3cret", "s3cret")).toBe(false);
  });

  it("rejects everything when either side is missing", () => {
    expect(matchesSecret(undefined, "s3cret")).toBe(false);
    expect(matchesSecret("s3cret", undefined)).toBe(false);
    expect(matchesSecret("", "")).toBe(false);
  });
});

describe("setClientIp", () => {
  const app = express();
  app.use(setClientIp);
  app.get("/", (req, res) => {
    res.json({ ip: req.get("x-client-ip") });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("overwrites a client-sent x-client-ip", async () => {
    const res = await request(app).get("/").set("x-client-ip", "1.1.1.1");

    expect(res.body.ip).toMatch(/127\.0\.0\.1$/);
  });

  it("takes the forwarded address when the origin secret matches", async () => {
    vi.stubEnv("ORIGIN_SECRET", "s3cret");

    const res = await request(app)
      .get("/")
      .set("X-Origin-Secret", "s3cret")
      .set("X-Forwarded-For", `1.1.1.1, ${viewer}`);

    expect(res.body.ip).toBe(viewer);
  });

  it("ignores the forwarded address when the origin secret is wrong", async () => {
    vi.stubEnv("ORIGIN_SECRET", "s3cret");

    const res = await request(app)
      .get("/")
      .set("X-Origin-Secret", "guess")
      .set("X-Forwarded-For", viewer);

    expect(res.body.ip).toMatch(/127\.0\.0\.1$/);
  });
});
