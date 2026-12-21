import { Router } from "express";
import { requireAuth } from "../auth/auth.middleware";
import { index } from "./team.controller";
import { authorizeTeam } from "./team.middleware";

const teamsRouter = Router();

teamsRouter.get("/", requireAuth, authorizeTeam("index"), index);

export default teamsRouter;
