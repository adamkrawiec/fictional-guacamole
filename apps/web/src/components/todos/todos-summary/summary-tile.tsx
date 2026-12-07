type Props = {
  label: string;
  value: string;
  inverted?: boolean;
  selected?: boolean;
  onClick?: () => void;
};

const tileClass = {
  regular:
    "bg-white text-slate-900 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-800",
  inverted:
    "bg-slate-900 text-white ring-1 ring-slate-900 dark:bg-white dark:text-slate-900 dark:ring-white",
};

const selectedClass = "outline-2 outline-offset-2 outline-sky-500 outline dark:outline-sky-400";

export function SummaryTile({ label, value, inverted = false, selected = false, onClick }: Props) {
  const className =
    `block w-full rounded-lg px-4 py-3 text-left ${inverted ? tileClass.inverted : tileClass.regular} ${selected ? selectedClass : ""}`.trim();
  const content = (
    <>
      <span className="block text-sm font-medium opacity-75">{label}</span>
      <span className="mt-1 block text-2xl font-semibold tracking-tight">{value}</span>
    </>
  );

  if (!onClick) return <div className={className}>{content}</div>;

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`${className} cursor-pointer hover:opacity-90`}
    >
      {content}
    </button>
  );
}
