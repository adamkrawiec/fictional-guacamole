import { Pencil } from "lucide-react";
import { Link } from "react-router";

type Props = {
  to: string;
  teamName: string;
};

export function EditTeamLink({ to, teamName }: Props) {
  const label = `Edit ${teamName}`;

  return (
    <Link
      to={to}
      data-testid="edit-team-link"
      aria-label={label}
      title={label}
      className="inline-flex shrink-0 rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
    >
      <Pencil className="size-4" aria-hidden="true" />
    </Link>
  );
}
