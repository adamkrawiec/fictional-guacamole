import Joi from "joi";
import { escapeLikePattern } from "../db/like-pattern";
import { prisma } from "../db/prisma";
import type { Prisma } from "../generated/prisma/client";

export type UserFilters = {
  name?: string;
};

const filtersSchema = Joi.object<UserFilters>({
  name: Joi.string().trim().allow(""),
}).unknown(true);

export type ParsedUserFilters = { ok: true; value: UserFilters } | { ok: false; error: string };

export function parseUserFilters(query: unknown): ParsedUserFilters {
  const { value, error } = filtersSchema.validate(query ?? {});
  if (error) return { ok: false, error: error.message };
  return { ok: true, value: { name: value.name || undefined } };
}

const oldestFirst = [
  { createdAt: "asc" },
  { id: "asc" },
] satisfies Prisma.UserOrderByWithRelationInput[];

export const userQuery = ({ name }: UserFilters) => {
  const where: Prisma.UserWhereInput = name
    ? { name: { contains: escapeLikePattern(name), mode: "insensitive" } }
    : {};

  return {
    where,
    all: () => prisma.user.findMany({ where, orderBy: oldestFirst }),
  };
};
