import { type AuthSession, userCan } from "../auth/auth.middleware";
import type { Team } from "../generated/prisma/client";

type Actor = AuthSession["user"];
type Target = Pick<Team, "id">;
type Check = (actor: Actor, target?: Target) => Promise<boolean>;

export const teamPolicy = {
  index: (actor) => userCan(actor, { team: ["list"] }),
  show: (actor, _target) => userCan(actor, { team: ["get"] }),
  create: (actor) => userCan(actor, { team: ["create"] }),
  update: (actor, _target) => userCan(actor, { team: ["update"] }),
  destroy: (actor, _target) => userCan(actor, { team: ["delete"] }),
} satisfies Record<string, Check>;

export type TeamAction = keyof typeof teamPolicy;
