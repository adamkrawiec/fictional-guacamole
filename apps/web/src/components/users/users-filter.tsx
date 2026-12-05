import { SearchFilter } from "../filters/search-filter";

type Props = {
  searching: boolean;
  onSubmit: (name: string) => void;
};

export function UsersFilter({ searching, onSubmit }: Props) {
  return (
    <SearchFilter label="Filter by name" name="name" searching={searching} onSubmit={onSubmit} />
  );
}
