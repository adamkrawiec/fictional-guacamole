import { Router } from "express";
import { validateBody } from "../../validation/validate-body";
import { authorizeTeam } from "../team.middleware";
import { create, destroy, index } from "./team-member.controller";
import { addTeamMemberSchema } from "./team-member.schemas";

export const teamMembersRouter = Router();

teamMembersRouter.get("/", authorizeTeam("show"), index);
teamMembersRouter.post("/", authorizeTeam("update"), validateBody(addTeamMemberSchema), create);
teamMembersRouter.delete("/:userId", authorizeTeam("update"), destroy);
