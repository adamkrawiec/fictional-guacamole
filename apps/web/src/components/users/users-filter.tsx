import { SearchForm } from "../filters/search-form";

type Props = {
  searching: boolean;
  onSubmit: (name: string) => void;
};

export function UsersFilter({ searching, onSubmit }: Props) {
  return (
    <SearchForm label="Filter by name" name="name" searching={searching} onSubmit={onSubmit} />
  );
}
