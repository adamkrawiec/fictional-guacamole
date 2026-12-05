// Must stay the first import so env vars are set before any other module reads them
import "./env";
import app from "./app";
import { logger } from "./logger";

const PORT = Number(process.env.PORT) || 8000;

app.listen(PORT, () => {
  logger.info({ port: PORT }, "server listening");
});
