export type DisplayRole = "admin" | "manager";

type Roles = { role?: string | null; manager?: boolean };

export const displayRole = ({ role, manager }: Roles): DisplayRole | undefined => {
  if (role === "admin") return "admin";
  return manager ? "manager" : undefined;
};
