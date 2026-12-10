import { cn } from '@/lib/utils';

export interface BandedColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  align?: 'left' | 'right';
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

/**
 * Template "Subscriptions" table: uppercase 10px headers, 56px rows, every
 * other row on a raised band with rounded ends.
 */
export const BandedTable = <T,>({
  label,
  columns,
  rows,
  rowKey,
}: BandedTableProps<T>) => (
  <div className='-mx-1 overflow-x-auto px-1'>
    <table
      className='w-full border-separate border-spacing-0 text-xs'
      aria-label={label}
    >
      <thead>
        <tr>
          {columns.map((column, i) => (
            <th
              key={column.key}
              scope='col'
              className={cn(
                'text-subtle-foreground h-12 px-3 text-[10px] font-normal tracking-[0.08em] uppercase',
                column.align === 'right' ? 'text-right' : 'text-left',
                i === 0 && 'pl-3',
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
          <tr key={rowKey(row)} className='group'>
            {columns.map((column) => (
              <td
                key={column.key}
                className={cn(
                  'group-odd:bg-surface-raised h-14 px-3 whitespace-nowrap',
                  'first:rounded-l-lg last:rounded-r-lg',
                  column.align === 'right' ? 'text-right' : 'text-left',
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
  </div>
);
