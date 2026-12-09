import { SearchForm } from "../filters/search-form";

type Props = {
  searching: boolean;
  onSubmit: (name: string) => void;
};

export function UsersFilter({ searching, onSubmit }: Props) {
  return (
    <SearchForm label="Name" name="name" searching={searching} onSubmit={onSubmit} />
  );
}
