import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
};

export function ErrorAlert({ children, className = "" }: Props) {
  return (
    <p
      role="alert"
      className={`rounded-lg bg-red-50 px-4 py-3 text-red-700 ring-1 ring-red-200 dark:bg-red-950 dark:text-red-200 dark:ring-red-900 ${className}`.trim()}
    >
      {children}
    </p>
  );
}
