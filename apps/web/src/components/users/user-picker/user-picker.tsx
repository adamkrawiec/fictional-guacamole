import {
  Combobox,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
  Field,
  Label,
} from "@headlessui/react";

export type PickerUser = {
  id: string;
  name: string;
  email: string;
};

export type SelectedUser = Pick<PickerUser, "id" | "name">;

export type UserSearchStatus = "idle" | "loading" | "success" | "error";

type Props = {
  label: string;
  name?: string;
  selected: SelectedUser | null;
  users: PickerUser[];
  status: UserSearchStatus;
  onQueryChange: (query: string) => void;
  onChange: (user: PickerUser | null) => void;
};

const messageClass = "px-3 py-2 text-sm text-slate-500 dark:text-slate-400";

export function UserPicker({
  label,
  name,
  selected,
  users,
  status,
  onQueryChange,
  onChange,
}: Props) {
  return (
    <Field className="relative" data-testid="user-select">
      <Label className="text-sm font-medium">{label}</Label>
      <Combobox
        value={selected?.id ?? null}
        name={name}
        onChange={(id: string | null) => onChange(users.find((user) => user.id === id) ?? null)}
        onClose={() => onQueryChange("")}
      >
        <ComboboxInput
          displayValue={() => selected?.name ?? ""}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search users by name"
          className="mt-1 block w-full rounded-lg border-0 bg-white px-3 py-2 ring-1 ring-slate-300 focus:ring-2 focus:ring-slate-900 dark:bg-slate-950 dark:ring-slate-700 dark:focus:ring-slate-100"
        />
        <ComboboxOptions
          modal={false}
          className="absolute z-10 mt-1 max-h-64 w-full overflow-auto rounded-lg bg-white py-1 shadow-lg ring-1 ring-slate-200 empty:invisible dark:bg-slate-900 dark:ring-slate-700"
        >
          {status === "loading" && <p className={messageClass}>Searching…</p>}
          {status === "error" && (
            <p role="alert" className="px-3 py-2 text-sm text-red-700 dark:text-red-300">
              Could not load users
            </p>
          )}
          {status === "success" && users.length === 0 && (
            <p className={messageClass}>No users match</p>
          )}
          {status === "success" &&
            users.map((user) => (
              <ComboboxOption
                key={user.id}
                value={user.id}
                className="cursor-pointer px-3 py-2 data-[focus]:bg-slate-100 dark:data-[focus]:bg-slate-800"
              >
                <span className="block font-medium">{user.name || "(no name)"}</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  {user.email}
                </span>
              </ComboboxOption>
            ))}
        </ComboboxOptions>
      </Combobox>
    </Field>
  );
}
