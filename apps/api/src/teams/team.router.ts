import { Router } from "express";
import { requireAuth } from "../auth/auth.middleware";
import { validateBody } from "../validation/validate-body";
import { create, destroy, index } from "./team.controller";
import { authorizeTeam, loadTeam } from "./team.middleware";
import { createTeamSchema } from "./team.schemas";

const teamsRouter = Router();

teamsRouter.get("/", requireAuth, authorizeTeam("index"), index);
teamsRouter.post("/", requireAuth, authorizeTeam("create"), validateBody(createTeamSchema), create);
teamsRouter.delete("/:id", requireAuth, loadTeam, authorizeTeam("destroy"), destroy);

export default teamsRouter;
