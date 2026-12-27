import { Router } from "express";
import { requireAuth } from "../auth/auth.middleware";
import { validateBody } from "../validation/validate-body";
import { create, destroy, index, show, update } from "./team.controller";
import { authorizeTeam, loadTeam } from "./team.middleware";
import { createTeamSchema, updateTeamSchema } from "./team.schemas";
import * as members from "./team-member.controller";
import { addTeamMemberSchema } from "./team-member.schemas";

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

teamsRouter.get("/:id/members", requireAuth, loadTeam, authorizeTeam("show"), members.index);
teamsRouter.post(
  "/:id/members",
  requireAuth,
  loadTeam,
  authorizeTeam("update"),
  validateBody(addTeamMemberSchema),
  members.create,
);
teamsRouter.delete(
  "/:id/members/:userId",
  requireAuth,
  loadTeam,
  authorizeTeam("update"),
  members.destroy,
);

export default teamsRouter;
