import { Prisma, type Team } from "../../generated/prisma/client";

export const lockTeamManager = async (tx: Prisma.TransactionClient, teamId: Team["id"]) => {
  const [team] = await tx.$queryRaw<{ managerId: string | null }[]>`
    SELECT "manager_id" AS "managerId" FROM "teams" WHERE "id" = ${teamId} FOR UPDATE
  `;
  return team?.managerId ?? null;
};

export const syncManagerFlags = async (
  tx: Prisma.TransactionClient,
  userIds: (string | null)[],
) => {
  const ids = [...new Set(userIds.filter((id) => id !== null))];
  if (ids.length === 0) return;

  await tx.$queryRaw`
    SELECT "id" FROM "users" WHERE "id" IN (${Prisma.join(ids)}) ORDER BY "id" FOR NO KEY UPDATE
  `;
  await tx.user.updateMany({
    where: { id: { in: ids }, manager: false, managedTeams: { some: {} } },
    data: { manager: true },
  });
  await tx.user.updateMany({
    where: { id: { in: ids }, manager: true, managedTeams: { none: {} } },
    data: { manager: false },
  });
};
