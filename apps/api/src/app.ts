import express from "express";
import helmet from "helmet";
import { api } from "./api.routes";
import { health } from "./app.controller";
import { authHandler } from "./auth/auth";
import { setClientIp } from "./http/client-ip";
import { errorHandler, requestLogger } from "./http/request-logger";

const app = express();

app.use(helmet());
app.use(requestLogger);
app.use(setClientIp);

// Better Auth parses its own request bodies, so it must be mounted before express.json()
app.all("/api/auth/*splat", authHandler);
app.use(express.json());

app.get("/health", health);
app.use("/api", api);
app.use(errorHandler);

export default app;
