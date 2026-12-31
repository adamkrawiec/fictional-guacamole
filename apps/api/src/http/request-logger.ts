import { STATUS_CODES } from "node:http";
import type { ErrorRequestHandler, Response } from "express";
import type { Logger } from "pino";
import { pinoHttp } from "pino-http";
import { logger } from "../logger";

type SerializedRequest = { url: string; query?: Record<string, unknown> };

const LOGGED_QUERY_PARAMS = ["title", "page", "pageSize", "limit"];
const MAX_LOGGED_VALUE_LENGTH = 200;

const safeQuery = (query: Record<string, unknown> = {}) => {
  const entries = LOGGED_QUERY_PARAMS.flatMap((name) => {
    const value = query[name];
    return typeof value === "string" ? [[name, value.slice(0, MAX_LOGGED_VALUE_LENGTH)]] : [];
  });
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
};

const withSafeQuery = (req: SerializedRequest) => ({
  ...req,
  url: req.url.split("?")[0],
  query: safeQuery(req.query),
});

export const createRequestLogger = (baseLogger: Logger) =>
  pinoHttp({
    logger: baseLogger,
    autoLogging: { ignore: (req) => req.url === "/health" },
    customLogLevel: (_req, res, err) => (err || res.statusCode >= 500 ? "error" : "info"),
    customProps: (_req, res) => ({ userId: (res as Response).locals?.user?.id }),
    serializers: { req: withSafeQuery },
  });

export const requestLogger = createRequestLogger(logger);

type HttpError = Error & { status?: number; statusCode?: number; expose?: boolean };

const clientErrorStatus = (err: HttpError) => {
  const status = err.status ?? err.statusCode;
  return Number.isInteger(status) && status !== undefined && status >= 400 && status < 500
    ? status
    : undefined;
};

export const errorHandler: ErrorRequestHandler = (err: HttpError, _req, res, next) => {
  const status = clientErrorStatus(err);
  if (status === undefined) res.err = err;
  if (res.headersSent) return next(err);

  if (status !== undefined) {
    res.status(status).json({ error: err.expose ? err.message : STATUS_CODES[status] });
    return;
  }
  res.status(500).json({ error: "Internal server error" });
};
