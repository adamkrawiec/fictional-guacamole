import { Field, Input, Label } from "@headlessui/react";
import { useRef } from "react";

type Props = {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  max?: string;
  "data-testid"?: string;
};

const inputClass =
  "mt-1 block w-full cursor-pointer rounded-lg border-0 bg-white px-3 py-2 ring-1 ring-slate-300 focus:ring-2 focus:ring-slate-900 dark:bg-slate-950 dark:ring-slate-700 dark:focus:ring-slate-100";

export function DateField({ label, onChange, ...inputProps }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <Field className="block">
      <Label
        data-testid="date-field-label"
        className="cursor-pointer text-sm font-medium"
        onClick={() => inputRef.current?.showPicker?.()}
      >
        {label}
      </Label>
      <Input
        ref={inputRef}
        {...inputProps}
        type="date"
        onChange={(event) => onChange(event.target.value)}
        onClick={(event) => event.currentTarget.showPicker?.()}
        className={inputClass}
      />
    </Field>
  );
}
