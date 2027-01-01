import pino from "pino";

const env = process.env.NODE_ENV;

export const redactPaths = [
  "req.headers.cookie",
  "req.headers.authorization",
  'req.headers["x-origin-secret"]',
  'res.headers["set-cookie"]',
];

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (env === "test" ? "silent" : "info"),
  redact: redactPaths,
  transport: env === "production" || env === "test" ? undefined : { target: "pino-pretty" },
});
