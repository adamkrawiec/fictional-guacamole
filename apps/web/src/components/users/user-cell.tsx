import { Link } from "react-router";
import type { DisplayRole } from "../../api/user-dto";
import { displayName } from "./display-name";
import { UserAvatar } from "./user-avatar";

type Props = {
  user: {
    id: string;
    name: string;
    avatarUrl?: string | null;
    showPath?: string;
    displayRole?: DisplayRole;
  };
};

const roleLabels: Record<DisplayRole, string> = { admin: "Admin", manager: "Manager" };

export function UserCell({ user }: Props) {
  return (
    <div className="flex items-center gap-3">
      <UserAvatar userId={user.id} avatarUrl={user.avatarUrl} />
      <div>
        <div className="font-medium" data-testid="user-cell-name">
          {user.showPath ? (
            <Link
              to={user.showPath}
              data-testid="user-cell-link"
              className="underline-offset-2 hover:underline"
            >
              {displayName(user)}
            </Link>
          ) : (
            displayName(user)
          )}
        </div>
        {user.displayRole && (
          <div className="text-xs text-slate-500 dark:text-slate-400" data-testid="user-cell-role">
            {roleLabels[user.displayRole]}
          </div>
        )}
      </div>
    </div>
  );
}
