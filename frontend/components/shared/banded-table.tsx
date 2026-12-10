import { cn } from '@/lib/utils';

export interface BandedColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  /** Hide below this breakpoint to keep phones readable. */
  hideBelow?: 'sm' | 'md';
  className?: string;
}

interface BandedTableProps<T> {
  label: string;
  columns: BandedColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
}

const HIDE = { sm: 'hidden sm:table-cell', md: 'hidden md:table-cell' };
const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' };

/** Compact table: sticky uppercase header, hairline dividers. */
export const BandedTable = <T,>({
  label,
  columns,
  rows,
  rowKey,
}: BandedTableProps<T>) => (
  <table
    className='w-full border-separate border-spacing-0 text-xs'
    aria-label={label}
  >
    <thead>
      <tr>
        {columns.map((column) => (
          <th
            key={column.key}
            scope='col'
            className={cn(
              'text-label-foreground bg-card sticky top-0 z-10 h-9 px-3 text-[10px] font-semibold tracking-wide uppercase shadow-[inset_0_-1px_0_var(--border)] first:pl-0 last:pr-0',
              ALIGN[column.align ?? 'left'],
              column.hideBelow && HIDE[column.hideBelow]
            )}
          >
            {column.header}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((row) => (
        <tr key={rowKey(row)} className='[&:not(:first-child)>td]:border-t'>
          {columns.map((column) => (
            <td
              key={column.key}
              className={cn(
                'h-11 px-3 whitespace-nowrap first:pl-0 last:pr-0',
                ALIGN[column.align ?? 'left'],
                column.hideBelow && HIDE[column.hideBelow],
                column.className
              )}
            >
              {column.cell(row)}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);
