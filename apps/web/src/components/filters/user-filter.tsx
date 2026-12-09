import { useState } from "react";
import { UserSelect } from "../users/user-picker/user-select";

type Props = {
  label: string;
  name: string;
  value: string;
  onChange?: (userId: string | null) => void;
};

export function UserFilter({ label, name, value, onChange }: Props) {
  return (
    <UserSelect name={name} label={label} value={value} onChange={onChange} />
  );
}
