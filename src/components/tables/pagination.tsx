import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "@/styles/admin.module.css";

export function Pagination({
  page,
  pageCount,
  onChange,
  total,
  pageSize,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  total: number;
  pageSize: number;
}) {
  if (pageCount <= 1) {
    return (
      <div className={styles.pagination}>
        <span>
          {total} record{total === 1 ? "" : "s"}
        </span>
      </div>
    );
  }
  const start = page * pageSize + 1;
  const end = Math.min(total, (page + 1) * pageSize);
  return (
    <div className={styles.pagination}>
      <span>
        {start}–{end} of {total}
      </span>
      <div className={styles.paginationButtons}>
        <button
          type="button"
          onClick={() => onChange(Math.max(0, page - 1))}
          disabled={page === 0}
          aria-label="Previous page"
        >
          <ChevronLeft size={13} />
        </button>
        <span>
          Page {page + 1} of {pageCount}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(pageCount - 1, page + 1))}
          disabled={page >= pageCount - 1}
          aria-label="Next page"
        >
          <ChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}
