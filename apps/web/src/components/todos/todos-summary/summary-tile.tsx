type Props = {
  label: string;
  value: string;
  inverted?: boolean;
};

const tileClass = {
  regular:
    "bg-white text-slate-900 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-800",
  inverted:
    "bg-slate-900 text-white ring-1 ring-slate-900 dark:bg-white dark:text-slate-900 dark:ring-white",
};

export function SummaryTile({ label, value, inverted = false }: Props) {
  return (
    <div className={`rounded-lg px-4 py-3 ${inverted ? tileClass.inverted : tileClass.regular}`}>
      <dt className="text-sm font-medium opacity-75">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tracking-tight">{value}</dd>
    </div>
  );
}
