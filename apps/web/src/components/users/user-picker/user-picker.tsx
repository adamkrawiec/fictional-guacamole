import {
  Combobox,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
  Field,
  Label,
} from "@headlessui/react";
import { useRef } from "react";
import { displayName } from "../display-name";
import { UserAvatar } from "../user-avatar";

export type PickerUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
};

export type SelectedUser = Pick<PickerUser, "id" | "name">;

export type UserSearchStatus = "idle" | "loading" | "success" | "error";

const outOfTabOrder = { tabIndex: -1 };

type Props = {
  label: string;
  name?: string;
  selected: SelectedUser | null;
  users: PickerUser[];
  status: UserSearchStatus;
  onQueryChange: (query: string) => void;
  onChange: (user: PickerUser | null) => void;
  onFocus?: () => void;
  onBlur?: () => void;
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
  onFocus,
  onBlur,
}: Props) {
  const typed = useRef(false);

  return (
    <Field
      className="relative"
      data-testid="user-select"
      onKeyDownCapture={(event) => {
        if (event.key === "Tab" && !typed.current) event.stopPropagation();
      }}
    >
      <Label className="text-sm font-medium">{label}</Label>
      <Combobox
        immediate
        value={selected?.id ?? null}
        name={name}
        onChange={(id: string | null) => onChange(users.find((user) => user.id === id) ?? null)}
        onClose={() => {
          typed.current = false;
          onQueryChange("");
        }}
      >
        <ComboboxInput
          displayValue={() => selected?.name ?? ""}
          onChange={(event) => {
            typed.current = event.target.value.trim() !== "";
            onQueryChange(event.target.value);
          }}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder="Search users by name"
          className="mt-1 block w-full rounded-lg border-0 bg-white px-3 py-2 ring-1 ring-slate-300 focus:ring-2 focus:ring-slate-900 dark:bg-slate-950 dark:ring-slate-700 dark:focus:ring-slate-100"
        />
        <ComboboxOptions
          modal={false}
          {...outOfTabOrder}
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
                className="flex cursor-pointer items-center gap-3 px-3 py-2 data-[focus]:bg-slate-100 dark:data-[focus]:bg-slate-800"
              >
                <UserAvatar userId={user.id} avatarUrl={user.avatarUrl} />
                <span className="min-w-0">
                  <span className="block font-medium">{displayName(user)}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    {user.email}
                  </span>
                </span>
              </ComboboxOption>
            ))}
        </ComboboxOptions>
      </Combobox>
    </Field>
  );
}
