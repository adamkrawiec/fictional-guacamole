import { type AuthSession, userCan } from "../auth/auth.middleware";
import type { Todo } from "../generated/prisma/client";

type Actor = AuthSession["user"];
type Target = Pick<Todo, "userId"> & Partial<Pick<Todo, "completedAt">>;
type Check = (actor: Actor, target?: Target) => Promise<boolean>;

const isOwner = (actor: Actor, target?: Target) =>
  target !== undefined && target.userId === actor.id;

export const todoPolicy = {
  index: (actor) => userCan(actor, { todo: ["list"] }),
  summary: (actor) => userCan(actor, { todo: ["list"] }),
  myTodos: async (_actor) => true,
  create: async (actor, target) => isOwner(actor, target) || userCan(actor, { todo: ["create"] }),
  update: async (actor, target) => isOwner(actor, target) || userCan(actor, { todo: ["update"] }),
  complete: async (actor, target) =>
    !target?.completedAt && (isOwner(actor, target) || userCan(actor, { todo: ["update"] })),
  destroy: async (actor, target) => isOwner(actor, target) || userCan(actor, { todo: ["delete"] }),
} satisfies Record<string, Check>;

export type TodoAction = keyof typeof todoPolicy;
