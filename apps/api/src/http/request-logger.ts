import { STATUS_CODES } from "node:http";
import type { ErrorRequestHandler, Response } from "express";
import type { Logger } from "pino";
import { pinoHttp } from "pino-http";
import { logger } from "../logger";

type SerializedRequest = { url: string; query?: unknown };

const withoutQuery = (req: SerializedRequest) => ({
  ...req,
  url: req.url.split("?")[0],
  query: undefined,
});

export const createRequestLogger = (baseLogger: Logger) =>
  pinoHttp({
    logger: baseLogger,
    autoLogging: { ignore: (req) => req.url === "/health" },
    customLogLevel: (_req, res, err) => (err || res.statusCode >= 500 ? "error" : "info"),
    customProps: (_req, res) => ({ userId: (res as Response).locals?.user?.id }),
    serializers: { req: withoutQuery },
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
