import { Router } from "express";
import { requireAuth } from "../auth/auth.middleware";
import { validateBody } from "../validation/validate-body";
import { create, destroy, index, show, update } from "./team.controller";
import { authorizeTeam, loadTeam } from "./team.middleware";
import { createTeamSchema, updateTeamSchema } from "./team.schemas";
import { teamMembersRouter } from "./teamMembers/team-member.router";

const teamsRouter = Router();

teamsRouter.get("/", requireAuth, authorizeTeam("index"), index);
teamsRouter.post("/", requireAuth, authorizeTeam("create"), validateBody(createTeamSchema), create);
teamsRouter.get("/:id", requireAuth, loadTeam, authorizeTeam("show"), show);
teamsRouter.patch(
  "/:id",
  requireAuth,
  loadTeam,
  authorizeTeam("update"),
  validateBody(updateTeamSchema),
  update,
);
teamsRouter.delete("/:id", requireAuth, loadTeam, authorizeTeam("destroy"), destroy);

teamsRouter.use("/:id/members", requireAuth, loadTeam, teamMembersRouter);

export default teamsRouter;
