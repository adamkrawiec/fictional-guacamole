import { ErrorAlert } from "../../alert/error-alert";
import { UserSelect } from "../../users/user-picker/user-select";

type Props = {
  userId: string | null;
  excludeIds: string[];
  adding: boolean;
  error: string | null;
  onChange: (userId: string | null) => void;
  onAdd: () => void;
};

export function AddTeamMemberForm({ userId, excludeIds, adding, error, onChange, onAdd }: Props) {
  return (
    <div className="mt-6 space-y-3">
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <UserSelect
            label="Add member"
            value={userId}
            excludeIds={excludeIds}
            onChange={onChange}
          />
        </div>
        <button
          type="button"
          data-testid="add-team-member-submit"
          disabled={!userId || adding}
          onClick={onAdd}
          className="rounded-lg bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
        >
          {adding ? "Adding…" : "+ Add member"}
        </button>
      </div>
      {error && <ErrorAlert>{error}</ErrorAlert>}
    </div>
  );
}
