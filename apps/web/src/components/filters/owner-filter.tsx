import { Field } from "@headlessui/react";
import { UserSelect } from "../users/user-picker/user-select";

type Props = {
  label: string;
  name: string;
  value: string | null;
  onChange: (value: string | null) => void;
};

export function OwnerFilter({ label, name, value, onChange }: Props) {
  return (
    <Field className="block">
      <UserSelect name={name} label={label} value={value} onChange={onChange} />
    </Field>
  );
}
