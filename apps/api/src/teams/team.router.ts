import { Router } from "express";
import { requireAuth } from "../auth/auth.middleware";
import { validateBody } from "../validation/validate-body";
import { create, index } from "./team.controller";
import { authorizeTeam } from "./team.middleware";
import { createTeamSchema } from "./team.schemas";

const teamsRouter = Router();

teamsRouter.get("/", requireAuth, authorizeTeam("index"), index);
teamsRouter.post("/", requireAuth, authorizeTeam("create"), validateBody(createTeamSchema), create);

export default teamsRouter;
