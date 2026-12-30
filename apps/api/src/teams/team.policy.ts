import { type AuthSession, userCan } from "../auth/auth.middleware";
import type { Team } from "../generated/prisma/client";
import { managesAnyTeam } from "./team-manager.query";

type Actor = AuthSession["user"];
type Target = Pick<Team, "id" | "managerId">;
type Check = (actor: Actor, target?: Target) => Promise<boolean>;

const canListAll = (actor: Actor) => userCan(actor, { team: ["list"] });

const isManager = (actor: Actor, target?: Target) =>
  target !== undefined && target.managerId === actor.id;

export const teamPolicy = {
  index: async (actor) => (await canListAll(actor)) || managesAnyTeam(actor.id),
  show: async (actor, target) => isManager(actor, target) || userCan(actor, { team: ["get"] }),
  create: (actor) => userCan(actor, { team: ["create"] }),
  update: (actor, _target) => userCan(actor, { team: ["update"] }),
  destroy: (actor, _target) => userCan(actor, { team: ["delete"] }),
} satisfies Record<string, Check>;

export type TeamAction = keyof typeof teamPolicy;

export const teamScope = async (actor: Actor): Promise<{ managerId?: string }> =>
  (await canListAll(actor)) ? {} : { managerId: actor.id };
