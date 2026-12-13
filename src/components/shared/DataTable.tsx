import type { ReactNode } from "react";

export type DataColumn<Row> = {
  key: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  className?: string;
  headerClassName?: string;
};

type DataTableProps<Row> = {
  columns: DataColumn<Row>[];
  rows: Row[];
  getRowKey: (row: Row, index: number) => string | number;
  caption: string;
  emptyState?: ReactNode;
  className?: string;
};

export default function DataTable<Row>({
  columns,
  rows,
  getRowKey,
  caption,
  emptyState,
  className = "",
}: DataTableProps<Row>) {
  return (
    <div className={`overflow-hidden rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm ${className}`}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-[var(--color-paper-2)] text-xs uppercase tracking-wide text-[var(--color-muted)]">
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" className={`whitespace-nowrap px-4 py-3 font-semibold ${column.headerClassName ?? ""}`}>
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-rule)]">
            {rows.map((row, index) => (
              <tr key={getRowKey(row, index)} className="transition-colors hover:bg-[var(--color-paper-2)]/70 motion-reduce:transition-none">
                {columns.map((column) => (
                  <td key={column.key} className={`px-4 py-3.5 text-[var(--color-ink-2)] ${column.className ?? ""}`}>
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && (
        emptyState ?? <p className="p-8 text-center text-sm text-[var(--color-muted)]">No results found.</p>
      )}
    </div>
  );
}
