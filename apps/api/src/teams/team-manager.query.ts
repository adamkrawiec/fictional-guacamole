import { prisma } from "../db/prisma";

export const managesAnyTeam = async (userId: string) =>
  (await prisma.team.findFirst({ where: { managerId: userId }, select: { id: true } })) !== null;
