import type { TodoStatus } from "../../../../api/todo-dto";

const badgeBase =
  "inline-flex w-24 items-center justify-center rounded-full px-3 py-1 text-sm font-medium ring-1";

const statusBadges: Record<TodoStatus, { label: string; className: string }> = {
  todo: {
    label: "To do",
    className:
      "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
  },
  scheduled: {
    label: "Scheduled",
    className:
      "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950 dark:text-sky-300 dark:ring-sky-900",
  },
  overdue: {
    label: "Overdue",
    className:
      "bg-red-50 text-red-700 ring-red-200 dark:bg-red-950 dark:text-red-300 dark:ring-red-900",
  },
  completed: {
    label: "Completed",
    className:
      "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-900",
  },
};

const completedOnHover =
  "hover:bg-emerald-50 hover:text-emerald-700 hover:ring-emerald-200 hover:opacity-80 dark:hover:bg-emerald-950 dark:hover:text-emerald-300 dark:hover:ring-emerald-900";

type Props = {
  status: TodoStatus;
  onClick?: () => void;
  disabled?: boolean;
  "aria-label"?: string;
};

export function StatusBadge({ status, onClick, disabled, "aria-label": ariaLabel }: Props) {
  const { label, className } = statusBadges[status];

  if (!onClick) {
    return (
      <span
        data-testid="todo-status-badge"
        data-status={status}
        className={`${badgeBase} ${className}`}
      >
        {label}
      </span>
    );
  }

  return (
    <button
      type="button"
      data-testid="todo-status-badge"
      data-status={status}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`group ${badgeBase} ${className} ${completedOnHover} cursor-pointer disabled:cursor-wait disabled:opacity-50`}
    >
      <span className="group-hover:hidden">{label}</span>
      <span aria-hidden="true" className="hidden group-hover:inline">
        {statusBadges.completed.label}
      </span>
    </button>
  );
}
