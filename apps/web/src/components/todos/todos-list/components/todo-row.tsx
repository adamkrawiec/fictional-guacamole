import type { TodoDto } from "../../../../api/todo-dto";
import avatarPlaceholder from "../../../../assets/avatar-placeholder.jpg";
import { StatusBadge } from "./status-badge";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" });

type Props = {
  todo: TodoDto;
  onStatusClick?: (todo: TodoDto) => void;
  pending?: boolean;
};

export function TodoRow({ todo, onStatusClick, pending = false }: Props) {
  const completed = todo.status === "completed";

  return (
    <tr data-testid="todo-row">
      <td
        data-testid="todo-row-title"
        className={
          completed
            ? "py-2 pr-4 text-slate-400 line-through dark:text-slate-500"
            : "py-2 pr-4 font-medium"
        }
      >
        {todo.title}
      </td>
      <td>
        <div className="flex">
          <img
            src={avatarPlaceholder}
            alt=""
            width={32}
            height={32}
            loading="lazy"
            className="size-8 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700"
          />
          <p className="pl-2 my-auto" data-testid="todo-row-owner">
            {todo.owner.name}
          </p>
        </div>
      </td>
      <td className="py-2 pr-4">
        <StatusBadge
          status={todo.status}
          onClick={
            onStatusClick && todo.availableActions.completePath
              ? () => onStatusClick(todo)
              : undefined
          }
          disabled={pending}
          aria-label={`Mark "${todo.title}" as completed`}
        />
      </td>
      <td className="py-2 whitespace-nowrap text-slate-500 dark:text-slate-400">
        <time dateTime={todo.deadline.slice(0, 10)} data-testid="todo-row-deadline">
          {dateFormat.format(new Date(todo.deadline))}
        </time>
      </td>
    </tr>
  );
}
