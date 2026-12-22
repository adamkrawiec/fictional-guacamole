import { Router } from "express";
import { requireAuth } from "../auth/auth.middleware";
import { validateBody } from "../validation/validate-body";
import { create, index, destroy, index } from "./team.controller";
import { createTeamSchema } from "./team.schemas";
import { authorizeTeam, loadTeam } from "./team.middleware";


const teamsRouter = Router();

teamsRouter.get("/", requireAuth, authorizeTeam("index"), index);
teamsRouter.post("/", requireAuth, authorizeTeam("create"), validateBody(createTeamSchema), create);
teamsRouter.delete("/:id", requireAuth, loadTeam, authorizeTeam("destroy"), destroy);


export default teamsRouter;
