import { type AuthSession, userCan } from "../auth/auth.middleware";
import type { Todo } from "../generated/prisma/client";

type Actor = AuthSession["user"];
type Target = Pick<Todo, "userId"> & Partial<Pick<Todo, "completedAt">>;
type Check = (actor: Actor, target?: Target) => Promise<boolean>;

const isOwner = (actor: Actor, target?: Target) =>
  target !== undefined && target.userId === actor.id;

export const todoPolicy = {
  myTodos: (actor) => userCan(actor, { todo: ["read"] }),
  create: async (actor, target) => isOwner(actor, target) && userCan(actor, { todo: ["create"] }),
  update: async (actor, target) => isOwner(actor, target),
  complete: async (actor, target) => isOwner(actor, target) && !target?.completedAt,
  destroy: async (actor, target) => isOwner(actor, target),
} satisfies Record<string, Check>;

export type TodoAction = keyof typeof todoPolicy;
