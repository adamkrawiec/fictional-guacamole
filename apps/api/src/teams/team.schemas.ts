import Joi from "joi";

export type CreateTeamBody = {
  name: string;
  managerId?: string | null;
};

export type UpdateTeamBody = {
  name?: string;
  managerId?: string | null;
};

const name = Joi.string().trim().min(1).max(100);
const managerId = Joi.string().trim().min(1).allow(null);

export const createTeamSchema = Joi.object<CreateTeamBody>({
  name: name.required(),
  managerId,
});

export const updateTeamSchema = Joi.object<UpdateTeamBody>({ name, managerId })
  .min(1)
  .messages({ "object.min": "Send at least one of name, managerId" });
