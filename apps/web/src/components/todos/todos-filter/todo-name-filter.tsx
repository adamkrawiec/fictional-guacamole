type Props = {
  value: string;
  onChange: (value: string) => void;
};

export function TodoNameFilter({ value, onChange }: Props) {
  return (
    <label className="block flex-1">
      <span className="text-sm font-medium">Filter by title</span>
      <input
        name="title"
        type="search"
        maxLength={200}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 block w-full rounded-lg border-0 bg-white px-3 py-2 ring-1 ring-slate-300 focus:ring-2 focus:ring-slate-900 dark:bg-slate-950 dark:ring-slate-700 dark:focus:ring-slate-100"
      />
    </label>
  );
}
