import type { ErrorRequestHandler, Response } from "express";
import type { Logger } from "pino";
import { pinoHttp } from "pino-http";
import { logger } from "../logger";

export const createRequestLogger = (baseLogger: Logger) =>
  pinoHttp({
    logger: baseLogger,
    autoLogging: { ignore: (req) => req.url === "/health" },
    customLogLevel: (_req, res, err) => (err || res.statusCode >= 500 ? "error" : "info"),
    customProps: (_req, res) => ({ userId: (res as Response).locals?.user?.id }),
  });

export const requestLogger = createRequestLogger(logger);

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  res.err = err;
  if (res.headersSent) return next(err);
  res.status(500).json({ error: "Internal server error" });
};
