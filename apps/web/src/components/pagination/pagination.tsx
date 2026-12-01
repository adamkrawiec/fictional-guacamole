type Props = {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
};

const buttonClass =
  "rounded-lg px-3 py-1.5 font-medium ring-1 ring-slate-300 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent dark:ring-slate-700 dark:hover:bg-slate-800";

export function Pagination({ page, pageCount, onPageChange }: Props) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={buttonClass}
      >
        Previous
      </button>
      <span className="text-slate-500 dark:text-slate-400">
        Page {page} of {pageCount}
      </span>
      <button
        type="button"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
        className={buttonClass}
      >
        Next
      </button>
    </nav>
  );
}
