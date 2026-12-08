import { TodoSearchForm } from "../todo-search-form";

type Props = {
  searching: boolean;
  onSubmit: (title: string, ownerId: string | null) => void;
};

export function TodosFilter({ searching, onSubmit }: Props) {
  return (
    <TodoSearchForm searching={searching} onSubmit={onSubmit} />
  );
}
