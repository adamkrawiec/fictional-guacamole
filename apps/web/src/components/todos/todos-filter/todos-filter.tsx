import { SearchFilter } from "../../filters/search-filter";

type Props = {
  searching: boolean;
  onSubmit: (title: string) => void;
};

export function TodosFilter({ searching, onSubmit }: Props) {
  return (
    <SearchFilter label="Filter by title" name="title" searching={searching} onSubmit={onSubmit} />
  );
}
