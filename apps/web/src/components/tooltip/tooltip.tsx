import type { ReactNode } from "react";

type Props = {
  text: string;
  children: ReactNode;
};

export function Tooltip({ text, children }: Props) {
  return (
    <span className="group/tooltip relative inline-flex">
      {children}
      <span
        aria-hidden="true"
        data-testid="tooltip-text"
        className="pointer-events-none invisible absolute right-0 bottom-full z-10 mb-1 w-max max-w-xs rounded bg-slate-900 px-2 py-1 text-xs font-medium break-words whitespace-normal text-white shadow group-hover/tooltip:visible group-has-focus-visible/tooltip:visible dark:bg-slate-100 dark:text-slate-900"
      >
        {text}
      </span>
    </span>
  );
}
