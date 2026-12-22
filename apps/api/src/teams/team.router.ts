import { Router } from "express";
import { requireAuth } from "../auth/auth.middleware";
import { destroy, index } from "./team.controller";
import { authorizeTeam, loadTeam } from "./team.middleware";

const teamsRouter = Router();

teamsRouter.get("/", requireAuth, authorizeTeam("index"), index);
teamsRouter.delete("/:id", requireAuth, loadTeam, authorizeTeam("destroy"), destroy);

export default teamsRouter;
