import Joi from "joi";

export type CreateTodoBody = {
  title: string;
  startsAt?: Date | null;
  deadline: Date;
  ownerId?: string | null;
};

const title = Joi.string().trim().min(1);
const startsAt = Joi.date()
  .iso()
  .max(Joi.ref("deadline"))
  .allow(null)
  .messages({ "date.max": '"startsAt" must not be after the deadline' });
const deadline = Joi.date().iso();
const ownerId = Joi.string().trim().min(1).allow(null);

export const createTodoSchema = Joi.object<CreateTodoBody>({
  title: title.required(),
  startsAt,
  deadline: deadline.required(),
  ownerId,
});
