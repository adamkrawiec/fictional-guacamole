import { type AuthSession, userCan } from "../auth/auth.middleware";
import type { Team } from "../generated/prisma/client";

type Actor = AuthSession["user"];
type Target = Pick<Team, "id" | "managerId">;
type Check = (actor: Actor, target?: Target) => Promise<boolean>;

const isManager = (actor: Actor, target?: Target) =>
  target !== undefined && target.managerId === actor.id;

export const teamPolicy = {
  index: async (_actor) => true,
  indexAll: (actor) => userCan(actor, { team: ["list"] }),
  show: async (actor, target) => isManager(actor, target) || userCan(actor, { team: ["get"] }),
  create: (actor) => userCan(actor, { team: ["create"] }),
  update: (actor, _target) => userCan(actor, { team: ["update"] }),
  destroy: (actor, _target) => userCan(actor, { team: ["delete"] }),
} satisfies Record<string, Check>;

export type TeamAction = keyof typeof teamPolicy;
