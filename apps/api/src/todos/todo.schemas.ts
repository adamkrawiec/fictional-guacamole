import Joi from "joi";

export type CreateTodoBody = {
  title: string;
  deadline: Date;
  ownerId?: string | null;
};

const title = Joi.string().trim().min(1).max(200);
const deadline = Joi.date().iso();
const ownerId = Joi.string().trim().min(1).allow(null);

export const createTodoSchema = Joi.object<CreateTodoBody>({
  title: title.required(),
  deadline: deadline.required(),
  ownerId,
});
