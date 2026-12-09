import { SearchForm } from "../../filters/search-form";

type Props = {
  searching: boolean;
  onSubmit: (title: string) => void;
};

export function TodosFilter({ searching, onSubmit }: Props) {
  return (
    <SearchForm label="Title" name="title" searching={searching} onSubmit={onSubmit} />
  );
}
