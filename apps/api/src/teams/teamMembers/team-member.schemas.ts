import Joi from "joi";

export type AddTeamMemberBody = {
  userId: string;
};

export const addTeamMemberSchema = Joi.object<AddTeamMemberBody>({
  userId: Joi.string().trim().min(1).required(),
});
